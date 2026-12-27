import type { ThingName } from "@/about/things";

export type Chapter = {
  /** Its part of the address. */
  id: string;
  /** What stands for it in the sky. */
  thing: ThingName;
  title: string;
  /** What happens in the sky. */
  sky: string;
  /** What it says about Alisina. Everything here comes from the CV or from Alisina. */
  me: string;
  link?: { href: string; label: string };
};

export const about = {
  title: "About Alisina",
  description: "Who Alisina Faramarzi is: a forward deployed engineer who goes where the problem is, builds, talks to people and finishes things.",
  opening: "I’m Alisina",
  text: "I work as a forward deployed engineer: I sit with the people who have the problem, then build the thing that solves it.",
  hint: "Five things move around me. Each one says something about how I work.",
  chaptersLabel: "About me",
  back: "Back to me",
  next: "Next",
  toCv: "My CV",
  toLinkedIn: "LinkedIn",
};

export const chapters: Chapter[] = [
  {
    id: "landing",
    thing: "landing",
    title: "I go where the problem is",
    sky: "You can study a moon through a telescope for years. Some things you only learn when you land on it.",
    me: "That is what a forward deployed engineer does. I sit with the people who have the problem, then build the thing that solves it.",
    link: { href: "/mission/1", label: "Build a starship with me" },
  },
  {
    id: "building",
    thing: "birth",
    title: "I build it",
    sky: "Every planet starts as loose dust around a star. Grain by grain, it becomes something that holds together.",
    me: "I build backend systems, AI services and web apps, from first sketch to running in the client’s environment.",
    link: { href: "/short", label: "See what I have built" },
  },
  {
    id: "meetings",
    thing: "relay",
    title: "I can sit in the meeting",
    sky: "Two worlds have a lot to say to each other. The small relay between them has to understand both.",
    me: "I closed more than 1,000 sales and led a team before I wrote software for a living.",
    link: { href: "/experience/face2face", label: "See the sales years" },
  },
  {
    id: "alone",
    thing: "family",
    title: "I finish things on my own",
    sky: "One star holds three planets, and they keep time together: while the outer one goes around once, the others do it twice and four times.",
    me: "I designed and built LinkedIn Assist alone. It is three things that have to work together: a browser extension, a web app and the services behind them.",
    link: { href: "/linkedin-assist", label: "See LinkedIn Assist" },
  },
  {
    id: "languages",
    thing: "languages",
    title: "I speak three languages",
    sky: "Three bright stars make one small constellation. Two of them shine the most, because they are my native languages.",
    me: "Swedish and Persian are native, English is fluent.",
  },
];

export const findChapter = (id: string | undefined) => chapters.find((chapter) => chapter.id === id);
