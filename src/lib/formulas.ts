/** A formula in a text, written in LaTeX. */
export interface Formula {
  /** As it was written, with the signs around it. */
  source: string;
  tex: string;
  /** It has a line of its own. */
  display: boolean;
}

/**
 * In the order in which they win: whatever starts first in the text, and of two that start together the upper one.
 * No search goes further than a formula or a piece of code can be long, so that no text can hold up the page.
 */
const PARTS = new RegExp([
  // Code, where nothing is a formula: a block between two fences, or a piece of a line.
  /^[ \t>]*(?:(?:[-*+]|\d+[.)])[ \t]+)?(?<fence>`{3,}|~{3,})[^]*?(?:\n[ \t>]*\k<fence>[`~]*[ \t]*$|$(?![^]))/,
  /(?<ticks>`+)(?!`)(?:(?!\n[ \t]*\n)[^]){0,5000}?[^`]\k<ticks>(?!`)/,
  // A dollar sign that is meant as one, and a backslash that is.
  /\\[\\$]/,
  // $$…$$ and \[…\], over several lines but not over an empty one. A full stop behind them belongs to them.
  /\$\$(?<block>(?:\\[^]|[^\\$\n]|\n(?!\s*(?:>|\n))){1,2000}?)\$\$(?!\$)(?<blockStop>[.,;:](?=[ \t]*$))?/,
  /\\\[(?<square>(?:\\[^\]]|[^\\\n]|\n(?!\s*(?:>|\n))){1,2000}?)\\\](?<squareStop>[.,;:](?=[ \t]*$))?/,
  /\\\((?<round>(?:\\[^)\n]|[^\\\n]){1,2000}?)\\\)/,
  // $…$ in one line. "$5 and $7", "$20/month", "US$" and "$HOME/bin:$PATH" are not formulas.
  /\$(?!\d[\d.,]*[kKmMbB]?(?:\s+|\s*\/\s*)[a-zA-Z]{2})(?=[^\s$),;:!?\]}"'*])(?<line>(?:\\.|[^\\$\n])*?(?:\\.|[^\\$\s]))\$(?![\d${])(?!(?!(?:th|st|nd|rd|s)\b)[a-zA-Z])/,
].map((part) => part.source).join("|"), "gm");

/** Longer ones are no formulas anyone would read. */
const MOST = 2000;

/** Words in brackets or between two prices, such as "\(see above\)". When in doubt it is text. */
const isProse = (tex: string): boolean => !/[\\^_=+<>]/.test(tex) && /[\s/]/.test(tex) && /[a-z]{3}/i.test(tex);

/** Escaped square brackets are more often just brackets, as in "\[1\]" or "\[INFO\]". */
const isInBrackets = (tex: string): boolean => /\\[a-z]|\^/i.test(tex) || (/[=+<>]/.test(tex) && /\s/.test(tex));

/** Stands for a formula while the text around it is read as Markdown, so that nothing inside is taken for a sign of Markdown. */
const HOLDER = /\uE000(\d+)\uE001/g;

/** Take the formulas out of a text. */
export function takeFormulas(text: string): { text: string; formulas: Formula[] } {
  const formulas: Formula[] = [];
  const without = text.replace(PARTS, (source: string, ...found) => {
    const [at, , groups] = found.slice(-3) as [number, string, Record<string, string | undefined>];
    const { block, blockStop, square, squareStop, round, line } = groups;
    const tex = block ?? square ?? round ?? line;
    if (tex === undefined || tex.length > MOST || !/[a-z\d]/i.test(tex) || isProse(tex) || (square && !isInBrackets(square))) return source;
    const [before, after] = [text.slice(text.lastIndexOf("\n", at - 1) + 1, at), /^.*/.exec(text.slice(at + source.length))![0]];
    const alone = /^[\s>]*(?:(?:[-*+]|\d+[.)])\s+)?$/.test(before) && after.trim() === "";
    formulas.push({ source, tex: tex.trim() + (blockStop ?? squareStop ?? ""), display: alone && (block ?? square) !== undefined });
    return `\uE000${formulas.length - 1}\uE001`;
  });
  return { text: without, formulas };
}

/** The text again, where a formula turned out to stand in code or in an address. */
export const withSources = (text: string, formulas: Formula[]): string => text.replace(HOLDER, (holder, index) => formulas[Number(index)]?.source ?? holder);

/** Text and formulas in turn: every second piece is the number of a formula. */
export const splitAtFormulas = (text: string): string[] => text.split(HOLDER);
