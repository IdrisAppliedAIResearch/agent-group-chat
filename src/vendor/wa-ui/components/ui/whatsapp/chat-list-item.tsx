import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface ChatListItemProps {
  name: string;
  picture: ReactNode;
  /** The line under the name: the last message, or what is going on. */
  preview: ReactNode;
  timestamp: string;
  isSelected: boolean;
  label: string;
  onClick: () => void;
}

export function ChatListItem({ name, picture, preview, timestamp, isSelected, label, onClick }: ChatListItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-current={isSelected || undefined}
      className={cn("font-wa mx-2 flex w-[calc(100%-1rem)] items-center gap-[15px] rounded-xl px-[9px] py-[10px] text-left transition-colors duration-150", isSelected ? "bg-wa-active" : "hover:bg-wa-hover")}
    >
      {picture}
      <span className="flex min-w-0 flex-1 flex-col pb-[2px]">
        <span className="flex items-center justify-between gap-1">
          <span className="truncate text-[17px] leading-[21px] text-wa-text-primary">{name}</span>
          <span className="shrink-0 text-[12px] font-semibold leading-[14px] text-wa-text-secondary">{timestamp}</span>
        </span>
        <span className="mt-[3px] flex h-5 min-w-0 items-center gap-1 text-[13px] leading-[20px] text-wa-text-secondary">{preview}</span>
      </span>
    </button>
  );
}
