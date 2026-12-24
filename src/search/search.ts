import { cutIntoPassages, type Passage, type PassageSize } from "./passages.ts";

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
  const byWords = rank(scoreByWords(question, passages)).slice(0, count);
  const byMeaning = rank(meaningScores[size]).slice(0, count);
  const order = { words: byWords, meaning: byMeaning, both: merge(byWords, byMeaning) }[mode];
  return order.map((id) => passages[id]);
}

/** The ids of the passages with a score, best first. */
function rank(scores: number[]): number[] {
  return scores
    .map((score, id) => ({ score, id }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .map(({ id }) => id);
}

const commonWords = new Set(
  "a an and are as at be before by can do for from how if in is it its of on or our that the their them there they this to we what when where with you your".split(" "),
);

function toWords(text: string): string[] {
  const words = text.toLowerCase().match(/[a-zåäö0-9]+(?:-[a-z0-9]+)*/g) ?? [];
  return words.filter((word) => !commonWords.has(word));
}

/**
 * BM25, the classic formula for word search. A passage scores high when it has the
 * words of the question, above all the rare ones. Long passages get a small penalty.
 */
function scoreByWords(question: string, passages: Passage[]): number[] {
  const texts = passages.map(({ text }) => toWords(text));
  const averageLength = texts.reduce((sum, words) => sum + words.length, 0) / texts.length;

  return texts.map((words) => {
    let score = 0;
    for (const wanted of new Set(toWords(question))) {
      const times = words.filter((word) => word === wanted).length;
      if (!times) continue;
      const passagesWithWord = texts.filter((other) => other.includes(wanted)).length;
      const rarity = Math.log(1 + (texts.length - passagesWithWord + 0.5) / (passagesWithWord + 0.5));
      const length = 0.25 + 0.75 * (words.length / averageLength);
      score += (rarity * times * 2.2) / (times + 1.2 * length);
    }
    return score;
  });
}

/** Reciprocal rank fusion: a passage near the top of either list ends up near the top. */
function merge(...lists: number[][]): number[] {
  const scores = new Map<number, number>();
  for (const list of lists) {
    list.forEach((id, place) => scores.set(id, (scores.get(id) ?? 0) + 1 / (60 + place + 1)));
  }
  return [...scores].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
