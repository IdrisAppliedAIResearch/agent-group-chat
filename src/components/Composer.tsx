import { useRef, useState, type ChangeEvent, type MouseEvent, type ReactNode, type RefObject } from "react";
import { AlertCircle, FileAudio, ImagePlus, Paperclip, Send, X, type LucideIcon } from "lucide-react";
import { MessageInput } from "@/components/ui/whatsapp/message-input";
import { errorMessage } from "../lib/api";
import { DEVICE_IDS, DEVICES } from "../lib/devices";
import { taggedDevice, withoutTag } from "../lib/format";
import { isRecording, plainRecording } from "../lib/recording";
import type { Device, MessagePayload } from "../lib/types";
import { documentInfo, factsOf, FileIcon } from "./FileCard";

interface ComposerProps {
  /** The person chooses which device answers. With Claude alone there is nobody to choose. */
  addressed: boolean;
  sending: boolean;
  onSend: (payload: MessagePayload) => Promise<void>;
  /** Why the last action failed. */
  problem: string;
  onDismissProblem: () => void;
}

/** The bridge takes no larger file, in megabytes. */
const MOST_MEGABYTES = 25;
/** A photo or a recording travels inside a message, where less fits. A larger one goes as a document. */
const MOST_MEDIA_BYTES = 14 * 1024 * 1024;
/** What an agent can look at. Any other picture goes as a document too. */
const PHOTO = /^image\/(?:png|jpe?g|webp|gif)$/;

interface Attachment {
  file: File;
  kind: "image" | "audio" | "file";
  /** What is sent of it: the file, or a recording in the form that can be written down. Missing while it is being prepared. */
  data?: Blob;
  /** The small picture of a photo. */
  preview?: string;
}

function readAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error("Could not read the selected file."));
    reader.readAsDataURL(file);
  });
}

/** The file decides how it goes: photos and recordings as such, everything else as a document. */
async function prepare(file: File): Promise<Attachment> {
  if (PHOTO.test(file.type) && file.size <= MOST_MEDIA_BYTES) return { file, kind: "image", data: file, preview: await readAsDataUrl(file) };
  if (await isRecording(file)) {
    const data = await plainRecording(file) ?? file;
    if (data.size <= MOST_MEDIA_BYTES) return { file, kind: "audio", data };
  }
  return { file, kind: "file", data: file };
}

/** Buttons around the field must not take the keyboard away from it. */
const keepFocus = (event: MouseEvent) => event.preventDefault();

export function Composer({ addressed, sending, onSend, problem, onDismissProblem }: ComposerProps) {
  const [text, setText] = useState("");
  const [chosen, setChosen] = useState<readonly Device[]>(DEVICE_IDS);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  /** Several files go one after the other. */
  const [busy, setBusy] = useState(false);
  const [ownProblem, setOwnProblem] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const imagePicker = useRef<HTMLInputElement>(null);
  const filePicker = useRef<HTMLInputElement>(null);

  /** Typing a tag still works and wins over the icons. */
  const tagged = addressed ? taggedDevice(text) : undefined;
  const wordsOf = (value: string) => (addressed ? withoutTag(value) : value).trim();
  const targets = tagged ? [tagged] : chosen;
  const ready = !sending && !busy && (attachments.length > 0 ? attachments.every(({ data }) => data) : wordsOf(text) !== "");
  const shownProblem = ownProblem || problem;

  /** Someone always answers: switching the last device off hands over to the other one. */
  const toggle = (device: Device) => {
    const others = targets.filter((id) => id !== device);
    setChosen(targets.includes(device) ? (others.length > 0 ? others : DEVICE_IDS.filter((id) => id !== device)) : DEVICE_IDS);
    setText(withoutTag);
  };

  const attach = (event: ChangeEvent<HTMLInputElement>) => {
    const files = [...(event.target.files ?? [])];
    event.target.value = "";
    if (files.length === 0) return;
    // Said now and not after the upload.
    const refused = files.filter(({ size }) => size === 0 || size > MOST_MEGABYTES * 1024 * 1024);
    setOwnProblem(refused.map(({ name, size }) => `“${name}” is ${size === 0 ? "empty" : `larger than ${MOST_MEGABYTES} MB`}.`).join(" "));
    field.current?.focus();
    for (const file of files.filter((one) => !refused.includes(one))) {
      const picked: Attachment = { file, kind: PHOTO.test(file.type) ? "image" : file.type.startsWith("audio/") ? "audio" : "file" };
      setAttachments((current) => [...current, picked]);
      // It may have been removed when it is ready.
      prepare(file).then(
        (prepared) => setAttachments((current) => current.map((one) => one === picked ? prepared : one)),
        (cause: unknown) => { setAttachments((current) => current.filter((one) => one !== picked)); setOwnProblem(errorMessage(cause)); },
      );
    }
  };

  const submit = async () => {
    if (!ready) return;
    const [typed, words, tag] = [text, wordsOf(text), addressed && targets.length === 1 ? `@${targets[0]} ` : ""];
    setText("");
    setOwnProblem("");
    onDismissProblem();
    field.current?.focus();
    setBusy(true);
    // One message each, in order. What was typed goes with the first.
    for (const [place, one] of (attachments.length > 0 ? attachments : [undefined]).entries()) {
      try {
        const data = one?.data && (await readAsDataUrl(one.data)).split(",")[1];
        setAttachments((current) => current.filter((other) => other !== one));
        await onSend({
          kind: one?.kind ?? "text",
          // A document has its name. A recording that was prepared needs none: the bridge writes down what it says.
          text: tag + ((place === 0 && words) || (one && one.kind !== "file" && one.data === one.file ? one.file.name : "")),
          mime: one?.data?.type || "text/plain",
          ...(one?.kind === "file" && { name: one.file.name }),
          data_base64: data ?? "",
        });
      } catch (cause) {
        // Nothing is lost: it comes back, and the others were not taken away yet.
        if (one) setAttachments((current) => [one, ...current.filter((other) => other !== one)]);
        if (place === 0) setText((current) => current || typed);
        setOwnProblem(errorMessage(cause));
        break;
      }
    }
    setBusy(false);
  };

  return (
    <footer className="@container safe-bottom shrink-0 border-t border-wa-border bg-wa-compose-bg">
      {shownProblem && (
        <p role="alert" className="mx-[10px] mt-[5px] flex items-center gap-2 rounded-xl bg-wa-red-300/10 pl-3 text-[13px] leading-[18px] text-wa-text-critical">
          <AlertCircle size={18} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0 flex-1 py-2 [overflow-wrap:anywhere]">{shownProblem}</span>
          <button type="button" onClick={() => { setOwnProblem(""); onDismissProblem(); }} aria-label="Dismiss" className="flex size-11 shrink-0 items-center justify-center"><X size={18} /></button>
        </p>
      )}

      {attachments.length > 0 && (
        <ul className="mx-[10px] mt-[5px] flex max-h-[38dvh] flex-col gap-[5px] overflow-y-auto">
          {attachments.map(({ file, kind, data, preview }, place) => {
            const info = documentInfo(file.name, file.size);
            return (
              <li key={place} className="flex items-center gap-3 rounded-2xl border border-wa-border bg-wa-panel-bg p-2">
                {kind === "image" ? <img src={preview} alt="" className="size-12 shrink-0 rounded-xl object-cover" />
                  : kind === "file" ? <span className="flex size-12 shrink-0 items-center justify-center"><FileIcon file={info} className="h-11" /></span>
                  : (
                    <span className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-wa-bg-wash text-wa-primary">
                      <FileAudio size={23} />
                      {!data && <span role="status" aria-label="Preparing the recording" className="absolute inset-[3px] animate-spin rounded-full border-2 border-transparent border-t-wa-primary transition-opacity delay-300 starting:opacity-0" />}
                    </span>
                  )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm">{file.name}</span>
                  {kind === "file" && <span className="block truncate text-[12px] leading-4 text-wa-text-secondary">{factsOf(info)}</span>}
                </span>
                <button type="button" disabled={busy} onClick={() => setAttachments((current) => current.filter((_, index) => index !== place))} aria-label={`Remove ${file.name}`} title="Remove" className="flex size-11 shrink-0 items-center justify-center rounded-full text-wa-icon-default hover:bg-wa-hover disabled:opacity-50"><X size={20} /></button>
              </li>
            );
          })}
        </ul>
      )}

      <MessageInput
        field={field}
        value={text}
        onValueChange={setText}
        onSubmit={() => void submit()}
        placeholder={attachments.length > 0 ? "Add a caption" : "Type a message"}
        leftActions={
          // On a phone they give way to the text, as in WhatsApp.
          <div className={text ? "flex shrink-0 pl-3 @xl:pl-0" : "flex shrink-0"}>
            <div className={text ? "hidden @xl:flex" : "flex"}>
              <Picker input={imagePicker} accept="image/*" label="Attach image" icon={ImagePlus} disabled={sending || busy} onPick={attach} />
              <Picker input={filePicker} multiple label="Attach files" icon={Paperclip} disabled={sending || busy} onPick={attach} />
            </div>
          </div>
        }
        trailingActions={!addressed ? <span className="w-3 shrink-0" /> :
          <div role="group" aria-label="Who should answer" className="flex shrink-0">
            {DEVICE_IDS.map((device) => {
              const { name, icon: DeviceIcon } = DEVICES[device];
              const on = targets.includes(device);
              return (
                <FieldButton key={device} label={on ? `${name} answers` : `${name} does not answer`} pressed={on} onClick={() => toggle(device)} className={on ? "text-wa-emerald-400" : "text-wa-icon-lighter/80"}>
                  <DeviceIcon size={20} aria-hidden="true" />
                </FieldButton>
              );
            })}
          </div>
        }
        rightAction={
          <button type="button" onMouseDown={keepFocus} onClick={() => void submit()} disabled={!ready} aria-label="Send message" title="Send message" className="mb-px flex size-11 shrink-0 items-center justify-center rounded-full bg-wa-primary text-white shadow-sm transition-colors hover:bg-wa-primary-hover disabled:cursor-not-allowed disabled:opacity-40"><Send size={19} /></button>
        }
      />
    </footer>
  );
}

function Picker({ input, accept, multiple, label, icon: PickerIcon, disabled, onPick }: { input: RefObject<HTMLInputElement | null>; accept?: string; multiple?: boolean; label: string; icon: LucideIcon; disabled: boolean; onPick: (event: ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <>
      <input ref={input} type="file" accept={accept} multiple={multiple} hidden onChange={onPick} />
      <FieldButton label={label} disabled={disabled} onClick={() => input.current?.click()} className="text-wa-icon-default hover:text-wa-primary"><PickerIcon size={20} aria-hidden="true" /></FieldButton>
    </>
  );
}

function FieldButton({ label, pressed, disabled, onClick, className, children }: { label: string; pressed?: boolean; disabled?: boolean; onClick: () => void; className: string; children: ReactNode }) {
  return (
    <button type="button" onMouseDown={keepFocus} onClick={onClick} disabled={disabled} aria-label={label} aria-pressed={pressed} title={label} className={`flex size-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${className}`}>{children}</button>
  );
}
