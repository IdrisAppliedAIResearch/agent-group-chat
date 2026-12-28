/**
 * What a person cannot see, or what turns the order in which they read, made visible as ⟨U+202E⟩. Nobody should allow
 * something that was hidden from them. With the lock (ownerLock.ts) the guard has done this already, and exactly that is signed.
 */
const HIDDEN = /[\p{C}\p{Z}\p{Default_Ignorable_Code_Point}\u2800⟨]/gu;
// An emoji may be made of several parts that nobody sees one by one.
const INSIDE_EMOJI = /(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|[0-9#*]|\ufe0f)$/u;

export function visible(text: string): string {
  return text.replaceAll("\r\n", "\n").replace(HIDDEN, (character, at: number, all: string) => {
    if (" \n\t".includes(character) || ("\ufe0f\u200d".includes(character) && INSIDE_EMOJI.test(all.slice(Math.max(0, at - 2), at)))) return character;
    return `⟨U+${character.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}⟩`;
  });
}

/** Letters that are written from right to left take the signs between them along, so a path could seem to lead elsewhere. */
const PARTS = /(⟨[^⟩]*⟩)|([\u0590-\u08ff\ufb1d-\ufdff\ufe70-\ufefc\u{10800}-\u{10fff}\u{1e800}-\u{1efff}]+)/u;
export interface Part { text: string; kind: "plain" | "hidden" | "backwards" }
/** The parts of such a text. Each keeps its place, from left to right. */
export function partsOf(text: string): Part[] {
  const kinds = ["plain", "hidden", "backwards"] as const;
  return text.split(PARTS).flatMap((part, index) => (part ? [{ text: part, kind: kinds[index % 3]! }] : []));
}
