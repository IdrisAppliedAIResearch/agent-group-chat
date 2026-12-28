import { useLayoutEffect, type KeyboardEvent, type ReactNode, type RefObject } from "react";

/** Five lines, then the text scrolls. */
const MAX_HEIGHT = 140;

interface MessageInputProps {
  field: RefObject<HTMLTextAreaElement | null>;
  value: string;
  onValueChange: (value: string) => void;
  onSubmit: () => void;
  placeholder: string;
  /** Inside the rounded field, left of the text. */
  leftActions: ReactNode;
  /** Inside the rounded field, right of the text. */
  trailingActions: ReactNode;
  /** Outside the rounded field. */
  rightAction: ReactNode;
}

export function MessageInput({ field, value, onValueChange, onSubmit, placeholder, leftActions, trailingActions, rightAction }: MessageInputProps) {
  // Text set from outside, such as a message that comes back, must resize like typing does.
  useLayoutEffect(() => {
    const element = field.current;
    if (!element) return;
    element.style.height = "0";
    element.style.height = `${Math.min(element.scrollHeight, MAX_HEIGHT)}px`;
  }, [value]);

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Enter" || event.shiftKey) return;
    // Enter that commits an IME composition (Korean, Japanese, …) is not a send.
    if (event.nativeEvent.isComposing) return;
    // On touch keyboards Enter adds a line, as in WhatsApp mobile; the send button sends.
    if (window.matchMedia("(pointer: coarse)").matches) return;
    event.preventDefault();
    onSubmit();
  };

  // Nothing here is smaller than 16 px: iOS zooms into any field with smaller text.
  return (
    <div className="font-wa flex items-end gap-2 px-[10px] py-[5px]">
      <div className="flex min-w-0 flex-1 items-end rounded-[23px] bg-wa-input-bg py-px">
        {leftActions}
        <textarea
          ref={field}
          rows={1}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onKeyDown={onKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          className="min-w-0 flex-1 resize-none bg-transparent py-[10px] leading-6 text-wa-text-primary outline-none @sm:px-1 placeholder:truncate placeholder:text-wa-text-secondary"
        />
        {trailingActions}
      </div>
      {rightAction}
    </div>
  );
}
