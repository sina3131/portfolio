import type { Stage } from "../stage";

export const arrival: Stage = {
  name: "Arrival",
  part: "Mars",
  surface: {
    description: "The captain wants a number for the board. Which one says that the work was worth it?",
    time: "Seven months later. Mars fills the window.",
    opening:
      "Captain Vega wants a number for the board back home. “How many questions has it answered? Make it a big one.”",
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
          label: "How long the crew waits for a correct answer",
          result:
            "The captain is quiet for a moment. “That’s the thing we wanted in the first place, isn’t it?” A lander leaves for the surface.",
        },
      ],
    },
  },
  underneath: {
    description: "Every part of the ship you built, and what is still not good enough.",
    title: "The whole ship on one page",
    view: {
      kind: "system",
      parts: [
        { name: "Mira", job: "gets the questions nobody else can answer", stage: 1 },
        { name: "The fuel", job: "is a formula, not AI", stage: 2 },
        { name: "The computer", job: "keeps every file inside the hull", stage: 3 },
        { name: "Both searches", job: "find the passages, by words and by meaning", stage: 4 },
        { name: "The source and date", job: "stand next to every answer", stage: 5 },
        { name: "The test", job: "runs before every change", stage: 5 },
      ],
      shortcomingsTitle: "What is still not good enough",
      shortcomings: [
        "Handwritten notes are read poorly.",
        "Nobody has decided who updates the test when Mira is asleep.",
        "The formula for the fuel still lives in a spreadsheet.",
      ],
    },
    onEarth:
      "Put the number next to the one from before you started. If you did not measure then, you can only guess now.",
    note: "A system without a list like this has not been looked at closely enough.",
  },
  skill: { title: "Measure what it is worth", text: "I agree on the number that matters, and show it before and after." },
  proof: {
    text: "At Substorm, the CV matching from our team cut the time spent on finding candidates. It later became part of a bigger solution.",
    href: "/experience/substorm/cv-matching",
    label: "See the matching",
  },
};
