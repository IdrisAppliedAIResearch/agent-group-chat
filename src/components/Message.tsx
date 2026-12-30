import { useState } from "react";
import { ArrowRight, ImageOff, MessageCircleQuestion, Paperclip, RotateCcw, VolumeX } from "lucide-react";
import { ChatBubble, REPLY_BUTTON } from "@/components/ui/whatsapp/chat-bubble";
import { AGENTS, DEVICES, isAgent, isDevice, isFailed, messageStatus } from "../lib/devices";
import { formatMessageTime } from "../lib/format";
import type { ChatMessage, FileInfo, Turn } from "../lib/types";
import { Avatar } from "./Avatar";
import { FileCards, type OpenFiles } from "./FileCard";
import { Fold } from "./Fold";
import { MarkdownMessage } from "./MarkdownMessage";
import { isPicture, Picture, Pictures } from "./Picture";
import { VoiceMessage } from "./VoiceMessage";

interface MessageProps {
  /** In a chat of two everyone knows who writes, so names and pictures are left out. */
  direct: boolean;
  message: ChatMessage;
  turns: Turn[];
  showTail: boolean;
  /** Set on a question the person has not answered yet. */
  onReply?: (text: string) => void;
  sending: boolean;
  onRetryTurn: (turn: Turn) => void;
  onOpen: OpenFiles;
  /** Written by one agent for the other, so it folds much earlier. */
  betweenAgents: boolean;
  /** All of a long message is shown. */
  unfolded: boolean;
  onUnfold: () => void;
}

export function Message({ direct, message, turns, showTail, onReply, sending, onRetryTurn, onOpen, betweenAgents, unfolded, onUnfold }: MessageProps) {
  const { outgoing, sender } = message;
  const status = messageStatus(message, turns);
  const agent = isAgent(sender) ? AGENTS[sender] : undefined;
  // A finished answer goes to everyone. Only what one agent writes to the other names its reader.
  const peer = !outgoing && message.channel !== "settlement" && message.deliverTo.length === 1 ? message.deliverTo : [];
  const waiting = turns.filter((turn) => turn.state === "queued").map((turn) => turn.device);
  const pictures = message.attachments.filter(isPicture);
  const files = message.attachments.filter((file) => !isPicture(file));
  /** The numbers of the pictures that can be seen in the text, where it names them. The others stand below it. */
  const [seen, setSeen] = useState("");
  const inText = seen.split(" ");
  return (
    <ChatBubble
      variant={outgoing ? "outgoing" : "incoming"}
      direct={direct}
      sender={!direct && <>{agent?.name ?? sender}<Recipients ids={peer} waiting={waiting} />{onReply && <MessageCircleQuestion size={16} aria-hidden="true" className="text-wa-yellow-400" />}</>}
      senderColor={agent?.color ?? "text-wa-emerald-500"}
      avatar={isAgent(sender) && <Avatar agent={sender} className="size-7" />}
      timestamp={formatMessageTime(message.timestamp)}
      // Ticks are for the person's own messages; between agents only trouble is worth a sign.
      status={outgoing || status === "sending" || status === "failed" ? status : undefined}
      meta={outgoing && !direct && <Recipients ids={message.deliverTo} waiting={waiting} />}
      showTail={showTail}
      className={(onReply && message.choices.length > 0) || files.length > 0 ? "min-w-[256px]" : undefined}
      actions={onReply && message.choices.length > 0 && (
        <div className="divide-y divide-wa-border">
          {message.choices.map((choice) => <button key={choice} type="button" disabled={sending} onClick={() => onReply(choice)} className={`${REPLY_BUTTON} text-wa-emerald-400 [overflow-wrap:anywhere]`}>{choice}</button>)}
        </div>
      )}
      reaction={message.reaction && <Reaction message={message.reaction} />}
    >
      {(message.text || message.attachments.length === 0) && <Content message={message} pictures={pictures} onSeen={setSeen} onOpen={onOpen} betweenAgents={betweenAgents} unfolded={unfolded} onUnfold={onUnfold} />}
      <Pictures files={pictures.filter((_, number) => !inText.includes(String(number)))} onOpen={onOpen} />
      {files.length > 0 && <FileCards files={files} all={message.attachments} onOpen={message.status === "sending" ? () => {} : onOpen} />}
      {message.attachments.length === 0 && message.files.length > 0 && <Files names={message.files} />}
      {turns.filter((turn) => !turn.retried && (isFailed(turn) || turn.state === "cancelled")).map((turn) => <Problem key={turn.device} turn={turn} onRetry={() => onRetryTurn(turn)} />)}
    </ChatBubble>
  );
}

/** The other agent agrees: its thumbs-up beside its face, as small as in WhatsApp. */
function Reaction({ message: { sender, text } }: { message: ChatMessage }) {
  const label = `${text.trim()} from the ${sender}`;
  return (
    <span role="img" aria-label={label} title={label} className="flex h-[18px] items-center gap-[3px] px-[5px] text-[12px] leading-none">
      {text.trim()}
      {isDevice(sender) && <Avatar agent={sender} className="size-[14px]" />}
    </span>
  );
}

/** Whom a message is for. A device that has not been reached yet is dimmed. */
function Recipients({ ids, waiting }: { ids: string[]; waiting: string[] }) {
  const devices = ids.filter(isDevice);
  if (devices.length === 0) return null;
  return (
    <span role="img" aria-label={`To ${devices.join(" and ")}`} title={`To ${devices.join(" and ")}`} className="flex items-center gap-1 text-wa-bubble-meta">
      <ArrowRight size={12} />
      {devices.map((id) => {
        const { icon: DeviceIcon } = DEVICES[id];
        return <DeviceIcon key={id} size={14} className={waiting.includes(id) ? "opacity-60" : undefined} />;
      })}
    </span>
  );
}

interface ContentProps extends Pick<MessageProps, "message" | "onOpen" | "betweenAgents" | "unfolded" | "onUnfold"> {
  pictures: FileInfo[];
  onSeen: (numbers: string) => void;
}

function Content({ message, pictures, onSeen, onOpen, betweenAgents, unfolded, onUnfold }: ContentProps) {
  const { kind, dataUrl, heard } = message;
  // Media without a caption arrives under its file name, which says nothing while the media itself is there.
  const text = kind !== "text" && dataUrl && /^\S+\.\w{2,5}$/.test(message.text) ? "" : message.text;
  const words = (heard || text) && (
    <Fold key={heard + text + pictures.length} open={unfolded} betweenAgents={betweenAgents} onOpen={onUnfold} onSeen={onSeen}>
      {/* No wider than the player: when it arrives, the bubble only grows downwards. */}
      {heard && <p className="mb-1.5 w-0 min-w-full whitespace-pre-wrap text-[13px] leading-[18px] text-wa-text-secondary last:mb-0 [overflow-wrap:anywhere]">{heard}</p>}
      {text && (message.recordKind === "command" || message.recordKind === "result" ? <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{text}</p> : <MarkdownMessage text={text} pictures={pictures} onOpen={onOpen} />)}
    </Fold>
  );
  if (kind === "text") return words || <p className="text-wa-text-secondary">{message.command ? `Command: ${message.command}` : message.recordKind === "result" ? "Command result" : "Empty message"}</p>;
  return (
    <div className="flex flex-col gap-1.5">
      {!dataUrl
        ? <p className="flex items-center gap-2 text-wa-text-secondary">{kind === "image" ? <><ImageOff size={16} aria-hidden="true" />Image unavailable</> : <><VolumeX size={16} aria-hidden="true" />Audio unavailable</>}</p>
        : kind === "audio" ? <VoiceMessage src={dataUrl} isOutgoing={message.outgoing} />
        : <Picture file={{ name: text || "Image", type: "image", url: dataUrl }} onOpen={() => onOpen({ name: text || "Image", type: "image", url: dataUrl })} className="first:mt-[-3px]" />}
      {words && <div>{words}</div>}
    </div>
  );
}

/** Files of an older message, by name only. The first two are enough to recognize them; a tap shows the rest. */
function Files({ names }: { names: string[] }) {
  const [open, setOpen] = useState(false);
  const shown = open || names.length < 4 ? names : names.slice(0, 2);
  const rest = names.length - shown.length;
  return (
    <div className="mt-1.5 flex gap-1.5 text-xs leading-4 text-wa-text-secondary">
      <Paperclip size={13} className="mt-[1.5px] shrink-0" aria-hidden="true" />
      <p className="min-w-0 [overflow-wrap:anywhere]">
        {shown.join(", ")}
        {rest > 0 && <button type="button" onClick={() => setOpen(true)} aria-label={`Show ${rest} more files`} className="relative ml-1.5 text-wa-text-primary after:absolute after:-inset-x-4 after:-inset-y-3.5">+{rest}</button>}
      </p>
    </div>
  );
}

const REASONS: Partial<Record<Turn["state"], string>> = {
  failed: "Could not answer",
  interrupted: "Interrupted",
  cancelled: "Stopped",
  expired: "Never delivered",
};

/** What went wrong at one device, in the frame of a quoted message. A tap sends it again. */
function Problem({ turn, onRetry }: { turn: Turn; onRetry: () => void }) {
  const { name, icon: DeviceIcon } = DEVICES[turn.device];
  const stopped = turn.state === "cancelled";
  const reason = (!stopped && turn.detail) || REASONS[turn.state];
  return (
    <button type="button" onClick={onRetry} aria-label={`${name}: ${reason} Retry`} title="Retry" className={`mb-1 mt-1.5 flex min-h-11 w-full items-center gap-2 rounded-md border-l-4 bg-black/20 py-1.5 pl-2 pr-2.5 text-left text-xs leading-4 transition-colors hover:bg-black/30 ${stopped ? "border-wa-icon-lighter" : "border-wa-text-critical"}`}>
      <DeviceIcon size={16} aria-hidden="true" className="shrink-0" />
      <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{reason}</span>
      <RotateCcw size={16} aria-hidden="true" className="shrink-0" />
    </button>
  );
}
