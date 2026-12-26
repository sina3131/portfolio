import type { Passage } from "../search/passages.ts";

/** What an answer in step 4 needs, and whether the passages contain it. */
export function checkPassages(passages: Passage[]) {
  const text = passages.map((passage) => passage.text).join(" ");
  const useful = passages.filter(({ title }) => title === "Air manual" || title === "Cabin list");
  return {
    hasRule: text.includes("safe for three hours"),
    hasException: text.includes("in half"),
    unrelated: passages.length - useful.length,
    words: text.split(/\s+/).filter(Boolean).length,
  };
}
