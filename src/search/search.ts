import { cutIntoPassages, type Passage, type PassageSize } from "./passages.ts";
import { rank, scoreByWords } from "./words.ts";

export type SearchMode = "words" | "meaning" | "both";

/** How close each passage is to the question in meaning, for each passage size. */
export type MeaningScores = Record<PassageSize, number[]>;

type Request = {
  question: string;
  mode: SearchMode;
  size: PassageSize;
  /** How many passages each search may bring. "Both" can therefore return twice as many. */
  count: number;
  meaningScores: MeaningScores;
};

export function search({ question, mode, size, count, meaningScores }: Request): Passage[] {
  const passages = cutIntoPassages(size);
  const byWords = rank(scoreByWords(question, passages.map(({ text }) => text))).slice(0, count);
  const byMeaning = rank(meaningScores[size]).slice(0, count);
  const order = { words: byWords, meaning: byMeaning, both: merge(byWords, byMeaning) }[mode];
  return order.map((id) => passages[id]);
}

/** Reciprocal rank fusion: a passage near the top of either list ends up near the top. */
function merge(...lists: number[][]): number[] {
  const scores = new Map<number, number>();
  for (const list of lists) {
    list.forEach((id, place) => scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + place + 1)));
  }
  return [...scores].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
