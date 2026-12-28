import { answers, type Answer } from "../content/answers.ts";
import { rank, scoreByWords, toWords } from "../search/words.ts";

const texts = answers.map(({ question, answer, alsoAsked }) => `${question} ${answer} ${alsoAsked}`);
const wordsOf = texts.map((text) => new Set(toWords(text)));

/**
 * The share of a question's words that an answer must have before the site shows it. A wrong
 * answer is worse than none, so this is the lowest bar without a wrong answer to the questions
 * we tuned with. The page /testing shows what other bars would do.
 */
export const BAR = 0.34;

/** The prepared answer that shares the most, and rarest, words with the question. */
export function findAnswer(question: string, bar = BAR): Answer | null {
  const [best] = rank(scoreByWords(question, texts));
  if (best === undefined) return null;
  const words = [...new Set(toWords(question))];
  const known = words.filter((word) => wordsOf[best].has(word)).length;
  return known / words.length >= bar ? answers[best] : null;
}
