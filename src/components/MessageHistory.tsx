import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { AlertCircle, ChevronDown, Clock, MessageCircle, MessageCircleQuestion, PauseCircle, RefreshCw, ShieldAlert } from "lucide-react";
import { DEVICE_IDS, isBetweenAgents, openQuestion, runningTurn, worksOnItsOwn, type Situation } from "../lib/devices";
import type { Approval, ChatMessage, FileInfo, Turn } from "../lib/types";
import { ApprovalBubble, type OnAnswer } from "./ApprovalBubble";
import type { OpenFiles } from "./FileCard";
import { FileList, FileViewer } from "./FileViewer";
import { LiveBubble, TypingBubble } from "./LiveBubble";
import { Message } from "./Message";
import type { OnStop } from "./StopButton";

interface MessageHistoryProps {
  /** Only the person and Claude write here. */
  withClaude: boolean;
  messages: ChatMessage[];
  situation: Situation;
  approvals: Approval[];
  notice: string;
  onAnswer: OnAnswer;
  onReply: (text: string) => void;
  sending: boolean;
  onStop: OnStop;
  onRetryTurn: (turn: Turn) => void;
  loading: boolean;
  error: string;
  onRetry: () => void;
}

export function MessageHistory({ withClaude, messages, situation, approvals, notice, onAnswer, onReply, sending, onStop, onRetryTurn, loading, error, onRetry }: MessageHistoryProps) {
  const { turns } = situation;
  const area = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  /** What waits for the person: permission requests, or else a question. */
  const request = useRef<HTMLDivElement>(null);
  const newest = useRef<HTMLDivElement>(null);
  /** Long messages that were opened. They stay open until the chat is left. */
  const [unfolded, setUnfolded] = useState<ReadonlySet<string>>(new Set());
  const [list, setList] = useState<FileInfo[] | null>(null);
  const [file, setFile] = useState<FileInfo | null>(null);
  const open = useCallback<OpenFiles>((opened) => { if (Array.isArray(opened)) setList(opened); else setFile(opened); }, []);

  /** Stay at the newest message while the reader is there, and leave them alone while they read back. */
  const following = useRef(true);
  /** Where the chat has put itself. A scroll event from there does not come from the reader. */
  const placed = useRef(-1);
  /** What the round button leads to, if anything is out of view. */
  const [unseen, setUnseen] = useState<"request" | "newest" | null>(null);

  /** The bubble that waits for the person, in scroll positions. `top` puts its first line in view, `bottom` its last. */
  const waiting = () => {
    const [view, bubble] = [area.current!, request.current];
    return bubble && { top: bubble.offsetTop - 12, bottom: bubble.offsetTop + bubble.offsetHeight + 16 - view.clientHeight, above: bubble.offsetTop + bubble.offsetHeight < view.scrollTop + 44 };
  };
  const measure = () => {
    const { scrollHeight, scrollTop, clientHeight } = area.current!;
    const spot = waiting();
    following.current = scrollHeight - scrollTop - clientHeight < 80;
    setUnseen(spot && (spot.above || scrollTop < spot.bottom - 16) ? "request" : following.current ? null : "newest");
  };
  /** To the newest message, but never past the start of what waits for the person, or of a newest message that is folded. */
  const pin = () => {
    const view = area.current!;
    const bubble = request.current ?? (newest.current?.querySelector("[data-folded]") && newest.current);
    const start = bubble ? bubble.offsetTop - 12 : -1;
    if (following.current) {
      view.scrollTop = view.scrollTop <= start ? start : view.scrollHeight;
      placed.current = view.scrollTop;
    }
    measure();
  };
  const onScroll = () => {
    if (area.current!.scrollTop === placed.current) return;
    placed.current = -1;
    measure();
  };
  const unfold = (id: string) => {
    // It grows downwards from what is being read, so the chat must not scroll to its end.
    following.current = false;
    // A chat that does not fill the page yet stands at its lower edge. The space above it stays, or the text would move up.
    const messages = content.current!;
    messages.style.paddingTop = `${messages.firstElementChild!.getBoundingClientRect().top - messages.getBoundingClientRect().top}px`;
    setUnfolded((ids) => new Set(ids).add(id));
  };
  const catchUp = () => {
    const [view, spot] = [area.current!, waiting()];
    const top = unseen !== "request" || !spot ? view.scrollHeight
      : spot.above || (view.scrollTop < spot.top && spot.top < spot.bottom) ? spot.top : spot.bottom;
    view.scrollTo({ top, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const last = messages.at(-1);
  const { asking } = situation;
  /** The oldest permission request of each agent. What else it asks comes after that. */
  const requests = approvals.filter(({ device }, place) => asking.indexOf(device) === place);
  const requested = requests.map(({ id }) => id).join();
  const question = asking.includes("desktop") ? undefined : openQuestion(messages, turns, withClaude ? "claude" : "desktop");
  useLayoutEffect(() => {
    if (last?.outgoing) following.current = true;
    pin();
  }, [last?.id, last?.outgoing, requested, question?.id]);
  /** When the permission requests last changed. That can move the buttons of one under a finger that meant another. */
  const changed = useRef(0);
  useLayoutEffect(() => { changed.current = performance.now(); }, [requested]);
  const isMoving = () => performance.now() - changed.current < 500;
  // Sizes change on their own too: an image finishes loading, the message field grows, the phone is turned.
  useLayoutEffect(() => {
    const observer = new ResizeObserver(() => pin());
    observer.observe(area.current!);
    observer.observe(content.current!);
    return () => observer.disconnect();
  }, []);

  // While an agent waits for the person, its request stands in for its live bubble.
  const live = DEVICE_IDS.filter((device) => !asking.includes(device) && !(device === "desktop" && question) && (runningTurn(turns, device) || worksOnItsOwn(device, situation)));
  const typing = withClaude && situation.working.includes("claude");
  /** Claude is away, and something written since then has not been read. While it works it does not listen, but it is there. */
  const unread = withClaude && !typing && situation.presence?.claude?.state === "away" && messages.some(({ outgoing, status }) => outgoing && status === "delivered");
  const target = unseen === "newest" ? "Go to the newest message" : requests.length > 0 ? "Go to the permission request" : "Go to the question";
  const senders = [...messages.map((message) => message.sender), ...live, ...(typing ? ["claude"] : []), ...requests.map(({ device }) => device)];

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={area} onScroll={onScroll} className="chat-wallpaper relative min-h-0 flex-1 overflow-y-auto px-3 pt-4 @2xl:px-6">
        <div ref={content} className="mx-auto flex min-h-full max-w-4xl flex-col justify-end pb-4">
          {loading ? (
            <span role="status" aria-label="Loading messages" className="m-auto size-6 animate-spin rounded-full border-2 border-wa-primary/30 border-t-wa-primary" />
          ) : error ? (
            <div role="alert" className="m-auto max-w-md rounded-2xl bg-wa-panel-bg p-5 text-center shadow-lg">
              <AlertCircle className="mx-auto text-wa-text-critical" size={25} />
              <p className="mt-2 text-sm leading-5 text-wa-text-secondary">{error}</p>
              <button type="button" onClick={onRetry} className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 font-medium text-white hover:bg-wa-primary-hover"><RefreshCw size={15} /> Retry</button>
            </div>
          ) : (
            <>
              {senders.length === 0 && (
                <div className="m-auto text-center text-wa-text-secondary">
                  <MessageCircle className="mx-auto" size={34} />
                  <h2 className="mt-3 font-medium text-wa-text-primary">No messages yet</h2>
                </div>
              )}
              {messages.map((message, index) => (
                <div key={message.id} ref={(element) => { if (message === question && requests.length === 0) request.current = element; if (message === last) newest.current = element; }}>
                  <Message direct={withClaude} message={message} turns={turns.filter((turn) => turn.messageId === message.id)} showTail={senders[index + 1] !== message.sender} onReply={message === question ? onReply : undefined} sending={sending} onRetryTurn={onRetryTurn} onOpen={open} betweenAgents={isBetweenAgents(message, messages, turns)} unfolded={unfolded.has(message.id)} onUnfold={() => unfold(message.id)} />
                </div>
              ))}
              {live.map((device) => <LiveBubble key={device} device={device} turn={runningTurn(turns, device)} onStop={onStop} />)}
              {typing && <TypingBubble />}
              {requests.length > 0 && (
                <div ref={request}>
                  {requests.map((approval) => <ApprovalBubble key={approval.id} approval={approval} waiting={asking.filter((device) => device === approval.device).length} isMoving={isMoving} onAnswer={onAnswer} />)}
                </div>
              )}
              {notice && <SystemMessage><PauseCircle size={16} aria-hidden="true" className="shrink-0 text-wa-yellow-400" />{notice}</SystemMessage>}
              {unread && <SystemMessage><Clock size={16} aria-hidden="true" className="shrink-0 text-wa-icon-default" />Claude is away and will read this when back.</SystemMessage>}
            </>
          )}
        </div>
      </div>

      {unseen && (
        <button type="button" onClick={catchUp} aria-label={target} title={target} className={`absolute bottom-4 right-[10px] flex size-11 items-center justify-center rounded-full shadow-lg ${unseen === "request" ? "bg-wa-yellow-400 text-wa-bg" : "bg-wa-panel-header-bg text-wa-icon-default"}`}>
          {unseen === "newest" ? <ChevronDown size={24} aria-hidden="true" /> : requests.length > 0 ? <ShieldAlert size={22} aria-hidden="true" /> : <MessageCircleQuestion size={22} aria-hidden="true" />}
        </button>
      )}

      {list && <FileList files={list} onOpen={setFile} onClose={() => setList(null)} />}
      {file && <FileViewer file={file} nested={list !== null} onClose={() => setFile(null)} />}
    </div>
  );
}

function SystemMessage({ children }: { children: ReactNode }) {
  return <p role="status" className="mx-auto mb-[6px] mt-1 flex max-w-[90%] items-start gap-2 rounded-lg bg-wa-bubble-system px-3 py-2 text-[12.5px] leading-[17px] text-wa-text-primary shadow-sm @2xl:max-w-md">{children}</p>;
}
