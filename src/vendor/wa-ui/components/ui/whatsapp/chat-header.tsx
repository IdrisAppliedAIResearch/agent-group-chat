import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

const CELL = "flex size-11 shrink-0 items-center justify-center rounded-full text-wa-icon-default transition-colors hover:bg-wa-hover";

interface ChatHeaderProps {
  onBack: () => void;
  /** Something elsewhere in the list needs the person. Marked on the back arrow while the list is hidden. */
  attention: boolean;
  /** Name, status and everything that opens from them. */
  children: ReactNode;
  actions: ReactNode;
}

export function ChatHeader({ onBack, attention, children, actions }: ChatHeaderProps) {
  return (
    <header className="safe-top font-wa z-20 flex shrink-0 items-center gap-1 border-b border-wa-border bg-wa-panel-header-bg px-[10px]">
      <button type="button" onClick={onBack} aria-label={attention ? "Back. Another chat needs you" : "Back"} title="Back" className={cn(CELL, "relative")}>
        <svg viewBox="0 0 24 24" height="24" width="24" fill="currentColor" aria-hidden="true"><path d="M12 4l1.4 1.4L7.8 11H20v2H7.8l5.6 5.6L12 20l-8-8z" /></svg>
        {attention && <span className="absolute right-1.5 top-1.5 size-2.5 rounded-full bg-wa-yellow-400 md:hidden" />}
      </button>
      {children}
      {actions}
    </header>
  );
}
