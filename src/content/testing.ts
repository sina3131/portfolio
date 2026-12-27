import type { SetName } from "@/evaluation/test-search";

/** The page that tests the search on the Ask page. The scores of today are counted in the browser. */
export const testing = {
  title: "How I test a search",
  description:
    "The search on this site gets 62 questions with a known answer. See what it gets right and wrong, and change how careful it is.",
  opening: "Is it any good? Test it.",
  text: [
    "The Ask page on this site has eleven written answers. A search picks the one that fits your question, or says that it doesn’t know.",
    "To find out if it works, it gets questions where we already know the right answer. The test below runs in your browser right now.",
  ],
  setQuestion: "Which questions?",
  sets: [
    { value: "new", label: "New ones" },
    { value: "tuning", label: "The ones we practised on" },
  ] satisfies { value: SetName; label: string }[],
  bar: "How careful it is",
  barHint: "The share of your words it must recognise before it answers. The site uses 34%.",
  right: "right",
  wrong: "wrong",
  silent: "no answer, but there was one",
  mistakesTitle: "See every mistake",
  noMistakes: "No mistakes with this setting.",
  should: "Should be:",
  picked: "It said:",
  nothing: "I don’t know",

  changeTitle: "What the test changed",
  changeText:
    "The first version always answered, even when it was guessing. A wrong answer is worse than none, so now it has to recognise a third of the words. It also learned more words, from the questions we practised on.",
  /** Counted with the version before the change, 2026-12-27. */
  before: {
    tuning: { right: 20, wrong: 8, total: 36 },
    new: { right: 15, wrong: 9, total: 26 },
  } satisfies Record<SetName, { right: number; wrong: number; total: number }>,
  columns: { set: "Questions", before: "Before", after: "Now" },

  lessonsTitle: "What I take from it",
  lessons: [
    "Look at the new questions. The others were used to improve the search, so of course they look better.",
    "Being more careful is not free. Move the slider up, and it guesses less, but it also misses questions that it could have answered.",
    "The test runs on every change to the code. If the search gets worse, the check fails and the change has to wait.",
  ],
  openTitle: "What is still not good enough",
  open: [
    "It only knows words. “Are you open to new opportunities?” means the same as “Could we work together?”, but the search can’t see that.",
    "62 questions is a small test, and they were written while building the site. Questions from real visitors would be better.",
    "A small language model got 35 of the 36 practice questions right, on 25 December 2026. It has not met the new questions yet, and it needs a computer that is always on.",
  ],
  toAsk: "Try it with your own question",
  toCode: "Read the test",
  codeHref: "https://github.com/sina3131/portfolio/tree/main/src/evaluation",
};
