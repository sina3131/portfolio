export type Part = "extension" | "web" | "api" | "jobs" | "memory" | "ai" | "model";

export const partNames: Record<Part, string> = {
  extension: "Extension",
  web: "Web app",
  api: "API",
  jobs: "Jobs",
  memory: "Memory",
  ai: "AI service",
  model: "Model",
};

export const linkedInAssist = {
  name: "LinkedIn Assist",
  surface: {
    title: "LinkedIn Assist",
    description:
      "An assistant that drafts LinkedIn comments and posts in your own voice. Designed and built by Alisina Faramarzi.",
    status: "My own project. Tested in beta and working. It is not live yet, and I am still building it.",
    opening: "An assistant that drafts comments and posts in your own voice.",
    text: [
      "Getting a model to write is easy. Getting it to sound like one person, and not like everyone else, is the hard part.",
      "You choose a post and get a draft. Then you decide what happens to it: edit, skip or publish.",
    ],
    check: {
      title: "Does this sound like a person?",
      text: "I wrote a filter for the phrases that make a comment sound like nobody. Change the comment and watch what it finds.",
      post: "We cut onboarding from five days to two. We had no new tool. We wrote down what new people asked, and answered it once.",
      comment:
        "Great post! Truly inspiring. In today’s fast-paced world, onboarding is a real game-changer. We did the same last spring, and half of the questions were about where to find things.",
      honest:
        "The word lists come from the project. The current version keeps drafts short in another way, so there the filter is turned off.",
    },
  },
  underneath: {
    title: "What happens when you ask for a comment",
    description:
      "The parts of LinkedIn Assist, the path of one comment through them, and the decisions behind it.",
    flowQuestion: "Follow one comment",
    flow: [
      {
        name: "Ask",
        parts: ["extension", "api"],
        text: "You click on a post. The browser extension sends its text to the API, which checks who you are.",
      },
      {
        name: "Queue",
        parts: ["api", "jobs"],
        text: "A good draft can take longer than a web request may last. So the API writes down a job in Redis and answers at once with its number.",
      },
      {
        name: "Remember",
        parts: ["api", "memory"],
        text: "The API loads what it has learned about your writing, and up to five of your earlier texts that are closest to this post.",
      },
      {
        name: "Write",
        parts: ["api", "ai", "model"],
        text: "The AI service reads the post, thinks from your point of view, finds three angles, picks one, writes and judges the result. If any score is below 8 out of 10, it writes again.",
      },
      {
        name: "Wait",
        parts: ["extension", "api", "jobs"],
        text: "Meanwhile, the extension asks about the job by its number and shows how far it has come.",
      },
      {
        name: "Learn",
        parts: ["extension", "api", "memory"],
        text: "You edit, skip or publish. Each choice changes your profile a little. A draft you edited counts more than one you took as it was.",
      },
    ] satisfies { name: string; parts: Part[]; text: string }[],
    learn: {
      title: "See it learn",
      text: "This is how the project updates two of the numbers in your profile. Write a comment and publish it a few times.",
      comment: "We tried this too. It worked. What did you do about the people who never ask?",
    },
    decisionsTitle: "What I chose, and what it costs",
    decisions: [
      {
        choice: "An open model first.",
        cost: "Drafts are written by an open model through Ollama. One setting switches to another provider. The price is that I have to run the model myself.",
      },
      {
        choice: "Three modes instead of one.",
        cost: "The full process asks the model six or seven times, and a quick comment only once. The user chooses between better and faster.",
      },
      {
        choice: "A profile, not a trained model.",
        cost: "What it knows about you is a short list of numbers, phrases and earlier texts. It learns less than training would, but anyone can read it, explain it and start over.",
      },
      {
        choice: "The AI in its own service.",
        cost: "It can be slow or restart without taking login and history with it. The price is one more part to run and watch.",
      },
    ],
    openTitle: "What is still not good enough",
    open: [
      "The model that judges a draft is the same one that wrote it. That makes it a kind judge.",
      "No automatic test tells me whether a change makes the drafts better or worse.",
    ],
    builtWith: "Built with TypeScript, React, Next.js, Python, FastAPI, PostgreSQL, Redis, Docker and Ollama.",
  },
};
