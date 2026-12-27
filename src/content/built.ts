/** How the site was made, and what the AI did. Everything here must be true: a visitor can check it in the code. */
export const built = {
  title: "How this site was built",
  description: "Alisina Faramarzi built this site together with an AI. What each of them did, and how the result is tested.",
  opening: "I built this with an AI",
  text: [
    "Claude Code wrote most of the code and the first version of most texts. I decided what to build, what to keep and what to throw away.",
    "You can see it in the code, where the changes are signed by the one who wrote them. I would rather tell you first.",
  ],
  parts: [
    {
      who: "I decided",
      what: [
        "The idea: show how I solve a problem instead of listing what I know.",
        "The limits: it may cost nothing to run, and it must work even when no AI is awake.",
        "What is true: which work was done by a team, and which clients can’t be named.",
        "What goes live. Nothing is published before I have said yes.",
      ],
    },
    {
      who: "Claude did",
      what: [
        "Wrote the code, the 3D and the tests, one step at a time.",
        "Wrote drafts of the texts, and the story about the starship.",
        "Explained every step to me: why this way, what else was possible, and how to check it.",
      ],
    },
  ],
  rejectedTitle: "What I threw away",
  rejected: [
    "A shiny red ball on the front page. It looked like a beginner’s first 3D.",
    "A whole version where the pictures were made of words. It was finished and online. Then I wanted something bolder.",
    "A space telescope in the background. The page was better without it.",
    "A sentence that said “I built” about something a team built.",
  ],
  checksTitle: "How we know that it works",
  checks: [
    "Every change is tested on a computer screen and a phone screen before it can go live.",
    "Every page is checked for things that shut people out, such as weak contrast.",
    "Without a graphics card the site shows a still picture, and all the text is still there.",
  ],
  openTitle: "What is still not good enough",
  open: [
    "The 3D is heavy for old phones. It draws a less sharp picture there, but it has not been tried on enough of them.",
    "The search on the Ask page only understands words, not meaning.",
  ],
  madeWith: "Made with TypeScript, Next.js, React, three.js and Tailwind. Tested with Vitest and Playwright. It runs on Vercel, and in Docker.",
  toCode: "Read the code",
  codeHref: "https://github.com/sina3131/portfolio",
  toTesting: "See how the search is tested",
};
