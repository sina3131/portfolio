import type { Scene } from "../scene";

export const arrival: Scene = {
  name: "Arrival",
  surface: {
    description: "Your first day at Nordhamn Freight. They want a chatbot by Friday.",
    time: "Monday, 08:40. Your first day at Nordhamn Freight.",
    opening:
      "“We need a chatbot,” says Johan, before you have taken off your jacket. “Our competitor has one. Can we have it by Friday?”",
    then: "Behind him, a phone rings. Someone shouts, “Karin, do you know this one?”",
    task: {
      kind: "choices",
      question: "What do you do?",
      choices: [
        {
          label: "Start building",
          result:
            "It is Friday. The chatbot is polite, quick and wrong. Johan shows it to the board anyway.",
          back: "Go back to Monday",
        },
        {
          label: "Ask Johan which chatbot he likes",
          result: "You get a list of eleven. None of them has met Karin.",
          back: "Go back",
        },
        {
          label: "Ask who Karin is",
          result:
            "Johan laughs. “Karin? She’s the one who knows everything.” You ask for the chair next to hers.",
        },
      ],
    },
  },
  underneath: {
    description:
      "What happens when a customer asks something. The company’s search system is a person.",
    title: "What happens when a customer asks something",
    view: {
      kind: "steps",
      steps: [
        { text: "A customer asks how long a pallet can wait at the terminal for free." },
        { text: "Staff search three folders." },
        { text: "They find two documents with two different answers." },
        { text: "They ask Karin.", important: true },
        { text: "The customer hears back tomorrow." },
      ],
      conclusion: "The company’s search system is a person.",
    },
    note: "In sales I learned that the first thing people ask for is rarely the thing they need. It turned out to be the most useful thing I know about engineering.",
  },
};
