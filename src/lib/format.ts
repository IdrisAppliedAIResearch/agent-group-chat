import type { Device } from "./types";

function asDate(value: string): Date | null {
  if (!value) return null;
  const numeric = /^\d+$/.test(value) ? Number(value) : Number.NaN;
  const date = Number.isFinite(numeric)
    ? new Date(numeric > 9_999_999_999 ? numeric : numeric * 1000)
    : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatMessageTime(value: string): string {
  const date = asDate(value);
  if (!date) return value;
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatConversationTime(value: string): string {
  const date = asDate(value);
  if (!date) return value;
  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();
  return sameDay
    ? date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : date.toLocaleDateString([], { month: "short", day: "numeric" });
}

/** Compact elapsed time, such as "45s", "3m 20s" or "2h 5m". */
export function formatElapsed(from: string, until: number): string {
  const start = asDate(from);
  if (!start) return "";
  const seconds = Math.max(0, Math.round((until - start.getTime()) / 1000));
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ${seconds % 60}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

/** A length of time as a clock shows it, such as "0:45", "12:05" or "2:05:00". */
export function formatSeconds(length: number): string {
  const seconds = Math.max(0, Math.round(length));
  const [hours, minutes, rest] = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];
  const pad = (value: number) => String(value).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${minutes}:${pad(rest)}`;
}

export function formatClock(from: string, until: number): string {
  const start = asDate(from);
  return start ? formatSeconds((until - start.getTime()) / 1000) : "";
}

/** One line of a message for the chat list, without its device tag and Markdown marks. A picture is named. */
export function formatPreview(text: string): string {
  return withoutTag(text).replace(/!\[([^\]]*)\]\((?:<[^>]*>|[^)\s]*)[^)]*\)/g, "$1").replace(/\*\*|`+|\\(?=\$)|^\s*(?:#+|[-*>])\s+/gm, "").replace(/\s+/g, " ").trim();
}

/** The bridge reads a tag at the start of a message as its address and removes it. */
const TAG = /^\s*@(laptop|desktop)\b[ \t]*[:,]?[ \t]*/i;
export const taggedDevice = (text: string): Device | undefined => TAG.exec(text)?.[1]?.toLowerCase() as Device | undefined;
export const withoutTag = (text: string): string => text.replace(TAG, "");

/** A file size such as "812 B", "4 KB" or "1.2 MB". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return bytes < 1024 * 1024 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** Shorten a local model id to the part a person recognizes. */
export function formatModel(id: string): string {
  const known: Array<[RegExp, string]> = [
    [/muse/i, "Muse Glimmer"], [/mistral.*nano/i, "Mistral Nano"], [/qwen4/i, "Qwen4"], [/deepseek/i, "DeepSeek"],
  ];
  return known.find(([pattern]) => pattern.test(id))?.[1] ?? id;
}
