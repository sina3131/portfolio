import { describe, expect, test } from "vitest";
import { question } from "@/content/documents";
import { checkPassages } from "@/demos/check-passages";
import meaningScores from "@/search/meaning-scores.json";
import { cutIntoPassages, passageSizes, type PassageSize } from "@/search/passages";
import { search, type SearchMode } from "@/search/search";

const run = (mode: SearchMode, size: PassageSize = "paragraph", count = 2) =>
  search({ question, mode, size, count, meaningScores });
const titles = (mode: SearchMode) => [...new Set(run(mode).map(({ title }) => title))].sort();

describe("the story in scene 4 is true", () => {
  test("exact words find the contract, but nothing about fees", () => {
    expect(titles("words")).toEqual(["Contract N-204"]);
  });

  test("meaning finds the price lists, but not the contract", () => {
    expect(titles("meaning")).toEqual(["Price list"]);
  });

  test("both together find everything the answer needs", () => {
    expect(titles("both")).toEqual(["Contract N-204", "Price list"]);
    expect(checkPassages(run("both"))).toMatchObject({ hasRule: true, hasException: true, unrelated: 0 });
  });
});

describe("the search can be broken", () => {
  test("too small passages lose the exception", () => {
    expect(checkPassages(run("both", "sentence"))).toMatchObject({ hasRule: true, hasException: false });
  });

  test("too few passages lose the rule and the exception", () => {
    expect(checkPassages(run("both", "paragraph", 1))).toMatchObject({ hasRule: false, hasException: false });
  });

  test("too many large passages let something unrelated in", () => {
    expect(checkPassages(run("both", "document", 4)).unrelated).toBeGreaterThan(0);
  });
});

// If this fails, somebody changed the documents. Run "npm run scores" in tools/meaning.
test.each(passageSizes)("every passage has a meaning score: %s", (size) => {
  expect(meaningScores[size]).toHaveLength(cutIntoPassages(size).length);
});
