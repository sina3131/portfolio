import { answers, type Answer } from "../content/answers.ts";
import { rank, scoreByWords } from "../search/words.ts";

const texts = answers.map(({ question, answer, alsoAsked }) => `${question} ${answer} ${alsoAsked}`);

/** The prepared answer that shares the most, and rarest, words with the question. */
export function findAnswer(question: string): Answer | null {
  const [best] = rank(scoreByWords(question, texts));
  return answers[best] ?? null;
}
