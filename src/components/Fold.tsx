import { createContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";

/** The height of one line of a message. */
const LINE = 19;
/** From where on a message is long, and what it then shows of itself, so that it leaves room for the ones around it. */
interface Limit { long: number; shown: number }
/** Long is about one and a half phone screens. */
const FOR_THE_PERSON: Limit = { long: 50 * LINE, shown: 22 * LINE };
/** What the agents write to each other shows four lines, with a gap between two paragraphs. */
const BETWEEN_AGENTS: Limit = { long: 7 * LINE, shown: 4.5 * LINE };

const picturesIn = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>("[data-picture]")];

/** Where the running text can be cut, measured from the top of the box: where nothing reaches across. */
function cutsIn(box: HTMLElement, top: number, shown: number): number[] {
  const lines: Array<{ start: number; end: number }> = [];
  const add = (start: number, end: number) => { if (start < shown) lines.push({ start, end }); };
  const range = document.createRange();
  const texts = document.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    if (texts.currentNode.parentElement!.closest("table, pre, math, h1, h2, h3, h4, h5, h6")) continue;
    range.selectNodeContents(texts.currentNode);
    for (const letters of range.getClientRects()) {
      // The letters sit in the middle of their line.
      const middle = (letters.top + letters.bottom) / 2 - top;
      add(middle - LINE / 2, middle + LINE / 2);
    }
  }
  // A formula or a picture can be higher than its line.
  for (const element of box.querySelectorAll("math, [data-picture]")) {
    const rect = element.getBoundingClientRect();
    add(rect.top - top, rect.bottom - top);
  }
  return lines.map((line) => line.end).filter((cut) => !lines.some((line) => line.start < cut - 1.5 && line.end > cut + 1.5));
}

/**
 * Shorten a long message to its beginning. The cut goes after a paragraph, a list item or a table row, never after a
 * heading. Where such a piece is itself too long, it goes after one of its lines, and a code block keeps its frame.
 */
function shorten(box: HTMLElement, { long, shown }: Limit): boolean {
  const { top, height } = box.getBoundingClientRect();
  // Only words make a message long.
  if (height - picturesIn(box).reduce((sum, picture) => sum + picture.offsetHeight, 0) <= long) return false;

  const endOf = (element: Element): number => element.getBoundingClientRect().bottom - top;
  const startOf = (element: Element): number => element.getBoundingClientRect().top - top;
  const last = (ends: number[]): number => Math.max(0, ...ends.filter((end) => end <= shown));
  // A table row owns the line below it.
  const ends = [...box.querySelectorAll("p, li, pre, tbody tr")].map((piece) => endOf(piece) + (piece.tagName === "TR" ? 1 : 0));

  let end = last(ends);
  if (end < shown * 0.6) {
    const code = [...box.querySelectorAll("pre")].find((element) => startOf(element) < shown / 2 && endOf(element) > shown);
    if (code) {
      code.classList.add("shortened");
      const frame = parseFloat(getComputedStyle(code).paddingTop) + code.offsetHeight - code.clientHeight;
      code.style.maxHeight = `${frame + Math.max(1, Math.floor((shown - startOf(code) - frame) / LINE)) * LINE}px`;
      end = endOf(code);
    } else {
      end = Math.max(end, last(cutsIn(box, top, shown)));
    }
  }
  // A single table row can be taller than all the room there is. It stays whole.
  if (end === 0) end = Math.min(...ends);
  if (end > height - LINE) return false;
  Object.assign(box.style, { maxHeight: `${end}px`, overflowY: "clip" });
  return true;
}

function restore(box: HTMLElement): void {
  Object.assign(box.style, { maxHeight: "", overflowY: "" });
  for (const code of box.querySelectorAll<HTMLElement>("pre.shortened")) {
    code.classList.remove("shortened");
    code.style.maxHeight = "";
  }
}

/** For what changes its size inside a fold, such as a picture that arrives: fold again at once. */
export const Refold = createContext(() => {});

interface FoldProps {
  open: boolean;
  /** The agents wrote it to each other. */
  betweenAgents: boolean;
  onOpen: () => void;
  /** Hears which of the pictures in the words can be seen, by their numbers. */
  onSeen: (numbers: string) => void;
  children: ReactNode;
}

/** The words of a message. Of a long one only the beginning and "Read more", as in WhatsApp. */
export function Fold({ open, betweenAgents, onOpen, onSeen, children }: FoldProps) {
  const box = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  const current = useRef(() => {});
  const [refold] = useState(() => () => current.current());
  // Written to the page at once instead of through state: right after this the chat scrolls to its newest message.
  useLayoutEffect(() => {
    const [view, content] = [box.current!, words.current!];
    const size = () => `${content.offsetWidth} ${content.offsetHeight}`;
    let measured = "";
    const fold = () => {
      restore(view);
      const folded = !open && shorten(view, betweenAgents ? BETWEEN_AGENTS : FOR_THE_PERSON);
      view.toggleAttribute("data-folded", folded);
      more.current!.hidden = !folded;
      const cut = folded ? view.getBoundingClientRect().bottom : Infinity;
      onSeen(picturesIn(view).filter((picture) => picture.getBoundingClientRect().top < cut - 1).map((picture) => picture.dataset.picture).join(" "));
      measured = size();
    };
    fold();
    current.current = fold;
    // The lines break elsewhere when the chat gets another width.
    const observer = new ResizeObserver(() => { if (size() !== measured) fold(); });
    observer.observe(content);
    return () => observer.disconnect();
  }, [open, betweenAgents, onSeen]);
  return (
    <>
      <div
        ref={box}
        tabIndex={-1}
        // The keyboard can reach a link in the hidden part. It must not stay hidden then.
        onFocus={({ target }) => { if (target.getBoundingClientRect().top >= box.current!.getBoundingClientRect().bottom) onOpen(); }}
        className="outline-none"
      >
        <div ref={words}><Refold value={refold}>{children}</Refold></div>
      </div>
      <button
        ref={more}
        type="button"
        hidden
        onClick={() => { box.current!.focus({ preventScroll: true }); onOpen(); }}
        className="relative mt-1 font-medium text-wa-emerald-400 after:absolute after:-inset-x-3 after:-inset-y-[13px]"
      >
        Read more
      </button>
    </>
  );
}
