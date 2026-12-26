import type { Stage } from "../stage";

export const library: Stage = {
  name: "Library",
  part: "The antenna and the sensors",
  surface: {
    description: "Mira types the first real question. Try three ways to search for the answer.",
    time: "Two weeks later. Thursday, 15:30. It runs, more or less.",
    opening:
      "Mira types the first real question, exactly as a tired crew would ask it: “The ventilation is broken. How long can we breathe in here? Cabin K-204.”",
    then: "She folds her arms, which takes a while in a spacesuit. “Go on, then.”",
    task: {
      kind: "search",
      question: "How should it search?",
      modes: [
        { mode: "words", label: "By exact words", mira: "Half an answer." },
        { mode: "meaning", label: "By meaning", mira: "The other half." },
        {
          mode: "both",
          label: "Both together",
          mira: "Huh.",
          remark: "From Mira, “huh” is a standing ovation. The antenna goes up.",
        },
      ],
    },
  },
  underneath: {
    description: "Change how the manuals are cut and how much is read, and see what breaks.",
    title: "Follow the question",
    view: {
      kind: "pipeline",
      steps: [
        {
          text: "The question is split into words, and also turned into numbers that capture its meaning.",
        },
        { text: "Two searches run side by side." },
        { text: "Their results are merged and the best passages kept." },
        { text: "The model writes an answer using only those passages, and lists them." },
      ],
      invitation: "Try to break it",
    },
    onEarth:
      "This is called RAG, or retrieval-augmented generation. It is how a company can ask its own documents a question. The search on this page is real, and runs in your browser.",
    note: "People ask which model I use. The better question is what the model gets to read.",
  },
  skill: { title: "Build and test with real questions", text: "I build the system, and let the people who know the answers judge it." },
  proof: {
    text: "At Substorm I was part of a team that built search that understands a CV. I researched how different models change its quality.",
    href: "/experience/substorm/cv-matching",
    label: "See the matching",
  },
};
