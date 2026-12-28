import { useState } from "react";
import { Check, ShieldAlert, X } from "lucide-react";
import { ChatBubble, REPLY_BUTTON } from "@/components/ui/whatsapp/chat-bubble";
import { DEVICES } from "../lib/devices";
import type { Approval } from "../lib/types";
import { Avatar } from "./Avatar";

export type OnAnswer = (approval: Approval, allow: boolean) => Promise<void>;

/** The desktop agent asks before it goes on: a message with two reply buttons. */
export function ApprovalBubble({ approval, waiting, onAnswer }: { approval: Approval; waiting: number; onAnswer: OnAnswer }) {
  const [busy, setBusy] = useState(false);
  const answer = async (allow: boolean) => {
    setBusy(true);
    await onAnswer(approval, allow);
    setBusy(false);
  };
  return (
    <section aria-label="The desktop needs your permission">
      <ChatBubble
        variant="incoming"
        className="min-w-[256px]"
        showTail
        senderColor={DEVICES.desktop.color}
        avatar={<Avatar device="desktop" className="size-7" />}
        sender={<>{DEVICES.desktop.name}<ShieldAlert size={16} aria-hidden="true" className="text-wa-yellow-400" />{waiting > 1 && <span className="ml-auto font-normal text-wa-bubble-meta" title={`${waiting} requests are waiting`}>1/{waiting}</span>}</>}
        actions={
          <div className="grid grid-cols-2 divide-x divide-wa-border">
            <button type="button" disabled={busy} onClick={() => void answer(false)} className={`${REPLY_BUTTON} text-wa-text-critical`}><X size={18} aria-hidden="true" />Deny</button>
            <button type="button" disabled={busy} onClick={() => void answer(true)} className={`${REPLY_BUTTON} text-wa-emerald-400`}><Check size={18} aria-hidden="true" />Allow</button>
          </div>
        }
      >
        <p className="[overflow-wrap:anywhere]">{approval.reason || `Allow ${approval.tool || "this"}?`}</p>
        {approval.command && <pre className="mt-2 whitespace-pre-wrap rounded-[0.4rem] bg-wa-bg-deeper p-2.5 font-mono text-[12.5px] leading-[18px] [overflow-wrap:anywhere]">{approval.command}</pre>}
      </ChatBubble>
    </section>
  );
}
