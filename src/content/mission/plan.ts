import type { Stage } from "../stage";

export const plan: Stage = {
  name: "Plan",
  part: "The ring where the crew lives",
  surface: {
    description: "Three problems on a whiteboard. Which of them should be solved with AI?",
    time: "Monday, 13:15. The seat next to Mira’s.",
    opening:
      "In two hours, Mira has answered 31 questions and finished no coffee. You have written three problems on the whiteboard.",
    then: "Captain Vega floats past. “So AI for all of it?”",
    task: {
      kind: "sort",
      question: "Should this be AI?",
      answers: ["AI", "Ordinary software", "Fix the process"],
      problems: [
        {
          text: "Finding answers in 9,000 pages of manuals",
          best: "AI",
          why: "A tired crew never uses the same words as the manual.",
        },
        {
          text: "Calculating the fuel to Mars",
          best: "Ordinary software",
          why: "It is a formula from 1903. It must give the same answer every time.",
        },
        {
          text: "Two air manuals that disagree",
          best: "Fix the process",
          why: "No model can know which one is right. Someone has to remove one.",
        },
      ],
      tryAgain: "There is a better answer.",
      sameForAll:
        "You have now built a very expensive calculator that sometimes misses Mars. Try again?",
      allRight: "One problem out of three needs AI. The captain writes that down, and the ring is lifted into place.",
    },
  },
  underneath: {
    description: "Four questions that show whether a problem needs AI at all.",
    title: "The four questions",
    view: {
      kind: "steps",
      steps: [
        {
          text: "Does the answer have to be identical every time? If yes, use ordinary software.",
        },
        { text: "Is the input messy human language? If yes, AI may help." },
        { text: "Can someone check the answer? If no, be careful." },
        {
          text: "What happens when it is wrong? The answer decides how much checking to build.",
        },
      ],
    },
    onEarth:
      "On a ship, every kilo costs fuel. In a company, every AI feature costs money, testing and trust. So take only what earns its place.",
    note: "The best AI advice is sometimes ‘not here’. It is also the advice that makes people trust you on the next one.",
  },
  skill: { title: "Choose what to build", text: "I say where AI helps, and where a formula or a clean-up is better." },
  proof: {
    text: "At Eggsplain I work closely with the client, and turn what the business needs into technical solutions.",
    href: "/experience/eggsplain/ad-platform",
    label: "See the ad platform",
  },
};
