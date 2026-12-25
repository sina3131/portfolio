import type { Scene } from "../scene";

export const design: Scene = {
  name: "Design",
  surface: {
    description: "The documents were promised to stay in the building. Where should the AI run?",
    time: "Tuesday, 10:00. A small room, a large whiteboard.",
    opening:
      "Leila from IT has read the contracts. “Some of these documents belong to our customers. We promised they would never leave the company.”",
    then: "She looks at you. “So where does this thing run?”",
    task: {
      kind: "choices",
      question: "Where should it run?",
      choices: [
        {
          label: "A public AI service",
          result:
            "Quick to start, and strong models. But every question sends pieces of customer documents outside. Leila closes her laptop.",
          back: "Go back",
        },
        {
          label: "A private cloud",
          result:
            "Less to maintain, and a fair choice for many companies. But this contract says the building, not the country.",
          back: "Go back",
        },
        {
          label: "Nordhamn’s own server",
          result:
            "More work, a smaller model and someone has to look after it. The documents stay where they were promised to stay. Leila opens her laptop again.",
        },
      ],
    },
  },
  underneath: {
    description: "Follow one question through a public service, a private cloud and an own server.",
    title: "The path of one question",
    view: {
      kind: "route",
      question: "Where does the model run?",
      places: [
        {
          name: "Public service",
          staysInside: false,
          remark: "Pieces of customer documents cross the wall with every question.",
          facts: [
            { label: "Documents leave the building", value: "Yes" },
            { label: "Strength of the model", value: "Highest" },
            { label: "Who keeps it running", value: "The provider" },
            { label: "Cost", value: "Per use" },
          ],
        },
        {
          name: "Private cloud",
          staysInside: false,
          remark: "Fewer people can see the documents, but they still cross the wall.",
          facts: [
            { label: "Documents leave the building", value: "Yes" },
            { label: "Strength of the model", value: "High" },
            { label: "Who keeps it running", value: "Shared" },
            { label: "Cost", value: "Per month" },
          ],
        },
        {
          name: "Own server",
          staysInside: true,
          remark: "Nothing crosses the wall.",
          facts: [
            { label: "Documents leave the building", value: "No" },
            { label: "Strength of the model", value: "Good enough, if tested" },
            { label: "Who keeps it running", value: "You" },
            { label: "Cost", value: "Hardware first, then little" },
          ],
        },
      ],
    },
    note: "There is no best option here, only one that fits the promise already made.",
  },
};
