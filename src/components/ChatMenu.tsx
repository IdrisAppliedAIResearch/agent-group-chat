import { useEffect, useState } from "react";
import { EllipsisVertical, Moon, Power, Trash2, type LucideIcon } from "lucide-react";
import type { Presence } from "../lib/types";
import { PANEL, usePopover } from "./usePopover";

interface ChatMenuProps {
  /** The laptop takes part in this chat, so it can be woken and freed here. */
  devices: boolean;
  presence: Presence | null;
  onWake: () => void;
  onRelease: () => void;
  onDelete: () => void;
}

export function ChatMenu({ devices, presence, onWake, onRelease, onDelete }: ChatMenuProps) {
  const { open, setOpen, root } = usePopover();
  const [confirming, setConfirming] = useState(false);
  useEffect(() => { if (!open) setConfirming(false); }, [open]);

  const laptop = presence?.laptop;
  const awake = laptop?.state === "online" && laptop.model.state !== "none";
  const run = (action: () => void) => () => { setOpen(false); action(); };

  return (
    <div ref={root}>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-label="Chat options" title="Chat options" aria-haspopup="menu" aria-expanded={open} className="flex size-11 items-center justify-center rounded-full text-wa-icon-default transition-colors hover:bg-wa-hover"><EllipsisVertical size={20} /></button>
      {open && (
        <div role="menu" className={`${PANEL} right-[10px] w-52 py-1`}>
          {devices && !awake && <Item icon={Power} hint="Wakes it and loads its model" onClick={run(onWake)}>Wake laptop</Item>}
          {devices && laptop?.state === "online" && <Item icon={Moon} hint="Stops its work and unloads its model" onClick={run(onRelease)}>Free laptop</Item>}
          {confirming ? (
            <div className="-mb-1 grid grid-cols-2 divide-x divide-wa-border border-t border-wa-border text-sm font-medium">
              <button type="button" role="menuitem" onClick={() => setConfirming(false)} className="h-11 hover:bg-wa-hover">Keep</button>
              <button type="button" role="menuitem" onClick={run(onDelete)} className="h-11 text-wa-text-critical hover:bg-wa-hover">Delete</button>
            </div>
          ) : <Item icon={Trash2} danger onClick={() => setConfirming(true)}>Delete chat</Item>}
        </div>
      )}
    </div>
  );
}

function Item({ icon: ItemIcon, hint, danger = false, onClick, children }: { icon: LucideIcon; hint?: string; danger?: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" role="menuitem" title={hint} onClick={onClick} className={`flex h-11 w-full items-center gap-3 px-4 text-left text-sm hover:bg-wa-hover ${danger ? "text-wa-text-critical" : ""}`}>
      <ItemIcon size={18} aria-hidden="true" className={danger ? "" : "text-wa-icon-default"} />{children}
    </button>
  );
}
