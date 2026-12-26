import type { Stage } from "../stage";

export const brain: Stage = {
  name: "Brain",
  part: "The computer, with its own power and cooling",
  surface: {
    description: "The crew’s files were promised to stay on board. Where should the AI run?",
    time: "Tuesday, 10:00. A small cabin, a large drawing.",
    opening:
      "Leila, who keeps the crew safe, has read the rules. “Their medical files are in there. We promised that they would never leave the ship.”",
    then: "She looks at you. “So where does the brain go?”",
    task: {
      kind: "choices",
      question: "Where should it run?",
      choices: [
        {
          label: "On the Earth",
          result:
            "The strongest computers there are. But every question sends crew files through space, and from Mars the answer can take 44 minutes. Leila closes the drawing.",
          back: "Go back",
        },
        {
          label: "In a relay station near Mars",
          result:
            "Close and quick, and a fair choice for many ships. But the promise said the ship, not the neighbourhood.",
          back: "Go back",
        },
        {
          label: "On board",
          result:
            "A smaller model, and it needs its own power and cooling. The files stay where they were promised to stay. Leila opens the drawing again, and the solar panels unfold.",
        },
      ],
    },
  },
  underneath: {
    description: "Follow one question to the Earth, to a relay station and to a computer on board.",
    title: "The path of one question",
    view: {
      kind: "route",
      question: "Where does the brain run?",
      places: [
        {
          name: "Earth",
          onEarth: "a public AI service",
          staysInside: false,
          remark: "Crew files cross the hull with every question.",
          facts: [
            { label: "Files leave the ship", value: "Yes" },
            { label: "Wait for an answer, from Mars", value: "6 to 44 minutes" },
            { label: "Strength of the model", value: "Highest" },
            { label: "Who keeps it running", value: "The provider" },
          ],
        },
        {
          name: "Relay station",
          onEarth: "a private cloud",
          staysInside: false,
          remark: "Fewer people can see the files, but they still cross the hull.",
          facts: [
            { label: "Files leave the ship", value: "Yes" },
            { label: "Wait for an answer, from Mars", value: "Seconds" },
            { label: "Strength of the model", value: "High" },
            { label: "Who keeps it running", value: "Shared" },
          ],
        },
        {
          name: "On board",
          onEarth: "a server of your own",
          staysInside: true,
          remark: "Nothing crosses the hull.",
          facts: [
            { label: "Files leave the ship", value: "No" },
            { label: "Wait for an answer, from Mars", value: "Seconds" },
            { label: "Strength of the model", value: "Good enough, if tested" },
            { label: "Who keeps it running", value: "You" },
          ],
        },
      ],
    },
    onEarth:
      "The files can be contracts, patients or salaries. The question is the same: what did you promise about where they go?",
    note: "There is no best option here, only one that fits the promise already made.",
  },
  skill: { title: "Design for the promise", text: "I choose where it runs from what was promised, not from what is popular." },
  proof: {
    text: "Eggsplain builds private AI infrastructure. I connect models that run on our own machines to the way we develop software.",
    href: "/experience/eggsplain/ai-workflow",
    label: "See how we use them",
  },
};
