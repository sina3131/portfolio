import type { Scene } from "../scene";

export const discovery: Scene = {
  name: "Discovery",
  surface: {
    description: "Three problems on a whiteboard. Which of them should be solved with AI?",
    time: "Monday, 13:15. The chair next to Karin’s.",
    opening:
      "In two hours, Karin has answered 31 questions and finished no coffee. You have written three problems on the whiteboard.",
    then: "Johan looks at them. “So AI for all of it?”",
    task: {
      kind: "sort",
      question: "Should this be AI?",
      answers: ["AI", "Ordinary software", "Fix the process"],
      problems: [
        {
          text: "Finding answers in thousands of documents",
          best: "AI",
          why: "Customers never use the same words as the documents.",
        },
        {
          text: "Calculating storage fees",
          best: "Ordinary software",
          why: "It is a formula. It must give the same answer every time.",
        },
        {
          text: "Two price lists that disagree",
          best: "Fix the process",
          why: "No model can know which one is right. Someone has to delete one.",
        },
      ],
      tryAgain: "There is a better answer.",
      sameForAll:
        "You have now built a very expensive calculator that is sometimes wrong. Try again?",
      allRight: "One problem out of three needs AI. Johan writes that down.",
    },
  },
  underneath: {
    description: "Four questions that show whether a problem needs AI at all.",
    title: "The four questions",
    view: {
      kind: "steps",
      steps: [
        {
          text: "Does the answer have to be identical every time? If yes, use ordinary software.",
        },
        { text: "Is the input messy human language? If yes, AI may help." },
        { text: "Can someone check the answer? If no, be careful." },
        {
          text: "What happens when it is wrong? The answer decides how much checking to build.",
        },
      ],
    },
    note: "The best AI advice is sometimes ‘not here’. It is also the advice that makes people trust you on the next one.",
  },
};
