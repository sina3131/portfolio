import { describe, expect, test } from "vitest";
import { answers } from "@/content/answers";
import { testing } from "@/content/testing";
import { questionSets, testSearch } from "@/evaluation/test-search";

const written = new Set(answers.map(({ question }) => question));

describe("the test of the search", () => {
  // A change that makes the search worse stops here. Raise the numbers when it gets better.
  test("the search is not worse than it was", () => {
    expect(testSearch("tuning").right).toBeGreaterThanOrEqual(31);
    expect(testSearch("tuning").wrong).toBe(0);
    expect(testSearch("new").right).toBeGreaterThanOrEqual(19);
    expect(testSearch("new").wrong).toBeLessThanOrEqual(1);
  });

  test("every right answer exists, and no new question was used before", () => {
    const { tuning, new: fresh } = questionSets;
    for (const [, expected] of [...tuning, ...fresh]) {
      if (expected) expect(written).toContain(expected);
    }
    const used = new Set(tuning.map(([question]) => question));
    expect(fresh.filter(([question]) => used.has(question))).toEqual([]);
  });

  test("the page says how many questions and answers there are", () => {
    expect(testing.description).toContain(`${questionSets.tuning.length + questionSets.new.length} questions`);
    expect(answers).toHaveLength(11);
    for (const { value } of testing.sets) expect(testing.before[value].total).toBe(questionSets[value].length);
  });

  test("a careful search is wrong less often, but also right less often", () => {
    const [open, strict] = [testSearch("new", 0), testSearch("new", 0.8)];
    expect(strict.wrong).toBeLessThan(open.wrong);
    expect(strict.right).toBeLessThan(open.right);
  });
});
