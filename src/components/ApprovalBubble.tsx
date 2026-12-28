import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, ShieldAlert, X } from "lucide-react";
import { ChatBubble, REPLY_BUTTON } from "@/components/ui/whatsapp/chat-bubble";
import { errorMessage } from "../lib/api";
import { DEVICES } from "../lib/devices";
import type { Approval } from "../lib/types";
import { partsOf, visible } from "../lib/visible";
import { Avatar } from "./Avatar";

export type OnAnswer = (approval: Approval, allow: boolean) => Promise<void>;

interface ApprovalBubbleProps {
  approval: Approval;
  /** How many requests of this agent wait, with this one. */
  waiting: number;
  /** The bubbles have just moved, so a tap may have meant another one. */
  isMoving: () => boolean;
  onAnswer: OnAnswer;
}

/**
 * What the agent wants, in full. It never grows past the screen: a long command scrolls in here, and the
 * buttons below stay in view. While there is more to read, the lower edge fades out.
 */
function Request({ children }: { children: ReactNode }) {
  const area = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);
  const measure = () => {
    const { scrollHeight, scrollTop, clientHeight } = area.current!;
    setMore(scrollHeight - scrollTop - clientHeight > 4);
  };
  useLayoutEffect(() => {
    const observer = new ResizeObserver(measure);
    observer.observe(area.current!);
    for (const part of area.current!.children) observer.observe(part);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="relative -mx-3">
      <div ref={area} onScroll={measure} tabIndex={0} role="group" aria-label="The whole request" className="max-h-[max(7rem,calc(100dvh-22rem))] overflow-y-auto px-3 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-wa-primary">{children}</div>
      {more && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 flex h-14 items-end justify-center bg-gradient-to-t from-wa-bubble-incoming to-transparent">
          <ChevronDown size={20} className="text-wa-text-secondary" />
        </div>
      )}
    </div>
  );
}

/** A text whose parts stand in their real order, and in which whatever was hidden stands out. */
function Shown({ text }: { text: string }) {
  return partsOf(text).map(({ text: part, kind }, index) => {
    if (kind === "hidden") return <mark key={index} className="bg-transparent text-wa-yellow-400">{part}</mark>;
    return kind === "backwards" ? <bdi key={index}>{part}</bdi> : part;
  });
}

/** An agent asks before it goes on: a message with two reply buttons. */
export function ApprovalBubble({ approval, waiting, isMoving, onAnswer }: ApprovalBubbleProps) {
  const { name, color } = DEVICES[approval.device];
  // With the lock, exactly this gets signed, so nothing else may stand here.
  const asked = approval.owner?.text ?? visible(approval.command);
  const reason = approval.owner ? approval.reason : visible(approval.reason);
  const [busy, setBusy] = useState(false);
  /** Why the answer did not get through, for example because the laptop is gone. */
  const [problem, setProblem] = useState("");
  const answer = async (allow: boolean) => {
    if (isMoving()) return;
    setBusy(true);
    setProblem("");
    try {
      await onAnswer(approval, allow);
      // The next news from the bridge takes this bubble away. Until then there is nothing left to answer.
      await new Promise((resolve) => setTimeout(resolve, 2000));
    } catch (cause) {
      setProblem(errorMessage(cause));
    }
    setBusy(false);
  };
  return (
    <section aria-label={`The ${approval.device} needs your permission`}>
      <ChatBubble
        variant="incoming"
        className="min-w-[256px]"
        showTail
        senderColor={color}
        avatar={<Avatar device={approval.device} className="size-7" />}
        sender={<>{name}<ShieldAlert size={16} aria-hidden="true" className="text-wa-yellow-400" />{waiting > 1 && <span className="ml-auto font-normal text-wa-bubble-meta" title={`${waiting} requests are waiting`}>1/{waiting}</span>}</>}
        actions={
          <div className="grid grid-cols-2 divide-x divide-wa-border">
            <button type="button" disabled={busy} onClick={() => void answer(false)} className={`${REPLY_BUTTON} text-wa-text-critical`}><X size={18} aria-hidden="true" />Deny</button>
            <button type="button" disabled={busy} onClick={() => void answer(true)} className={`${REPLY_BUTTON} text-wa-emerald-400`}><Check size={18} aria-hidden="true" />Allow</button>
          </div>
        }
      >
        <Request>
          <p className="[overflow-wrap:anywhere]">{reason ? <Shown text={reason} /> : `Allow ${approval.tool || "this"}?`}</p>
          {(reason + asked).includes("⟨") && <p role="note" className="mt-2 rounded-[0.4rem] bg-wa-yellow-400/10 p-2.5 text-[13px] leading-[18px] text-wa-yellow-400">Careful: this contains hidden characters. They are shown as ⟨ ⟩. Deny it if you did not expect them.</p>}
          {asked && <pre dir="ltr" className="mt-2 whitespace-pre-wrap rounded-[0.4rem] bg-wa-bg-deeper p-2.5 font-mono text-[12.5px] leading-[18px] [overflow-wrap:anywhere]"><Shown text={asked} /></pre>}
        </Request>
        {problem && <p role="alert" className="mt-2 text-[13px] leading-[18px] text-wa-text-critical [overflow-wrap:anywhere]">{problem}</p>}
      </ChatBubble>
    </section>
  );
}
