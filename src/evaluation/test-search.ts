import { findAnswer } from "../demos/find-answer.ts";
import newQuestions from "./new-questions.json" with { type: "json" };
import tuningQuestions from "./tuning-questions.json" with { type: "json" };

/** A question from a visitor, and the question of the answer that fits. Null when no answer does. */
type Example = (string | null)[];

export const questionSets = {
  /** Used while building: we looked at the mistakes and changed the search. */
  tuning: tuningQuestions as Example[],
  /** Written before the change, and nothing was changed to fit them. */
  new: newQuestions as Example[],
};
export type SetName = keyof typeof questionSets;

export type Mistake = { question: string; expected: string | null; picked: string | null };
export type Score = { total: number; right: number; wrong: number; silent: number; mistakes: Mistake[] };

/** Asks the search every question in a set, and compares with the answer we know is right. */
export function testSearch(name: SetName, bar?: number): Score {
  const set = questionSets[name];
  const mistakes = set.flatMap(([question, expected]) => {
    const picked = findAnswer(question!, bar)?.question ?? null;
    return picked === expected ? [] : [{ question: question!, expected, picked }];
  });
  const wrong = mistakes.filter(({ picked }) => picked).length;
  return {
    total: set.length,
    right: set.length - mistakes.length,
    wrong,
    silent: mistakes.length - wrong,
    mistakes,
  };
}
