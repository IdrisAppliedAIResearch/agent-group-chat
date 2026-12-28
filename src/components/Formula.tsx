import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { Formula as Source } from "../lib/formulas";

type Temml = typeof import("../lib/temml").default;

/** The library that draws formulas, once it is there, or nothing if it could not be loaded. */
let library: Temml | null | undefined;

/** Loads the library with the first text that needs it. Undefined while it is on its way. */
export function useTemml(needed: boolean): Temml | null | undefined {
  const [temml, setTemml] = useState(library);
  useEffect(() => {
    if (!needed || library) return;
    let active = true;
    void import("../lib/temml").then((module) => { library = module.default; }, () => { library = null; }).then(() => { if (active) setTemml(library); });
    return () => { active = false; };
  }, [needed]);
  return temml;
}

/** Commands that define others or make a link. Whatever loads something or sets HTML is refused by Temml itself. */
const REFUSED = /\\(?:[egx]?def|(?:future)?let|global|long|(?:re)?newcommand|providecommand|definecolor|(?:eq)?ref)(?![a-zA-Z])/;

/** A formula, drawn by the browser itself. What cannot be read as one is shown as it was written. */
export function Formula({ formula: { source, tex, display }, temml }: { formula: Source; temml: Temml | null | undefined }) {
  const place = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const element = place.current!;
    let drawn = false;
    try {
      if (temml && !REFUSED.test(tex)) {
        // It adds element by element, never HTML.
        temml.render(tex, element, { displayMode: display, throwOnError: true, trust: false, maxSize: [20, 200], maxExpand: 200 });
        drawn = true;
      }
    } catch {
      // Not a formula after all.
    }
    if (!drawn) element.textContent = source;
    element.toggleAttribute("data-drawn", drawn);
    // One that nearly fits is drawn a little smaller, so that its end, often the result, is in view. A wider one scrolls.
    element.style.fontSize = "";
    const room = element.clientWidth / element.scrollWidth;
    if (drawn && room < 1 && room > 0.84) element.style.fontSize = `${Math.floor(room * 100)}%`;
  }, [source, tex, display, temml]);
  return <span ref={place} data-display={display || undefined} className={temml === undefined ? "formula invisible" : "formula"} />;
}
