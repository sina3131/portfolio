import { booking } from "./contact.ts";
import { shortVersion } from "./short-version.ts";

export type Answer = {
  question: string;
  answer: string;
  /** Other words people may use when they ask the same thing. They are not shown. */
  alsoAsked: string;
  link?: { href: string; label: string };
};

export const ask = {
  title: "Ask about Alisina",
  description: "Answers about Alisina Faramarzi’s work, background and way of building.",
  opening: "Ask me something.",
  label: "Your question",
  hint: "Or pick one:",
  noAnswer: "I don’t have that written down, and I won’t guess. Ask Alisina directly?",
  toLinkedIn: "Ask on LinkedIn",
  how: "I wrote these answers. The search looks for your words in them, in your own browser. No AI, and nothing you type is sent anywhere.",
  // These four lines are only shown when the answer service is connected.
  howWithModel:
    "I wrote these answers. A small open model on my own Mac reads your question and picks the one that fits. It can’t write anything itself, and I don’t save your question. When the Mac sleeps, a word search in your browser does the job.",
  looking: "Asking the model on my Mac…",
  byModel: "Picked by the model on my Mac.",
  byWords: "My Mac didn’t answer, so your browser searched for your words instead.",
};

export const answers: Answer[] = [
  {
    question: "What does a forward deployed engineer do?",
    answer:
      "I work directly with the people who have the problem, find out what it really is, and build and launch the solution with them.",
    alsoAsked: "FDE role title job meaning engineer explain",
  },
  {
    question: "What do you work with now?",
    answer:
      "I am a forward deployed engineer at Eggsplain, a Swedish company building private AI infrastructure.",
    alsoAsked: "current job today employer company eggsplain position working where employed moment jobbar idag",
  },
  {
    question: "What did you do at Substorm?",
    answer:
      "I built backend systems and AI services and worked directly with clients. In one project I was part of a team that built a tool for matching CVs to requests. It made matching faster and better, and later became part of a larger customer solution.",
    alsoAsked: "previous earlier before experience CV matching backend past job gjorde förra jobb",
  },
  {
    question: "Can you tell me more about those projects?",
    answer:
      "Only in general terms. Client work stays with the client. LinkedIn Assist is my own, so there I can show you how it works.",
    alsoAsked: "client customer project details case confidential portfolio examples clients name",
    link: { href: "/linkedin-assist", label: "See LinkedIn Assist" },
  },
  {
    question: "What is LinkedIn Assist?",
    answer:
      "An assistant that drafts comments and posts in your own voice. It has been tested in beta and worked. It is not live yet, and I am still building it.",
    alsoAsked: "side project own product extension beta launch comment comments writing tool buy",
    link: { href: "/linkedin-assist", label: "See how it works" },
  },
  {
    question: "Can AI run without sending our data away?",
    answer:
      "Yes. An open model can run on your own server. It takes more work to run, and the answers need testing. Step 3 of the mission shows the choice.",
    alsoAsked: "private privacy on-premise local gdpr secure security cloud server llm documents chatgpt safe contracts köra egna servrar",
    link: { href: "/mission/3", label: "Go to step 3" },
  },
  {
    question: "Which technologies do you use?",
    answer: shortVersion.tools,
    alsoAsked: "stack tools skills languages programming code framework rag database javascript know used programmeringsspråk",
  },
  {
    question: "Why economics and sales?",
    answer:
      "They taught me to ask what something is worth before I build it, and to listen before I answer.",
    alsoAsked: "education degree university school study studied background business customers selling",
  },
  {
    question: "Could we work together?",
    answer: "Let’s talk about it. Pick a time that suits you, and tell me what you have in mind.",
    alsoAsked: "hire hiring contact meeting interview available recruit help email call book reach role team suit company boka möte",
    link: booking,
  },
  {
    question: "How is this website built?",
    answer:
      "Together with an AI, Claude Code. I decided what to build and what to throw away, and Claude wrote most of the code. It is made with Next.js and TypeScript, and every change is tested before it goes live.",
    alsoAsked: "site page portfolio source github repository made architecture tests koden sidan finns",
    link: { href: "/built", label: "How this site was built" },
  },
  {
    question: "Can I see your CV?",
    answer: "Yes. Press My CV on the page about where I have worked. There is a short version and a complete one, as PDFs.",
    alsoAsked: "resume résumé curriculum vitae download pdf career",
    link: { href: "/short", label: "Go to my CV" },
  },
];
