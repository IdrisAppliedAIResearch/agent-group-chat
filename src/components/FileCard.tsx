import type { ReactNode } from "react";
import { formatSize } from "../lib/format";
import type { FileInfo } from "../lib/types";

/** Opens one file, or the list of all of them. */
export type OpenFiles = (opened: FileInfo | FileInfo[]) => void;

/** What a file is, in a few letters: its ending, or else its type. */
const label = (file: FileInfo): string => (/\.(\w{1,5})$/.exec(file.name)?.[1] ?? (file.type === "other" ? "file" : file.type)).toUpperCase();

/** Type and size, such as "PY · 4 KB". */
export const factsOf = (file: FileInfo): string => (file.size === undefined ? "" : `${label(file)} · ${formatSize(file.size)}`);

const CODE = /\.(?:py|ipynb|[cm]?[jt]sx?|vue|svelte|html?|s?css|xml|svg|json|ya?ml|toml|ini|cfg|sql|java|kt|swift|cs|c|cc|cpp|h|hpp|go|rs|rb|php|lua|r|pl|sh|bash|ps1|psm1|bat|cmd)$/i;

/** What the bridge will say about a document, guessed by its name until the bridge has looked inside. */
export function documentInfo(name: string, size: number, url = ""): FileInfo {
  const type = /\.pdf$/i.test(name) ? "pdf" : /\.(?:md|markdown)$/i.test(name) ? "markdown" : /\.(?:png|jpe?g|webp|gif)$/i.test(name) ? "image"
    : CODE.test(name) || /\.(?:txt|csv|tsv|log)$/i.test(name) ? "text" : "other";
  return { name, size, type, url };
}

/** Pages in the light of the profile pictures: red for PDF, green for code, blue for Markdown, pink for pictures. */
const PAGES: Record<FileInfo["type"] | "code", { light: string; drawing: ReactNode }> = {
  code: { light: "from-[#69dbb4] to-[#06ae84]", drawing: <path d="M12 20.5L7.5 25l4.5 4.5M20 20.5l4.5 4.5-4.5 4.5" /> },
  text: { light: "from-[#a8b4bf] to-[#768797]", drawing: <path d="M8.5 19.5h15M8.5 25h15M8.5 30.5h9" /> },
  markdown: { light: "from-[#51d2f3] to-[#00a2c1]", drawing: <path d="M7 30.5v-9.5l4.2 4.8 4.2-4.8v9.5M22.5 21v9M19 27l3.5 3.5 3.5-3.5" /> },
  image: { light: "from-[#ffa6d0] to-[#e85ca7]", drawing: <><path d="M7 32l6.5-8.5 4.5 5.5 2.5-3L25 32z" fill="#fff" strokeWidth="1.5" /><circle cx="21.5" cy="19" r="1.3" fill="#fff" /></> },
  pdf: { light: "from-[#f6898e] to-[#dd3b52]", drawing: <text x="16" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill="#fff" stroke="none">PDF</text> },
  other: { light: "from-[#a8b4bf] to-[#768797]", drawing: <path d="M9.5 25h.01M16 25h.01M22.5 25h.01" strokeWidth="3.6" /> },
};

export function FileIcon({ file, className }: { file: FileInfo; className: string }) {
  const { light, drawing } = PAGES[file.type === "text" && CODE.test(file.name) ? "code" : file.type];
  return (
    <svg viewBox="0 0 32 40" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={`shrink-0 rounded-[14%/11%] bg-linear-to-b [clip-path:polygon(0_0,66%_0,100%_27%,100%_100%,0_100%)] ${light} ${className}`}>
      <path d="M21 0v8a3 3 0 0 0 3 3h8z" fill="#fff" fillOpacity="0.45" stroke="none" />
      {drawing}
    </svg>
  );
}

const CARD = "flex min-h-14 w-full items-center gap-2.5 rounded-md bg-black/20 p-2 pr-3 text-left transition-colors enabled:hover:bg-black/30";

function Lines({ first, second }: { first: string; second: string }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[14.2px] leading-[19px]">{first}</span>
      <span className="block truncate text-[12px] leading-4 text-wa-bubble-meta">{second}</span>
    </span>
  );
}

/** One file, the way a messaging app shows a document. A file that is gone cannot be opened. */
export function FileCard({ file, withFolder = false, onOpen }: { file: FileInfo; withFolder?: boolean; onOpen: () => void }) {
  const gone = file.url === "";
  const facts = [gone ? `${label(file)} · no longer there` : factsOf(file), withFolder && file.folder].filter(Boolean).join(" · ");
  return (
    <button type="button" disabled={gone} onClick={onOpen} title={file.folder ? `${file.folder}/${file.name}` : file.name} aria-label={`${file.name}, ${facts}`} className={`${CARD} ${gone ? "text-wa-text-secondary" : "text-wa-text-primary"}`}>
      <span className="flex size-10 shrink-0 items-center justify-center">
        {file.type === "image" && !gone
          ? <img src={file.url} alt="" loading="lazy" className="size-10 rounded-md object-cover" />
          : <FileIcon file={file} className={`h-9 ${gone ? "opacity-40" : ""}`} />}
      </span>
      <Lines first={file.name} second={facts} />
    </button>
  );
}

/** The files of a message that are not shown as pictures. Up to three stand in the bubble; of more, two and a row that opens the list of all. */
export function FileCards({ files, all, onOpen }: { files: FileInfo[]; all: FileInfo[]; onOpen: OpenFiles }) {
  const shown = files.length > 3 ? files.slice(0, 2) : files;
  const [label, total] = [`All ${all.length} files`, formatSize(all.reduce((sum, file) => sum + (file.size ?? 0), 0))];
  return (
    <div className="mb-1 mt-1.5 flex flex-col gap-1">
      {shown.map((file, index) => <FileCard key={index} file={file} onOpen={() => onOpen(file)} />)}
      {files.length > shown.length && (
        <button type="button" onClick={() => onOpen(all)} aria-label={`${label}, ${total}`} className={`${CARD} text-wa-text-primary`}>
          <span className="flex size-10 shrink-0 items-center justify-center text-[15px] font-medium">+{files.length - shown.length}</span>
          <Lines first={label} second={total} />
        </button>
      )}
    </div>
  );
}
