/** Two of the numbers that LinkedIn Assist keeps about how somebody writes. */
export type WritingProfile = { wordsPerSentence: number; questionShare: number };

/** Where everybody starts, before the project has seen any of their comments. */
export const newProfile: WritingProfile = { wordsPerSentence: 16, questionShare: 0.25 };

export type Outcome = "published" | "edited";

/** Moves the profile a little towards this comment. An edited comment says more about you. */
export function learn(profile: WritingProfile, comment: string, outcome: Outcome): WritingProfile {
  const sentences = comment.split(/[.!?]+/).filter((sentence) => sentence.trim());
  if (!sentences.length) return profile;

  const words = sentences.reduce((sum, sentence) => sum + sentence.trim().split(/\s+/).length, 0);
  const questions = comment.split("?").length - 1;
  const weight = outcome === "edited" ? 0.35 : 0.25;
  const move = (from: number, to: number) => from + (to - from) * weight;

  return {
    wordsPerSentence: move(profile.wordsPerSentence, words / sentences.length),
    questionShare: move(profile.questionShare, questions / sentences.length),
  };
}
