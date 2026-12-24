import type { Scene } from "../scene";

export const build: Scene = {
  name: "Build",
  surface: {
    description: "Karin types the first real question. Try three ways to search for the answer.",
    time: "Two weeks later. Thursday, 15:30. It runs, more or less.",
    opening:
      "Karin types the first real question, exactly as a customer wrote it: “How long can we leave our stuff with you before it costs money? Contract N-204.”",
    then: "She folds her arms. “Go on, then.”",
    task: {
      kind: "search",
      question: "How should it search?",
      modes: [
        { mode: "words", label: "By exact words", karin: "Half an answer." },
        { mode: "meaning", label: "By meaning", karin: "The other half." },
        {
          mode: "both",
          label: "Both together",
          karin: "Huh.",
          remark: "From Karin, “huh” is a standing ovation.",
        },
      ],
    },
  },
  underneath: {
    description: "Change how the documents are cut and how much is read, and see what breaks.",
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
    note: "People ask which model I use. The better question is what the model gets to read.",
  },
};
