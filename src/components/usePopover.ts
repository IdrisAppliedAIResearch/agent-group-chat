import { useEffect, useRef, useState } from "react";

/** A panel under the header. A press outside it or Escape closes it. */
export const PANEL = "absolute top-full mt-1 overflow-hidden rounded-xl border border-wa-border bg-wa-panel-bg text-wa-text-primary shadow-2xl";

export function usePopover() {
  const [open, setOpen] = useState(false);
  /** Goes around both the button and the panel. */
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      root.current?.querySelector("button")?.focus();
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("pointerdown", onPointer); window.removeEventListener("keydown", onKey); };
  }, [open]);
  return { open, setOpen, root };
}
