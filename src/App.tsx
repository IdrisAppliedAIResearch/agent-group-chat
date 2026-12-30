import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, Plus, RefreshCw, WifiOff } from "lucide-react";
import { ChatPanel } from "./components/ChatPanel";
import { ConversationSidebar } from "./components/ConversationSidebar";
import { documentInfo } from "./components/FileCard";
import { LoginScreen } from "./components/LoginScreen";
import { NewConversationDialog } from "./components/NewConversationDialog";
import { apiRequest, errorMessage, isAbortError, isAuthError } from "./lib/api";
import { taggedDevice, withoutTag } from "./lib/format";
import { proofFor } from "./lib/ownerLock";
import {
  asRecord,
  collectionFrom,
  createdConversationFrom,
  normalizeApproval,
  normalizeConversation,
  normalizeMessage,
  normalizePresence,
  normalizeTurn,
  sortMessages,
  withReactions,
} from "./lib/normalize";
import { withColors } from "./lib/pictures";
import type { Approval, ChatMessage, Conversation, Device, MessagePayload, Presence, Turn } from "./lib/types";

const TOKEN_KEY = "group-chat-ui.token";

type AuthState = "checking" | "unreachable" | "unauthenticated" | "authenticated";

function readStoredToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_KEY) ?? "";
  } catch {
    return "";
  }
}

function storeToken(token: string) {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // The cookie flow still works when browser storage is unavailable.
  }
}

/** The chat that the address names, as the link in a notification does. The address forgets it at once, so that a reload shows the list. */
function linkedChat(): string | null {
  const id = new URLSearchParams(window.location.search).get("chat");
  window.history.replaceState(null, "", window.location.pathname);
  if (id) window.history.pushState({ chat: id }, "");
  return id;
}

export default function App() {
  const [token, setToken] = useState(readStoredToken);
  const [authState, setAuthState] = useState<AuthState>("checking");
  /** Bumped to look for the bridge again. */
  const [attempt, setAttempt] = useState(0);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");
  const [bridgeOnline, setBridgeOnline] = useState(false);

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState(linkedChat);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [conversationsError, setConversationsError] = useState("");

  const [messageCache, setMessageCache] = useState<Record<string, ChatMessage[]>>({});
  const [turnCache, setTurnCache] = useState<Record<string, Turn[]>>({});
  const [presence, setPresence] = useState<Presence | null>(null);
  const [notice, setNotice] = useState("");
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [messagesError, setMessagesError] = useState("");
  /** Bumped to restart the live connection at once, for example after an action. */
  const [generation, setGeneration] = useState(0);
  const [sending, setSending] = useState(false);
  const [actionError, setActionError] = useState("");
  const [newChatOpen, setNewChatOpen] = useState(false);
  const refresh = useCallback(() => setGeneration((value) => value + 1), []);

  /** Open a chat, or the list. An open chat is an entry in the browser's history, so that going back leads to the list. */
  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    const { state } = window.history;
    if (id) window.history[state ? "replaceState" : "pushState"]({ chat: id }, "");
    else if (state?.chat) window.history.back();
  }, []);
  useEffect(() => {
    const onMove = () => setSelectedId(window.history.state?.chat ?? null);
    window.addEventListener("popstate", onMove);
    return () => window.removeEventListener("popstate", onMove);
  }, []);

  const resetToLogin = useCallback((message = "") => {
    storeToken("");
    setToken("");
    setAuthState("unauthenticated");
    setAuthError(message);
    setBridgeOnline(false);
    setConversations([]);
    setSelectedId(null);
    setMessageCache({});
    setTurnCache({});
    setPresence(null);
  }, []);

  const handleUnauthorized = useCallback(() => {
    resetToLogin("Your session expired or is no longer valid. Sign in again.");
  }, [resetToLogin]);

  // Validate an existing token, or detect an authenticated bridge cookie.
  useEffect(() => {
    let active = true;
    const existing = readStoredToken();
    setToken(existing);
    setAuthState("checking");

    const statusRequest = existing
      ? apiRequest<unknown>("/api/login", { method: "POST", body: { token: existing } })
          .then(() => apiRequest<unknown>("/api/status", { token: existing }))
      : apiRequest<unknown>("/api/status");
    statusRequest.then((payload) => {
        if (!active) return;
        const record = asRecord(payload);
        const cookieAuthenticated = record?.authenticated === true || Boolean(record?.user);
        if (existing || cookieAuthenticated) {
          setBridgeOnline(true);
          setAuthError("");
          setAuthState("authenticated");
        } else {
          setAuthState("unauthenticated");
        }
      })
      .catch((cause: unknown) => {
        if (!active || isAbortError(cause)) return;
        setBridgeOnline(false);
        if (isAuthError(cause)) {
          if (existing) storeToken("");
          setToken("");
          setAuthError(existing ? "Your session expired. Sign in again." : "");
          setAuthState("unauthenticated");
        } else {
          setAuthError(errorMessage(cause));
          setAuthState("unreachable");
        }
      });

    return () => { active = false; };
  }, [attempt]);

  const handleLogin = async (value: string) => {
    setAuthBusy(true);
    setAuthError("");
    try {
      await apiRequest<unknown>("/api/login", { method: "POST", body: { token: value } });
      storeToken(value);
      setToken(value);
      setBridgeOnline(true);
      setAuthState("authenticated");
    } catch (cause) {
      setAuthError(errorMessage(cause));
    } finally {
      setAuthBusy(false);
    }
  };

  /**
   * One live connection carries everything on screen. The bridge holds each
   * request open until something changes, so updates arrive as they happen and
   * an idle chat costs almost nothing.
   */
  useEffect(() => {
    if (authState !== "authenticated") return;
    const controller = new AbortController();
    const { signal } = controller;
    let failures = 0;
    let version = 0;
    const pause = (ms: number) => new Promise<void>((resolve) => {
      const timer = window.setTimeout(resolve, ms);
      signal.addEventListener("abort", () => { window.clearTimeout(timer); resolve(); }, { once: true });
    });

    const follow = async () => {
      while (!signal.aborted) {
        const query = new URLSearchParams({ since: String(version), wait: version === 0 ? "0" : "20" });
        if (selectedId) query.set("conversation", selectedId);
        try {
          const payload = asRecord(await apiRequest<unknown>(`/api/state?${query.toString()}`, { token, signal })) ?? {};
          if (signal.aborted) return;
          failures = 0;
          version = Number(payload.version) || 0;
          const list = withColors(collectionFrom(payload, ["conversations"]).map(normalizeConversation));
          setConversations(list);
          setConversationsLoading(false);
          setConversationsError("");
          setBridgeOnline(true);
          setPresence(normalizePresence(payload.presence));
          const shown = typeof payload.conversation_id === "string" ? payload.conversation_id : null;
          if (shown) {
            const received = collectionFrom(payload, ["messages"]).map(normalizeMessage);
            setMessageCache((current) => {
              // What is still on its way stays in view, also while a large file takes its time.
              const leaving = (current[shown] ?? []).filter(({ id, status, sequence }) => status === "sending" && sequence === undefined && !received.some((message) => message.id === id));
              return { ...current, [shown]: sortMessages([...received, ...leaving]) };
            });
            setTurnCache((current) => ({ ...current, [shown]: collectionFrom({ turns: payload.turns }, ["turns"]).flatMap(normalizeTurn) }));
            setNotice(typeof payload.notice === "string" ? payload.notice : "");
            setApprovals(collectionFrom({ approvals: payload.approvals }, ["approvals"]).map(normalizeApproval).sort((left, right) => left.askedAt.localeCompare(right.askedAt)));
            setMessagesError("");
          } else if (selectedId && !list.some((conversation) => conversation.id === selectedId)) {
            select(null);
          }
        } catch (cause) {
          if (signal.aborted || isAbortError(cause)) return;
          if (isAuthError(cause)) { handleUnauthorized(); return; }
          failures += 1;
          // One dropped request is normal on a phone; say so only when it lasts.
          if (failures >= 2) {
            setBridgeOnline(false);
            setConversationsLoading(false);
            setConversationsError(errorMessage(cause));
            setMessagesError(errorMessage(cause));
          }
          version = 0;
          await pause(Math.min(10_000, 1000 * failures));
        }
      }
    };
    void follow();
    return () => controller.abort();
  }, [authState, token, selectedId, generation, handleUnauthorized, select]);

  // A phone suspends background pages, so reconnect the moment this one returns.
  useEffect(() => {
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", refresh);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", refresh);
    };
  }, [refresh]);

  /** Run one button's request. */
  const request = useCallback(async (path: string, body: unknown, method: "POST" | "DELETE" = "POST") => {
    try {
      await apiRequest<unknown>(path, method === "DELETE" ? { method, token } : { method, token, body });
      refresh();
    } catch (cause) {
      if (isAuthError(cause)) handleUnauthorized();
      throw cause;
    }
  }, [token, refresh, handleUnauthorized]);

  /** The same, and show below the chat why it failed, if it did. */
  const act = useCallback(async (...what: Parameters<typeof request>) => {
    setActionError("");
    await request(...what).catch((cause: unknown) => { if (!isAuthError(cause)) setActionError(errorMessage(cause)); });
  }, [request]);

  const createConversation = async (title: string) => {
    try {
      const created = createdConversationFrom(await apiRequest<unknown>("/api/conversations", { method: "POST", token, body: { title } }));
      if (created) select(created.id);
      refresh();
    } catch (cause) {
      if (isAuthError(cause)) handleUnauthorized();
      throw cause;
    }
  };

  /** The last message that did not go through. The bridge may have got it all the same, and recognizes it when it comes again. */
  const unsent = useRef<{ id: string; conversationId: string; payload: MessagePayload }>(undefined);

  const selectedConversation = conversations.find((conversation) => conversation.id === selectedId) ?? null;
  const withClaude = selectedConversation?.withClaude === true;

  const sendMessage = useCallback(async (payload: MessagePayload) => {
    const conversationId = selectedId;
    if (!conversationId) throw new Error("Select a conversation before sending.");
    if (sending) throw new Error("A message is already being sent.");
    const dataUrl = payload.kind !== "text" && payload.data_base64
      ? `data:${payload.mime || "application/octet-stream"};base64,${payload.data_base64}`
      : undefined;
    const addressee = taggedDevice(payload.text);
    const before = unsent.current;
    const isRepeat = before?.conversationId === conversationId && (["kind", "text", "name", "data_base64"] as const).every((key) => before.payload[key] === payload[key]);
    const id = isRepeat ? before.id : globalThis.crypto?.randomUUID?.() ?? `message-${Date.now()}`;
    unsent.current = { id, conversationId, payload };
    const optimistic: ChatMessage = {
      id,
      kind: payload.kind === "file" ? "text" : payload.kind,
      text: withClaude ? payload.text : withoutTag(payload.text),
      dataUrl,
      heard: "",
      outgoing: true,
      sender: "human",
      timestamp: new Date().toISOString(),
      status: "sending",
      deliverTo: withClaude ? ["claude"] : addressee ? [addressee] : ["desktop", "laptop"],
      attachments: payload.name && dataUrl ? [documentInfo(payload.name, Math.floor(payload.data_base64.length * 0.75), dataUrl)] : [],
      files: [],
      choices: [],
      recordKind: payload.kind,
      channel: "human",
      replyTo: "",
      command: "",
    };

    setMessageCache((current) => ({
      ...current,
      [conversationId]: [...(current[conversationId] ?? []), optimistic],
    }));
    setSending(true);

    try {
      await apiRequest<unknown>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
        method: "POST",
        token,
        body: { id, ...payload },
      });
      unsent.current = undefined;
      refresh();
    } catch (cause) {
      // It goes back into the message field, so it leaves the chat again.
      setMessageCache((current) => ({ ...current, [conversationId]: (current[conversationId] ?? []).filter((message) => message.id !== id) }));
      if (isAuthError(cause)) handleUnauthorized();
      throw cause;
    } finally {
      setSending(false);
    }
  }, [selectedId, withClaude, sending, token, refresh, handleUnauthorized]);

  /** A linked chat is not known until the list is there. If the list cannot be loaded, it says why. */
  const showsChat = selectedId !== null && (selectedConversation !== null || conversationsLoading);
  const messages = selectedId ? withReactions(sortMessages(messageCache[selectedId] ?? [])) : [];

  if (authState === "checking") {
    return (
      <main className="flex h-full items-center justify-center bg-wa-panel-bg text-wa-text-primary">
        <span role="status" aria-label="Connecting to the desktop" className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-wa-primary text-white"><MessageCircle size={28} /></span>
      </main>
    );
  }

  if (authState === "unreachable") {
    return (
      <main role="alert" className="flex h-full items-center justify-center bg-wa-panel-bg p-4 text-center text-wa-text-primary">
        <div className="flex max-w-80 flex-col items-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-wa-panel-header-bg text-wa-text-secondary"><WifiOff size={28} /></span>
          <p className="mt-4 text-sm leading-6 text-wa-text-secondary">{authError}</p>
          <button type="button" onClick={() => setAttempt((value) => value + 1)} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 text-sm font-medium text-white hover:bg-wa-primary-hover"><RefreshCw size={16} /> Retry</button>
        </div>
      </main>
    );
  }

  if (authState !== "authenticated") {
    return <LoginScreen busy={authBusy} error={authError} onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-full w-full overflow-hidden bg-wa-panel-bg text-wa-text-primary">
      <aside className={`${showsChat ? "hidden md:flex" : "flex"} w-full shrink-0 border-wa-border pl-[env(safe-area-inset-left,0px)] md:w-[calc(360px+env(safe-area-inset-left,0px))] md:border-r lg:w-[calc(400px+env(safe-area-inset-left,0px))] min-h-0`}>
        <ConversationSidebar
          conversations={conversations}
          selectedId={selectedId}
          onSelect={select}
          onNew={() => setNewChatOpen(true)}
          loading={conversationsLoading}
          error={conversationsError}
          connected={bridgeOnline}
          onRetry={refresh}
        />
      </aside>

      <main className={`${showsChat ? "flex" : "hidden md:flex"} min-w-0 min-h-0 flex-1 pr-[env(safe-area-inset-right,0px)]`}>
        {selectedConversation ? (
          <ChatPanel
            conversation={selectedConversation}
            key={selectedConversation.id}
            messages={messages}
            turns={selectedId ? turnCache[selectedId] ?? [] : []}
            presence={presence}
            notice={notice}
            approvals={approvals}
            busyIn={Object.fromEntries(conversations.filter((item) => item.id !== selectedConversation.id).flatMap((item) => item.working.map((device) => [device, item.title])))}
            needsYouElsewhere={conversations.some((item) => item.needsYou && item.id !== selectedConversation.id)}
            onAnswer={async (approval: Approval, allow: boolean) => request(`/api/conversations/${encodeURIComponent(selectedConversation.id)}/approvals/${approval.id}`, { allow, ...await proofFor(approval, allow) })}
            loading={!selectedId || (!messageCache[selectedId] && !messagesError)}
            error={messageCache[selectedConversation.id] ? "" : messagesError}
            offline={!bridgeOnline}
            actionError={actionError}
            onDismissError={() => setActionError("")}
            sending={sending}
            onBack={() => select(null)}
            onSend={sendMessage}
            onReply={(text: string) => void sendMessage({ kind: "text", text: withClaude ? text : `@desktop ${text}`, mime: "text/plain", data_base64: "" }).catch((cause: unknown) => setActionError(errorMessage(cause)))}
            onRetry={refresh}
            onRetryTurn={(turn: Turn) => void act(`/api/conversations/${encodeURIComponent(selectedConversation.id)}/retry`, { message_id: turn.messageId, device: turn.device })}
            onStop={(device: Device) => act(`/api/conversations/${encodeURIComponent(selectedConversation.id)}/interrupt`, { device })}
            onWake={() => void act("/api/laptop/wake", {})}
            onRelease={() => void act("/api/laptop/release", {})}
            onDelete={() => void act(`/api/conversations/${encodeURIComponent(selectedConversation.id)}`, undefined, "DELETE")}
          />
        ) : showsChat ? <div className="chat-wallpaper h-full w-full" /> : (
          <div className="chat-wallpaper flex h-full w-full flex-col items-center justify-center p-6 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-3xl bg-wa-panel-bg text-wa-primary shadow-sm"><MessageCircle size={31} /></span>
            <h2 className="mt-5 text-xl font-semibold">Your shared conversations</h2>
            <button type="button" onClick={() => setNewChatOpen(true)} className="mt-5 inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 font-medium text-white hover:bg-wa-primary-hover"><Plus size={18} /> New chat</button>
          </div>
        )}
      </main>

      {newChatOpen && <NewConversationDialog onClose={() => setNewChatOpen(false)} onCreate={createConversation} />}
    </div>
  );
}
