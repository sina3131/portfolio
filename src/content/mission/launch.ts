import type { Stage } from "../stage";

export const launch: Stage = {
  name: "Launch",
  part: "The tanks and the engines",
  surface: {
    description: "The ship’s assistant gives a wrong answer minutes before the launch. What do you do?",
    time: "Monday, 09:05. Nine minutes to launch.",
    opening:
      "“You have five hours of air,” the assistant tells the crew. Clear, friendly and two years out of date. It is three hours now.",
    then: "The crew heard it. So did Captain Vega. “Go or no go?”",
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
          label: "Stop the clock and find out why",
          result:
            "Both air manuals were still on board. It is the problem from Monday’s whiteboard, the one that was never about AI. You remove the old one, test again and say “go”.",
        },
      ],
    },
  },
  underneath: {
    description: "Turn on five repairs, one by one, and see what the assistant answers.",
    title: "What gets fixed before the launch",
    view: {
      kind: "repair",
      invitation: "Turn the repairs on and off, and watch the answer.",
      customer: "The ventilation is broken. How many hours do we have?",
    },
    onEarth:
      "The first wrong answer always comes. What matters is that somebody sees it, finds the cause and makes sure that it can’t happen twice.",
    note: "Everything works in the demo. The job is what happens on the Monday after.",
  },
  skill: { title: "Launch it, and stay", text: "I test before every change, and fix the cause and not the sentence." },
  proof: {
    text: "At Eggsplain I packed the ad platform in Docker, and automated its tests and delivery with GitHub Actions.",
    href: "/experience/eggsplain/ad-platform",
    label: "See the ad platform",
  },
};
