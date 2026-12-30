import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { type MessageStatus, MessageStatusIcon } from "./message-status";

/** One of the buttons attached to the bottom of a bubble. */
export const REPLY_BUTTON = "flex min-h-11 w-full items-center justify-center gap-2 px-3 py-2 text-[14.2px] font-medium leading-[19px] transition-colors hover:bg-wa-hover disabled:opacity-50";

interface ChatBubbleProps {
  variant: "incoming" | "outgoing";
  /** In a chat of two: no column for pictures, so both sides mirror each other. */
  direct?: boolean;
  /** The sender's name and what belongs beside it. Shown on incoming messages. */
  sender?: ReactNode;
  /** Text color class of the sender's name. */
  senderColor?: string;
  /** The sender's picture, beside the last bubble of a run. */
  avatar?: ReactNode;
  timestamp?: ReactNode;
  status?: MessageStatus;
  /** Left end of the line that carries the time. */
  meta?: ReactNode;
  showTail: boolean;
  /** Reply buttons attached to the bottom edge. */
  actions?: ReactNode;
  /** Hangs on the lower edge, just below the time. It takes no room, so nothing moves when it appears. */
  reaction?: ReactNode;
  /** A control next to the bubble, on the wallpaper. */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChatBubble({ variant, direct = false, sender, senderColor, avatar, timestamp, status, meta, showTail, actions, reaction, aside, children, className }: ChatBubbleProps) {
  const isOutgoing = variant === "outgoing";
  return (
    <div className={cn("flex w-full", isOutgoing ? "justify-end" : cn("justify-start", !direct && "@max-[640px]:pr-6"), showTail ? "mb-[6px]" : "mb-[2px]")}>
      {/* Every incoming bubble keeps the column free, so all of them share one edge. */}
      {!isOutgoing && !direct && <span className="mr-[10px] flex w-7 shrink-0 items-end">{showTail && avatar}</span>}
      <div
        className={cn(
          "font-wa relative min-w-[80px] max-w-[var(--wa-msg-max-width)] rounded-lg px-3 pb-[7px] pt-[6px]",
          isOutgoing ? "on-green bg-wa-bubble-outgoing" : "bg-wa-bubble-incoming",
          showTail && (isOutgoing ? "rounded-br-none" : "rounded-bl-none"),
          className,
        )}
      >
        {/* Tail: the WhatsApp Web shape, at the bottom corner */}
        {showTail && (
          <svg viewBox="0 0 8 13" width="8" height="13" aria-hidden="true" className={cn("absolute bottom-0", isOutgoing ? "-right-[8px] fill-wa-bubble-outgoing" : "-left-[8px] fill-wa-bubble-incoming")}>
            <path d={isOutgoing ? "M5.188 13H0V1.807l6.467 8.625C7.526 11.844 6.958 13 5.188 13z" : "M2.812 13H8V1.807L1.533 10.432C0.474 11.844 1.042 13 2.812 13z"} />
          </svg>
        )}

        {!isOutgoing && sender && <p className={cn("mb-0.5 flex items-center gap-1 text-[12.8px] font-medium leading-[22px]", senderColor)}>{sender}</p>}

        <div className="text-[14.2px] leading-[19px] text-wa-text-primary">{children}</div>

        {(timestamp || meta) && (
          <div className="mt-[2px] flex h-[15px] items-center justify-end gap-[3px] text-[11px] leading-[15px] text-wa-bubble-meta">
            {meta && <span className="mr-auto flex items-center gap-1 pr-3">{meta}</span>}
            {timestamp}
            {status && <MessageStatusIcon status={status} />}
          </div>
        )}

        {actions && <div className="-mx-3 -mb-[7px] mt-[9px] overflow-hidden rounded-br-lg border-t border-wa-border">{actions}</div>}
        {reaction && <div className="absolute -bottom-[13px] left-2 z-1 rounded-full border-2 border-wa-wallpaper-bg bg-wa-bubble-incoming">{reaction}</div>}
      </div>
      {aside}
    </div>
  );
}
