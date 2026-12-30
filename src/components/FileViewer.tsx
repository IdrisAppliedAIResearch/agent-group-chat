import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, CalendarPlus, Code, Download, ExternalLink, Eye, RefreshCw, UserPlus, X, ZoomIn, ZoomOut, type LucideIcon } from "lucide-react";
import { errorMessage, isAbortError, isMissing, readFile } from "../lib/api";
import { formatSize } from "../lib/format";
import type { FileInfo } from "../lib/types";
import { factsOf, FileCard, FileIcon } from "./FileCard";
import { MarkdownMessage } from "./MarkdownMessage";
import { Modal } from "./Modal";

/** More text than this is no longer read on a screen. */
const READABLE_BYTES = 1024 * 1024;

/** Markdown that is worth formatting. A phone would freeze over a much longer one, so that is shown as text. */
const canFormat = ({ type, size = 0 }: FileInfo): boolean => type === "markdown" && size <= 100 * 1024;

/** What the phone does with a file it can take over. The person needs that, and not how the file is written. */
const TAKES: Record<NonNullable<FileInfo["opens"]>, { icon: LucideIcon; label: string }> = {
  calendar: { icon: CalendarPlus, label: "Add to calendar" },
  contact: { icon: UserPlus, label: "Add contact" },
};

const CELL = "flex size-11 shrink-0 items-center justify-center rounded-full text-wa-icon-default transition-colors hover:bg-wa-hover";
const BUTTON = "inline-flex h-11 items-center gap-2 rounded-xl bg-wa-primary px-4 font-medium text-white hover:bg-wa-primary-hover";

/** The whole screen on a phone, a window on anything larger. Its header sits where the chat's does. */
function Sheet({ title, facts, nested = false, actions, onClose, children }: {
  title: string;
  facts: string;
  /** Opened from another sheet, so closing it leads back there. */
  nested?: boolean;
  actions?: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <Modal label={title} onClose={onClose} className="items-center bg-black/60 sm:px-[max(1.5rem,env(safe-area-inset-left,0px))] sm:py-6">
      <section className="flex h-full w-full flex-col overflow-hidden bg-wa-bg-deeper shadow-2xl sm:h-[86dvh] sm:max-w-4xl sm:rounded-2xl sm:border sm:border-wa-border">
        <header className="safe-top flex shrink-0 items-center gap-1 border-b border-wa-border bg-wa-panel-header-bg px-[10px]">
          <button type="button" onClick={onClose} aria-label={nested ? "Back" : "Close"} title={nested ? "Back" : "Close"} className={CELL}>
            <ArrowLeft size={24} aria-hidden="true" className={nested ? "" : "sm:hidden"} />
            {!nested && <X size={24} aria-hidden="true" className="hidden sm:block" />}
          </button>
          <div className="min-w-0 flex-1">
            <h2 title={title} className="truncate text-[16px] leading-[21px]">{title}</h2>
            {facts && <p className="truncate text-[13px] leading-[20px] text-wa-text-secondary">{facts}</p>}
          </div>
          {actions}
        </header>
        <div className="flex min-h-0 flex-1 flex-col">{children}</div>
      </section>
    </Modal>
  );
}

/** All files of a message. */
export function FileList({ files, onOpen, onClose }: { files: FileInfo[]; onOpen: (file: FileInfo) => void; onClose: () => void }) {
  return (
    <Sheet title={`${files.length} files`} facts={formatSize(files.reduce((sum, file) => sum + (file.size ?? 0), 0))} onClose={onClose}>
      <div className="safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <ul className="flex flex-col gap-1 p-[10px]">
          {files.map((file, index) => <li key={index}><FileCard file={file} withFolder onOpen={() => onOpen(file)} /></li>)}
        </ul>
      </div>
    </Sheet>
  );
}

/** One file, opened. Its content is untrusted: text is only ever shown as text, never as a page. */
export function FileViewer({ file, nested, onClose }: { file: FileInfo; nested: boolean; onClose: () => void }) {
  /** The other way to look at it: the source of a Markdown file or a calendar entry, or a picture up close. */
  const [other, setOther] = useState(false);
  const { type, opens, size = 0 } = file;
  const takes = opens && TAKES[opens];
  const toggle: { icon: LucideIcon; label: string } | null =
    type === "image" ? (other ? { icon: ZoomOut, label: "Fit to the screen" } : { icon: ZoomIn, label: "Zoom in" })
    : takes || canFormat(file) ? (other ? { icon: Eye, label: takes ? "Hide source" : "Show formatted" } : { icon: Code, label: "Show source" })
    : null;
  const href = file.url.includes("/api/files/") ? `${file.url}?download=1` : file.url;
  const download = <a href={href} download className={BUTTON}><Download size={18} aria-hidden="true" />Download</a>;
  return (
    <Sheet
      title={file.name}
      facts={[factsOf(file), file.folder].filter(Boolean).join(" · ")}
      nested={nested}
      onClose={onClose}
      actions={
        <>
          {toggle && <button type="button" onClick={() => setOther((value) => !value)} aria-label={toggle.label} title={toggle.label} className={CELL}><toggle.icon size={20} aria-hidden="true" /></button>}
          <a href={href} download aria-label="Download" title="Download" className={CELL}><Download size={20} aria-hidden="true" /></a>
        </>
      }
    >
      {type === "image" ? <ImageView file={file} close={other} onToggle={() => setOther((value) => !value)} />
        : takes && !other ? <Note file={file}><OpenLink file={file} icon={takes.icon}>{takes.label}</OpenLink></Note>
        : type === "other" ? <Note file={file}>{download}</Note>
        : type !== "pdf" && size > READABLE_BYTES ? <Note file={file} text="Too large to show here.">{download}</Note>
        : <Content file={file} formatted={canFormat(file) && !other} />}
    </Sheet>
  );
}

/** What stands in for a file that cannot be shown, with what can be done about it. */
function Note({ file, text, children }: { file: FileInfo; text?: string; children?: ReactNode }) {
  return (
    <div className="m-auto flex max-w-80 flex-col items-center gap-4 p-6 text-center text-sm leading-5 text-wa-text-secondary">
      <FileIcon file={file} className="h-20" />
      {text && <p>{text}</p>}
      {children}
    </div>
  );
}

/** Hands the file over to the browser, which knows what the phone does with it. */
function OpenLink({ file, icon: LinkIcon, children }: { file: FileInfo; icon: LucideIcon; children: string }) {
  return <a href={file.url} target="_blank" rel="noopener noreferrer" className={BUTTON}><LinkIcon size={18} aria-hidden="true" />{children}</a>;
}

function Loading() {
  return <span role="status" aria-label="Loading" className="m-auto size-6 animate-spin rounded-full border-2 border-wa-primary/30 border-t-wa-primary" />;
}

function Retry({ onRetry }: { onRetry: () => void }) {
  return <button type="button" onClick={onRetry} className={BUTTON}><RefreshCw size={16} aria-hidden="true" />Retry</button>;
}

/** Browsers show a PDF inside a page on a computer. On a phone that is missing or stops after the first page. */
const showsPdf = (): boolean => navigator.pdfViewerEnabled && window.matchMedia("(pointer: fine)").matches;

function Content({ file, formatted }: { file: FileInfo; formatted: boolean }) {
  const [attempt, setAttempt] = useState(0);
  const [text, setText] = useState<string | null>(null);
  const [problem, setProblem] = useState<{ text: string; gone: boolean } | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    setText(null);
    setProblem(null);
    readFile(file, controller.signal).then(setText, (cause: unknown) => { if (!isAbortError(cause)) setProblem({ text: errorMessage(cause), gone: isMissing(cause) }); });
    return () => controller.abort();
  }, [file, attempt]);

  if (problem) return <Note file={file} text={problem.text}>{!problem.gone && <Retry onRetry={() => setAttempt((value) => value + 1)} />}</Note>;
  if (text === null) return <Loading />;
  if (file.type === "pdf") {
    return showsPdf()
      ? <iframe src={file.url} title={file.name} className="min-h-0 w-full flex-1" />
      : <Note file={file}><OpenLink file={file} icon={ExternalLink}>Open</OpenLink></Note>;
  }
  if (text.trim() === "") return <Note file={file} text="This file is empty." />;
  return (
    <div className="safe-bottom min-h-0 flex-1 overflow-y-auto overscroll-contain">
      {formatted
        ? <div className="document mx-auto max-w-3xl p-4 sm:p-6"><MarkdownMessage text={text} isFile /></div>
        : <PlainText text={text} />}
    </div>
  );
}

/** Text line by line. What does not fit continues under the line's own beginning, so the indentation of code stays readable. */
function PlainText({ text }: { text: string }) {
  return (
    <pre className="whitespace-pre-wrap p-4 font-mono text-[12.5px] leading-[19px] [overflow-wrap:anywhere] [tab-size:2] sm:p-6">
      {text.trimEnd().split(/\r?\n/).map((line, index) => {
        const indent = /^\s*/.exec(line)![0].replaceAll("\t", "  ").length;
        const hang = 2 * Math.min(8, Math.ceil(indent / 2)) + 2;
        return <span key={index} className="block min-h-[19px]" style={{ paddingLeft: `${hang}ch`, textIndent: `${-hang}ch` }}>{line}</span>;
      })}
    </pre>
  );
}

/** A picture, fitted to the screen or up close. A tap on it zooms in right there. */
function ImageView({ file, close, onToggle }: { file: FileInfo; close: boolean; onToggle: () => void }) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  /** At least twice the fitted size, so that small pictures come closer too. */
  const [width, setWidth] = useState(0);
  const area = useRef<HTMLDivElement>(null);
  /** The point of the picture that belongs in the middle, from 0 to 1. */
  const center = useRef([0.5, 0.5]);
  useLayoutEffect(() => {
    const [view, [x, y]] = [area.current, center.current as [number, number]];
    if (close) view?.scrollTo(x * view.scrollWidth - view.clientWidth / 2, y * view.scrollHeight - view.clientHeight / 2);
    center.current = [0.5, 0.5];
  }, [close]);

  if (state === "failed") return <Note file={file} text="This picture could not be loaded."><Retry onRetry={() => { setState("loading"); setAttempt((value) => value + 1); }} /></Note>;
  return (
    <div ref={area} className="relative flex min-h-0 flex-1 overflow-auto overscroll-contain">
      {state === "loading" && <span className="absolute inset-0 flex"><Loading /></span>}
      <img
        key={attempt}
        src={file.url}
        alt={file.name}
        onLoad={({ currentTarget }) => { setWidth(Math.max(currentTarget.naturalWidth, currentTarget.clientWidth * 2)); setState("ready"); }}
        onError={() => setState("failed")}
        onClick={({ nativeEvent, currentTarget }) => { center.current = [nativeEvent.offsetX / currentTarget.clientWidth, nativeEvent.offsetY / currentTarget.clientHeight]; onToggle(); }}
        style={close ? { width } : undefined}
        className={`m-auto block ${state === "loading" ? "opacity-0" : ""} ${close ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in"}`}
      />
    </div>
  );
}
