import type { Passage } from "../search/passages.ts";

/** What an answer to the customer in scene 4 needs, and whether the passages contain it. */
export function checkPassages(passages: Passage[]) {
  const text = passages.map((passage) => passage.text).join(" ");
  const useful = passages.filter(({ title }) => title === "Price list" || title === "Contract N-204");
  return {
    hasRule: text.includes("first three days"),
    hasException: text.includes("Saturdays and Sundays"),
    unrelated: passages.length - useful.length,
    words: text.split(/\s+/).filter(Boolean).length,
  };
}
