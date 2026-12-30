import { MessageCircleQuestion, ShieldAlert } from "lucide-react";
import { DEVICE_IDS, DEVICES, deviceStatus, hasOpenTurn, runningTurn, type DeviceStatus, type Mark, type Situation } from "../lib/devices";
import { formatModel } from "../lib/format";
import type { Conversation, Device } from "../lib/types";
import { Avatar } from "./Avatar";
import { ChatPicture } from "./ChatPicture";
import { StopButton, type OnStop } from "./StopButton";
import { TypingDots } from "./TypingDots";
import { PANEL, usePopover } from "./usePopover";

interface ChatTitleProps {
  chat: Conversation;
  situation: Situation;
  offline: boolean;
  onStop: OnStop;
}

const DOTS: Partial<Record<Mark, string>> = {
  ready: "bg-wa-unread-marker",
  soon: "animate-pulse bg-wa-yellow-400",
  off: "bg-wa-icon-lighter/60",
  problem: "bg-wa-red-300",
};

function StatusMark({ mark }: { mark: Mark }) {
  if (mark === "working") return <span className="text-wa-emerald-400"><TypingDots small /></span>;
  if (mark === "permission") return <ShieldAlert size={14} className="text-wa-yellow-400" aria-hidden="true" />;
  if (mark === "question") return <MessageCircleQuestion size={14} className="text-wa-yellow-400" aria-hidden="true" />;
  return <span className={`size-[7px] shrink-0 rounded-full ${DOTS[mark]}`} />;
}

/** The chat's name with both devices under it, where a chat app says "online" or "typing…". A tap tells more. */
export function ChatTitle({ chat, situation, offline, onStop }: ChatTitleProps) {
  const { open, setOpen, root } = usePopover();
  const { presence, turns, working } = situation;
  const devices = DEVICE_IDS.map((id) => ({ id, status: deviceStatus(id, situation) }));
  const spoken = offline ? "Connecting" : devices.map(({ id, status }) => `${DEVICES[id].name}: ${status.sentence}.`).join(" ");
  return (
    <div ref={root} className="min-w-0 flex-1">
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={`${chat.title}. Device details`} className="flex h-11 w-full items-center gap-[10px] text-left">
        <ChatPicture chat={chat} className="size-wa-avatar-sm" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-[16px] leading-[21px] text-wa-text-primary">{chat.title}</span>
          <span className="flex h-5 items-center gap-3 truncate text-[13px] leading-[20px] text-wa-text-secondary">
            {offline ? "connecting…" : devices.map(({ id, status }) => <span key={id} className="flex items-center gap-1.5"><Avatar agent={id} className="size-[17px]" /><StatusMark mark={status.mark} />{status.word}</span>)}
          </span>
        </span>
      </button>
      <p role="status" className="sr-only">{spoken}</p>
      {open && (
        <ul className={`${PANEL} inset-x-[10px] py-1 @xl:left-[58px] @xl:right-auto @xl:w-80`}>
          {devices.map(({ id, status }) => (
            <DeviceRow key={id} device={id} status={status} steps={runningTurn(turns, id)?.steps ?? 0} model={presence?.[id].model.model ?? ""} onStop={hasOpenTurn(turns, id) || working.includes(id) ? onStop : undefined} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** The same place in the chat with Claude alone. There is nothing more to tell, so it is no button. */
export function ClaudeTitle({ chat, situation: { presence, working }, offline }: Omit<ChatTitleProps, "onStop">) {
  const typing = !offline && working.includes("claude");
  return (
    <div className="flex h-11 min-w-0 flex-1 items-center gap-[10px]">
      <ChatPicture chat={chat} className="size-wa-avatar-sm" />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="truncate text-[16px] leading-[21px] text-wa-text-primary">{chat.title}</span>
        <span role="status" className={`h-5 truncate text-[13px] leading-[20px] ${typing ? "text-wa-emerald-400" : "text-wa-text-secondary"}`}>{offline ? "connecting…" : typing ? "typing…" : presence?.claude?.state}</span>
      </div>
    </div>
  );
}

/** A member of the chat, as in WhatsApp's group info. */
function DeviceRow({ device, status, steps, model, onStop }: { device: Device; status: DeviceStatus; steps: number; model: string; onStop?: OnStop }) {
  return (
    <li className="flex items-center gap-[10px] py-2 pl-3 pr-1.5">
      <Avatar agent={device} className="size-wa-avatar-sm" />
      <span className="min-w-0 flex-1 text-[13px] leading-[18px] text-wa-text-secondary [overflow-wrap:anywhere]">
        <span className="flex items-center gap-1.5 text-[15px] leading-5 text-wa-text-primary">{DEVICES[device].name}<StatusMark mark={status.mark} /></span>
        <span className="block">{status.sentence}{steps > 1 && `, step ${steps}`}</span>
        {model && <span className="block">{formatModel(model)}</span>}
      </span>
      {onStop && <StopButton device={device} onStop={onStop} />}
    </li>
  );
}
