export const shortVersion = {
  title: "My experience",
  description:
    "Alisina Faramarzi, forward deployed engineer: where I have worked, what I built there and my CV.",
  problemsTitle: "Do you recognise one of these?",
  problemsHint: "Each one is a step of the mission, where you can try things out.",
  problems: [
    { text: "The answer is in a document somewhere, but nobody finds it.", step: 4 },
    { text: "Everyone wants AI, and nobody has said what for.", step: 2 },
    { text: "The data may not leave the building.", step: 3 },
    { text: "It worked in the demo, but not on Monday.", step: 5 },
  ],

  toolsTitle: "What I build with",
  tools:
    "Mostly Python, TypeScript, React, Next.js, FastAPI, PostgreSQL and Docker, with language models and search where they fit.",

  lineTitle: "Where I have worked",
  lineHint: "Every world is a company. Drag to look around, and choose a company to fly in.",

  toStory: "Build a starship with me",
  toAbout: "About me",
  toProject: "See LinkedIn Assist",
  toCvQuick: "My CV",

  /** For somebody with one minute. Only facts from the CV. */
  facts: [
    { name: "Now", text: "Forward deployed engineer at Eggsplain, in Stockholm" },
    { name: "Before", text: "AI and backend engineer at Substorm, sales team leader at Face2face" },
    { name: "Studied", text: "Machine learning and Python at Nackademin, economics at Södertörn University" },
    { name: "Speaks", text: "Swedish, Persian and English" },
  ],

  allTitle: "Every project, in one list",
  allText: "The same projects as in the sky above. Choose one to read what I did.",
  teamWork: "Team work",
  hackathon: {
    title: "AgentCofounder AI Hackathon",
    when: "2026",
    text: "With Stockholm AI. I worked on an AI agent that turns an idea for a startup into an app you can run: it writes the plan, writes the code and checks that it works. My focus was to make it use fewer tokens.",
  },
  toTesting: "How I test a search",
  toBuilt: "How this site was built",
  toCode: "My code on GitHub",
};

/** Without phone number, private email and names of clients. Keep it that way in a new version. */
export const cv = "/Alisina-Faramarzi-CV.pdf";
