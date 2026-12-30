import { useEffect, useState } from "react";
import { ChatBubble } from "@/components/ui/whatsapp/chat-bubble";
import { activity, DEVICES } from "../lib/devices";
import { formatClock, formatElapsed } from "../lib/format";
import type { Device, Turn } from "../lib/types";
import { Avatar } from "./Avatar";
import { StopButton, type OnStop } from "./StopButton";
import { TypingDots } from "./TypingDots";

/** An agent at work: its next message, still being written. Without a turn all that is known is that it works. */
export function LiveBubble({ device, turn, onStop }: { device: Device; turn?: Turn; onStop: OnStop }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const { name, color } = DEVICES[device];
  const { icon: ActivityIcon, label, held } = turn ? activity(turn, now) : { icon: null, label: "Working", held: false };
  const since = turn && (turn.startedAt || turn.queuedAt);
  return (
    <ChatBubble
      variant="incoming"
      sender={name}
      senderColor={color}
      avatar={<Avatar agent={device} className="size-7" />}
      showTail
      className="min-w-[128px]"
      timestamp={since && <span className="tabular-nums"><span aria-hidden="true">{formatClock(since, now)}</span><span className="sr-only">{formatElapsed(since, now)}</span></span>}
      aside={<StopButton device={device} onStop={onStop} />}
    >
      {held
        ? <span className="flex items-center gap-2">{ActivityIcon && <ActivityIcon size={16} aria-hidden="true" className="shrink-0 text-wa-yellow-400" />}{label}</span>
        : <span role="img" aria-label={label} title={label} className="flex h-[19px] items-center justify-between text-wa-text-secondary"><TypingDots />{ActivityIcon && <ActivityIcon size={16} />}</span>}
    </ChatBubble>
  );
}

/** Claude at work, in the chat with it alone. More is not known, and nothing here stops it. */
export function TypingBubble() {
  return (
    <ChatBubble variant="incoming" direct showTail className="min-w-0">
      <span role="img" aria-label="Claude is typing" title="Claude is typing" className="flex h-[19px] items-center text-wa-text-secondary"><TypingDots /></span>
    </ChatBubble>
  );
}
