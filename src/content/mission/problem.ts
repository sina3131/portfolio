import type { Stage } from "../stage";

export const problem: Stage = {
  name: "Problem",
  part: "The cabin and the backbone",
  surface: {
    description: "Your first day at a shipyard in space. They want a ship with AI by Friday.",
    time: "Monday, 08:40. Nordhamn Shipyard, 36,000 kilometres above the Earth.",
    opening:
      "“We need a ship with AI,” says Captain Vega, before you have taken off your helmet. “The other yard has one. Can it fly on Friday?”",
    then: "The radio crackles. “Mira, do you know this one?”",
    task: {
      kind: "choices",
      question: "What do you do?",
      choices: [
        {
          label: "Start building",
          result: "It is Friday. The ship is fast, shiny and on its way to the wrong planet.",
          back: "Go back to Monday",
        },
        {
          label: "Ask which ship the captain likes",
          result: "You get a list of eleven. None of them has met Mira.",
          back: "Go back",
        },
        {
          label: "Ask who Mira is",
          result:
            "“Our flight engineer,” says the captain. “She knows everything.” You ask for the seat next to hers. Now you know what the ship is for, so the first parts can go together.",
        },
      ],
    },
  },
  underneath: {
    description: "What happens when the crew asks something. The ship’s search system is a person.",
    title: "What happens when the crew asks something",
    view: {
      kind: "steps",
      steps: [
        { text: "Someone asks how long the air lasts when the ventilation breaks." },
        { text: "They look in three manuals." },
        { text: "They find two pages with two different answers." },
        { text: "They ask Mira.", important: true },
        { text: "If Mira is asleep, they call the Earth. From Mars, the answer can take 44 minutes." },
      ],
      conclusion: "The ship’s search system is a person.",
    },
    onEarth:
      "Most companies have a Mira. Everything runs through one person’s head, and nobody has written it down.",
    note: "In sales I learned that the first thing people ask for is rarely the thing they need. It turned out to be the most useful thing I know about engineering.",
  },
  skill: { title: "Find the real problem", text: "I sit with the people who have it, before I build anything." },
  proof: {
    text: "I closed more than 1,000 sales before I wrote software for a living. That is where I learned to ask first.",
    href: "/experience/face2face/sales",
    label: "See the sales years",
  },
};
