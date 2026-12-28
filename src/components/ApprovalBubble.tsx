import { useState } from "react";
import { Check, ShieldAlert, X } from "lucide-react";
import { ChatBubble, REPLY_BUTTON } from "@/components/ui/whatsapp/chat-bubble";
import { errorMessage } from "../lib/api";
import { DEVICES } from "../lib/devices";
import type { Approval } from "../lib/types";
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

/** An agent asks before it goes on: a message with two reply buttons. */
export function ApprovalBubble({ approval, waiting, isMoving, onAnswer }: ApprovalBubbleProps) {
  const { name, color } = DEVICES[approval.device];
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
        <p className="[overflow-wrap:anywhere]">{approval.reason || `Allow ${approval.tool || "this"}?`}</p>
        {approval.command && <pre className="mt-2 whitespace-pre-wrap rounded-[0.4rem] bg-wa-bg-deeper p-2.5 font-mono text-[12.5px] leading-[18px] [overflow-wrap:anywhere]">{approval.command}</pre>}
        {problem && <p role="alert" className="mt-2 text-[13px] leading-[18px] text-wa-text-critical [overflow-wrap:anywhere]">{problem}</p>}
      </ChatBubble>
    </section>
  );
}
