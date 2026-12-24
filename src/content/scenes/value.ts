import type { Scene } from "../scene";

export const value: Scene = {
  name: "Value",
  surface: {
    description: "Johan wants a number for the board. Which one says that the work was worth it?",
    time: "Two months later. Friday, 16:10.",
    opening:
      "Johan wants a number for the board. “How many questions has it answered? Make it a big one.”",
    task: {
      kind: "choices",
      question: "What do you measure?",
      choices: [
        {
          label: "Questions answered",
          result:
            "A big number. It also counts everyone who asked twice because the first answer was no use.",
          back: "Go back",
        },
        {
          label: "How many people like it",
          result: "They like it. They also like the coffee machine.",
          back: "Go back",
        },
        {
          label: "How long a customer waits for a correct answer",
          result:
            "Johan is quiet for a moment. “That’s the thing we wanted in the first place, isn’t it?”",
        },
      ],
    },
  },
  underneath: {
    description: "Every part of the system you built, and what is still not good enough.",
    title: "The whole system on one page",
    view: {
      kind: "system",
      parts: [
        { name: "The question", job: "comes in as the customer wrote it", scene: 1 },
        { name: "The storage fee", job: "is a formula, not AI", scene: 2 },
        { name: "The server", job: "keeps every document inside the walls", scene: 3 },
        { name: "Both searches", job: "find the passages, by words and by meaning", scene: 4 },
        { name: "The source and date", job: "stand next to every answer", scene: 5 },
        { name: "The test", job: "runs before every change", scene: 5 },
        { name: "Karin", job: "gets the questions nobody else can answer", scene: 1 },
      ],
      shortcomingsTitle: "What is still not good enough",
      shortcomings: [
        "Scanned documents are read poorly.",
        "Nobody has decided who updates the test when Karin is away.",
        "The formula for storage fees still lives in a spreadsheet.",
      ],
    },
    note: "A system without a list like this has not been looked at closely enough.",
  },
};
