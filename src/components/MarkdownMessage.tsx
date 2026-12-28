import { memo, useContext, useLayoutEffect } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { splitAtFormulas, takeFormulas, withSources, type Formula as Source } from "../lib/formulas";
import type { FileInfo } from "../lib/types";
import type { OpenFiles } from "./FileCard";
import { Refold } from "./Fold";
import { Formula, useTemml } from "./Formula";
import { Picture } from "./Picture";

interface MarkdownNode {
  type: string;
  value?: string;
  url?: string;
  alt?: string;
  title?: string;
  data?: object;
  position?: { start: { offset?: number }; end: { offset?: number } };
  children?: MarkdownNode[];
}

/** The length of the longest word. */
const longestWord = (node: MarkdownNode): number => node.children
  ? Math.max(0, ...node.children.map(longestWord))
  : Math.max(...(node.value ?? "").split(/\s/).map((word) => word.length));

const markdownComponents: Components = {
  // Only an address on the web leads anywhere from here; a path in someone's folder does not.
  a: ({ href, children }) => /^(?:https?|mailto):/i.test(href ?? "")
    ? <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
    : <span>{children}</span>,
  table: ({ node: _node, ...props }) => (
    <div className="markdown-table-scroll">
      <table {...props} />
    </div>
  ),
  // In a narrow table only long names and paths may break, and not into shreds. A table that needs more room scrolls.
  td: ({ node, style, ...props }) => <td {...props} style={{ ...style, minWidth: `${Math.min(12, longestWord(node!) + 1)}ch` }} />,
};

/** The number of the attached picture that `![…](address)` names, by the end of its path, or -1. */
function numberOf(image: string, pictures: FileInfo[]): number {
  const [, quoted, plain = ""] = /^\s*(?:<([^>]*)>|(\S*?)(?=\s|\)$))/.exec(image.slice(image.lastIndexOf("](") + 2)) ?? [];
  let address = quoted ?? plain;
  try { address = decodeURIComponent(address); } catch { /* A percent sign can be part of a name. */ }
  const path = `/${address.replaceAll("\\", "/").toLowerCase()}`;
  const withFolder = pictures.findIndex(({ folder, name }) => path.endsWith(`/${folder ? `${folder}/` : ""}${name}`.toLowerCase()));
  return withFolder >= 0 ? withFolder : pictures.findIndex(({ name }) => path.endsWith(`/${name.toLowerCase()}`));
}

interface Additions {
  /** The text that was read as Markdown, without the formulas. */
  text: string;
  formulas: Source[];
  pictures: FileInfo[];
  /** In a chat a line break is a line break. Markdown by itself would join the lines of a paragraph. */
  keepBreaks: boolean;
}

/** Puts into the tree what Markdown does not know: formulas, attached pictures and typed line breaks. */
function complete(node: MarkdownNode, additions: Additions): void {
  const { text, formulas, pictures, keepBreaks } = additions;
  node.children = node.children?.flatMap((child) => {
    if (child.type !== "text") {
      complete(child, additions);
      if (child.type === "image") child.url = `#${numberOf(withSources(text.slice(child.position?.start.offset, child.position?.end.offset), formulas), pictures)}`;
      for (const key of ["value", "url", "alt", "title"] as const) if (child[key]) child[key] = withSources(child[key], formulas);
      return [child];
    }
    // What stands right beside a formula stays on its line: a bracket, a comma, the "th" of "nth".
    const pieces = splitAtFormulas(child.value!).map((piece) => ({ piece, before: "", after: "" }));
    for (let place = 1; place < pieces.length; place += 2) {
      const [left, formula, right] = [pieces[place - 1]!, pieces[place]!, pieces[place + 1]!];
      // One with a line of its own needs no line break before and after it instead.
      const [start, end] = formulas[Number(formula.piece)]?.display ? [/\n[ \t]*$/, /^[ \t]*\n/] : [/\S{0,9}$/, /^\S{0,9}/];
      left.piece = left.piece.replace(start, (found) => { formula.before = found.trim(); return ""; });
      right.piece = right.piece.replace(end, (found) => { formula.after = found.trim(); return ""; });
    }
    return pieces.flatMap(({ piece, before, after }, place) => {
      if (place % 2 === 1) return [{ type: "emphasis", data: { hName: "span", hProperties: { className: "whitespace-nowrap" } }, children: [{ type: "text", value: before }, { type: "emphasis", data: { hName: "var" }, children: [{ type: "text", value: piece }] }, { type: "text", value: after }] }];
      return (keepBreaks ? piece.split("\n") : [piece]).flatMap((value, line) => line === 0 ? [{ type: "text", value }] : [{ type: "break" }, { type: "text", value }]);
    });
  });
}

const NONE: FileInfo[] = [];

interface MarkdownMessageProps {
  text: string;
  /** A Markdown file. There a line break often only keeps the source narrow. */
  isFile?: boolean;
  /** Attached pictures. One that the text names stands in its place there. */
  pictures?: FileInfo[];
  onOpen?: OpenFiles;
}

const addresses = ({ pictures = NONE }: MarkdownMessageProps): string => pictures.map(({ url }) => url).join(" ");

/** Untrusted text as Markdown, without raw HTML. Every update brings all messages again, so only a changed one is parsed. */
export const MarkdownMessage = memo(function MarkdownMessage({ text: written, isFile = false, pictures = NONE, onOpen }: MarkdownMessageProps) {
  const { text, formulas } = takeFormulas(written);
  const temml = useTemml(formulas.length > 0);
  const refold = useContext(Refold);
  useLayoutEffect(refold, [refold, temml]);
  return (
    <div className="markdown-body">
      <ReactMarkdown
        remarkPlugins={[remarkGfm, () => (tree: unknown) => complete(tree as MarkdownNode, { text, formulas, pictures, keepBreaks: !isFile })]}
        components={{
          ...markdownComponents,
          var: ({ children }) => {
            const formula = formulas[Number(children)];
            return formula ? <Formula formula={formula} temml={temml} /> : <>{children}</>;
          },
          // The page may not load pictures from elsewhere, so any other one is named instead of shown broken.
          img: ({ src, alt }) => {
            const number = Number(String(src).slice(1));
            const picture = pictures[number];
            return picture ? <Picture file={picture} label={alt || picture.name} number={number} onOpen={() => onOpen?.(picture)} className="my-1.5" /> : <em>{alt || "Picture"}</em>;
          },
        }}
        skipHtml
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}, (before, now) => before.text === now.text && before.onOpen === now.onOpen && addresses(before) === addresses(now));
