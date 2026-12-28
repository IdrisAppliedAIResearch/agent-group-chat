import { useContext, useLayoutEffect, useState } from "react";
import { cn } from "@/lib/utils";
import type { FileInfo } from "../lib/types";
import { FileCard, type OpenFiles } from "./FileCard";
import { Refold } from "./Fold";

/** A picture in a bubble is never higher than this, in pixels. */
const HIGHEST = 330;

/** How large the pictures are that were shown already. When one comes back, its place is there before it. */
const known = new Map<string, readonly [width: number, height: number]>();

/** The attached files that are shown as pictures. One that is gone keeps its card. */
export const isPicture = ({ type, url }: FileInfo): boolean => type === "image" && url !== "";

interface PictureProps {
  file: FileInfo;
  /** What it shows, for those who cannot see it. */
  label?: string;
  /** Its place among the pictures of the message, if it stands in the text. */
  number?: number;
  onOpen: () => void;
  className?: string;
}

/** A picture, as wide as the bubble if it is large enough and never enlarged. A tap opens it. */
export function Picture({ file, label = file.name, number, onOpen, className }: PictureProps) {
  const [size, setSize] = useState(known.get(file.url) ?? (file.width && file.height ? [file.width, file.height] as const : undefined));
  const [failed, setFailed] = useState(false);
  const refold = useContext(Refold);
  useLayoutEffect(refold, [refold, size, failed]);
  // In a text only its name is left then, and its card stands below.
  if (failed) return number === undefined ? <FileCard file={file} onOpen={onOpen} /> : <em>{label}</em>;
  const [width, height] = size ?? [0, 0];
  return (
    <button type="button" aria-label={label} onClick={onOpen} data-picture={number} className={cn("picture -mx-[9px] block min-h-11 w-[calc(100%+18px)] cursor-zoom-in overflow-hidden rounded-md", className)}>
      <img
        src={file.url}
        alt=""
        // With its place kept, it can wait until it comes into view.
        loading={size ? "lazy" : "eager"}
        onLoad={({ currentTarget: { naturalWidth, naturalHeight } }) => {
          if (!file.url.startsWith("data:")) known.set(file.url, [naturalWidth, naturalHeight]);
          if (naturalWidth !== width || naturalHeight !== height) setSize([naturalWidth, naturalHeight]);
        }}
        onError={() => setFailed(true)}
        // Its place has the right proportions before the picture is there.
        style={size && { width: Math.min(width, HIGHEST * width / height), aspectRatio: `${width} / ${height}` }}
        className={cn("mx-auto block max-h-[330px] max-w-full", size && "bg-black/20")}
      />
    </button>
  );
}

/** Pictures below a text: up to three one below the other, more of them as an album of four. */
export function Pictures({ files, onOpen }: { files: FileInfo[]; onOpen: OpenFiles }) {
  if (files.length < 4) return files.map((file) => <Picture key={file.url} file={file} onOpen={() => onOpen(file)} className="mt-1.5 first:mt-0 in-[.on-green]:first:-mt-[3px]" />);
  const more = files.length - 4;
  return (
    <div className="-mx-[9px] mt-1.5 grid w-[330px] max-w-[calc(100%+18px)] grid-cols-2 gap-[3px] overflow-hidden rounded-md first:mt-0">
      {files.slice(0, 4).map((file, index) => {
        const rest = index === 3 && more > 0;
        return (
          <button key={file.url} type="button" aria-label={rest ? `All ${files.length} pictures` : file.name} onClick={() => onOpen(rest ? files : file)} className="relative aspect-square cursor-zoom-in bg-black/20">
            <img src={file.url} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
            {rest && <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-[24px] text-white">+{more}</span>}
          </button>
        );
      })}
    </div>
  );
}
