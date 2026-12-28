import { useState, type FormEvent } from "react";
import { X } from "lucide-react";
import { errorMessage } from "../lib/api";
import { Modal } from "./Modal";

interface NewConversationDialogProps {
  onClose: () => void;
  onCreate: (title: string) => Promise<void>;
}

export function NewConversationDialog({ onClose, onCreate }: NewConversationDialogProps) {
  const [title, setTitle] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const close = () => { if (!busy) onClose(); };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      await onCreate(title.trim());
      onClose();
    } catch (cause) {
      setError(errorMessage(cause));
      setBusy(false);
    }
  };

  return (
    // On a phone it sits near the top, where the keyboard never covers it.
    <Modal label="New chat" onClose={close} className="items-start bg-black/45 px-4 pt-[15dvh] sm:items-center sm:py-4">
      <form onSubmit={(event) => void submit(event)} className="w-full max-w-md rounded-3xl bg-wa-panel-bg p-6 shadow-2xl">
        <div className="-mr-3 -mt-3 flex items-center justify-between">
          <h2 className="text-xl font-semibold">New chat</h2>
          <button type="button" onClick={close} disabled={busy} aria-label="Close" className="flex size-11 items-center justify-center rounded-full text-wa-icon-default hover:bg-wa-hover"><X size={20} /></button>
        </div>
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Title"
          aria-label="Title"
          required
          maxLength={120}
          className="mt-3 w-full rounded-xl border border-wa-input-border bg-wa-input-bg px-3 py-3 outline-none placeholder:text-wa-text-secondary focus:border-wa-primary"
        />
        {error && <p role="alert" className="mt-3 rounded-xl bg-wa-red-300/10 p-3 text-sm text-wa-text-critical">{error}</p>}
        <button type="submit" disabled={busy || !title.trim()} className="mt-4 h-11 w-full rounded-xl bg-wa-primary font-medium text-white hover:bg-wa-primary-hover disabled:opacity-50">{busy ? "Creating…" : "Create"}</button>
      </form>
    </Modal>
  );
}
