import { useLayoutEffect, useRef, type ReactNode } from "react";

/** How many modals the current entry of the browser history stands for. */
const depth = (): number => Number(window.history.state?.modal) || 0;

/** Anything that covers the app. The browser keeps the focus inside; Escape, a press beside the content, or going back closes it. */
export function Modal({ label, onClose, className, children }: { label: string; onClose: () => void; className: string; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useLayoutEffect(() => {
    const element = dialog.current!;
    element.showModal();
    element.querySelector("input")?.focus();
    // An entry of its own in the history, so that a phone's back gesture closes this instead of leaving the chat.
    const level = depth() + 1;
    window.history.pushState({ ...window.history.state, modal: level }, "");
    const onBack = () => { if (depth() < level) close.current(); };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      element.close();
      if (depth() >= level) window.history.back();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-label={label}
      onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClose={onClose}
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
      className={`m-0 flex h-dvh max-h-none w-screen max-w-none justify-center text-wa-text-primary backdrop:bg-transparent ${className}`}
    >
      {children}
    </dialog>
  );
}
