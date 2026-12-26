import { describe, expect, test } from "vitest";
import { askAssistant, type Repair } from "@/demos/assistant";
import { findEmptyPhrases } from "@/demos/comment-filter";
import { findAnswer } from "@/demos/find-answer";
import { learn, newProfile } from "@/demos/writing-profile";

describe("the assistant in step 5", () => {
  const ask = (...repairs: Repair[]) => askAssistant(new Set(repairs));

  test("believes the old air manual at first", () => {
    expect(ask().answer).toContain("five");
  });

  test.each<Repair>(["removeOld", "newestWins"])("is right after one repair: %s", (repair) => {
    expect(ask(repair)).toMatchObject({ answer: "You have three hours of air.", isCorrect: true });
  });

  test("sends doubtful questions to Mira, and the test still fails", () => {
    expect(ask("admitDoubt", "runTest")).toMatchObject({ isUnsure: true, test: "failed" });
  });

  test("shows which document it used", () => {
    expect(ask("showSource").source).toContain("2030");
    expect(ask("showSource", "newestWins").source).toContain("2032");
  });
});

describe("the comment filter", () => {
  test("marks empty phrases and changes no text", () => {
    const comment = "Great post! We need a holistic view.";
    const pieces = findEmptyPhrases(comment);
    expect(pieces.filter(({ reason }) => reason).map(({ text }) => text)).toEqual(["Great post!", "holistic"]);
    expect(pieces.map(({ text }) => text).join("")).toBe(comment);
  });

  test("leaves a human comment alone", () => {
    expect(findEmptyPhrases("Did you ask the drivers too?")).toHaveLength(1);
  });
});

describe("the writing profile", () => {
  test("moves towards the comment, and more after an edit", () => {
    const published = learn(newProfile, "It worked.", "published").wordsPerSentence;
    const edited = learn(newProfile, "It worked.", "edited").wordsPerSentence;
    expect(published).toBeLessThan(newProfile.wordsPerSentence);
    expect(edited).toBeLessThan(published);
  });

  test("learns nothing from an empty comment", () => {
    expect(learn(newProfile, "  ", "published")).toEqual(newProfile);
  });
});

describe("ask about Alisina", () => {
  test.each([
    ["where do you work today?", "What do you work with now?"],
    ["can I hire you?", "Could we work together?"],
    ["do you know Python", "Which technologies do you use?"],
    ["tell me about your experience", "What did you do at Substorm?"],
    ["do you have a CV?", "Can I see your CV?"],
    ["is our data safe with a local model", "Can AI run without sending our data away?"],
  ])("%s", (question, expected) => {
    expect(findAnswer(question)?.question).toBe(expected);
  });

  test("does not guess", () => {
    expect(findAnswer("What is your favourite food?")).toBeNull();
  });
});
