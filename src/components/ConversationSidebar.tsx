import { useMemo, useState } from "react";
import { MessageCircle, MessageCircleQuestion, Plus, RefreshCw, Search } from "lucide-react";
import { ChatListItem } from "@/components/ui/whatsapp/chat-list-item";
import { DEVICE_IDS, DEVICES } from "../lib/devices";
import { formatConversationTime, formatPreview, withoutTag } from "../lib/format";
import type { Conversation } from "../lib/types";
import { ChatPicture } from "./ChatPicture";

interface ConversationSidebarProps {
  conversations: Conversation[];
  selectedId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  loading: boolean;
  error: string;
  connected: boolean;
  onRetry: () => void;
}

export function ConversationSidebar({ conversations, selectedId, onSelect, onNew, loading, error, connected, onRetry }: ConversationSidebarProps) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? conversations.filter(({ title, lastMessage }) => `${title} ${lastMessage}`.toLowerCase().includes(needle)) : conversations;
  }, [conversations, query]);

  return (
    <div className="flex h-full min-h-0 w-full flex-col bg-wa-panel-bg text-wa-text-primary">
      <header className="safe-top flex shrink-0 items-center justify-between gap-3 border-b border-wa-border bg-wa-panel-bg pl-4 pr-[14px]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-wa-primary text-white"><MessageCircle size={22} /></span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold">Chats</h1>
            <p className="truncate text-xs text-wa-text-secondary">You, desktop and laptop</p>
          </div>
        </div>
        <button type="button" onClick={onNew} aria-label="New chat" title="New chat" className="flex size-11 shrink-0 items-center justify-center rounded-full text-wa-icon-default transition-colors hover:bg-wa-hover hover:text-wa-primary"><Plus size={23} /></button>
      </header>

      <div className="shrink-0 px-3 pb-2 pt-3">
        <label className="flex h-11 items-center gap-2 rounded-xl bg-wa-bg-wash px-3 text-wa-text-secondary focus-within:ring-1 focus-within:ring-wa-primary">
          <Search size={17} aria-hidden="true" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search chats" aria-label="Search chats" className="w-full bg-transparent text-wa-text-primary outline-none placeholder:text-wa-text-secondary" />
        </label>
        <div role="status" className="mt-2 flex items-center gap-2 px-1 text-xs text-wa-text-secondary">
          <span className={`h-2 w-2 rounded-full ${connected ? "bg-wa-unread-marker" : "animate-pulse bg-wa-yellow-400"}`} />
          {connected || loading ? "Connected" : "Connecting…"}
          <span className="ml-auto">{conversations.length} {conversations.length === 1 ? "chat" : "chats"}</span>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto pb-3">
        {loading ? (
          <div className="space-y-2 p-3" role="status" aria-label="Loading chats">
            {[0, 1, 2, 3].map((item) => <div key={item} className="flex animate-pulse items-center gap-3 rounded-xl p-3"><div className="h-12 w-12 rounded-full bg-wa-active" /><div className="flex-1 space-y-2"><div className="h-3 w-2/3 rounded bg-wa-active" /><div className="h-3 w-full rounded bg-wa-hover" /></div></div>)}
          </div>
        ) : error && conversations.length === 0 ? (
          <div role="alert" className="m-3 rounded-2xl bg-wa-red-300/10 p-4 text-sm leading-5 text-wa-text-critical">
            <p>{error}</p>
            <button type="button" onClick={onRetry} className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 font-medium text-white hover:bg-wa-primary-hover"><RefreshCw size={15} /> Retry</button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex h-full min-h-64 flex-col items-center justify-center px-8 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-wa-bg-wash text-wa-icon-default"><MessageCircle size={27} /></span>
            <h2 className="mt-4 font-medium">{query ? "No matching chats" : "No chats yet"}</h2>
            {!query && <button type="button" onClick={onNew} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 font-medium text-white hover:bg-wa-primary-hover"><Plus size={17} /> New chat</button>}
          </div>
        ) : (
          <div className="py-1">
            {filtered.map((conversation) => (
              <ChatListItem
                key={conversation.id}
                name={conversation.title}
                picture={<ChatPicture chat={conversation} className="size-wa-avatar-md" />}
                preview={<Preview conversation={conversation} />}
                timestamp={formatConversationTime(conversation.timestamp)}
                isSelected={selectedId === conversation.id}
                label={`Open conversation ${conversation.title}${conversation.needsYou ? ", needs you" : ""}${conversation.working.length > 0 ? `, ${conversation.working.join(" and ")} working` : ""}`}
                onClick={() => onSelect(conversation.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** What waits for the person comes first, then who is at work, then the last message. */
function Preview({ conversation: { working, needsYou, lastMessage, withClaude } }: { conversation: Conversation }) {
  if (needsYou) return <span className="flex items-center gap-1 text-wa-yellow-400"><MessageCircleQuestion size={15} aria-hidden="true" />Needs you</span>;
  if (withClaude && working.includes("claude")) return <span className="text-wa-emerald-400">typing…</span>;
  const devices = DEVICE_IDS.filter((id) => working.includes(id));
  if (devices.length > 0) {
    return (
      <span className="flex items-center gap-1 text-wa-emerald-400">
        {devices.map((id) => { const { icon: DeviceIcon } = DEVICES[id]; return <DeviceIcon key={id} size={15} aria-hidden="true" />; })}
        working…
      </span>
    );
  }
  return <span className="truncate">{formatPreview(withClaude ? lastMessage : withoutTag(lastMessage)) || "No messages yet"}</span>;
}
