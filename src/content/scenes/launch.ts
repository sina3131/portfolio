import type { Scene } from "../scene";

export const launch: Scene = {
  name: "Launch",
  surface: {
    description: "The assistant gives a customer a wrong answer, in writing. What do you do?",
    time: "Monday, 09:05. The first day with real customers.",
    opening:
      "“You have five free days,” the assistant tells a customer. Clear, friendly, and two years out of date. It is three days now.",
    then: "The customer has it in writing. Johan has the customer on the phone.",
    task: {
      kind: "choices",
      question: "What do you do?",
      choices: [
        {
          label: "Switch to a bigger model",
          result: "The same wrong answer, now beautifully written.",
          back: "Go back",
        },
        {
          label: "Add a warning: “AI can make mistakes”",
          result: "By Wednesday nobody reads it. The answers are still wrong.",
          back: "Go back",
        },
        {
          label: "Find out why it believed the old document",
          result:
            "Both price lists were still in the folder. It is the problem from Monday’s whiteboard, the one that was never about AI.",
        },
      ],
    },
  },
  underneath: {
    description: "Turn on five repairs, one by one, and see what the assistant answers.",
    title: "What gets fixed",
    view: {
      kind: "repair",
      invitation: "Turn the repairs on and off, and watch the answer.",
      customer: "How many days can my pallet wait for free?",
    },
    note: "Everything works in the demo. The job is what happens on the Monday after.",
  },
};
