import type { BodyName } from "@/space/bodies";
import type { ObjectName } from "@/space/objects";

export type Project = {
  /** Its part of the address. */
  id: string;
  title: string;
  /** One line, for the list of projects. */
  short: string;
  /** What the project was. */
  about: string;
  /** True when a team built it, and Alisina was one of them. The text must never say that Alisina built it alone. */
  isTeamWork?: boolean;
  /** What Alisina did, or worked on in the team. */
  did: string[];
  tools: string[];
  /** The thing that stands for it in the 3D space, and what it shows. */
  form: ObjectName;
  shows: string;
};

export type Company = {
  id: string;
  name: string;
  when: string;
  role: string;
  about: string;
  /** The object in the sky that stands for it, and why. */
  body: BodyName;
  shows: string;
  projects: Project[];
  /** Tools that belong to the job, but not to one project. */
  moreTools: string[];
};

/**
 * Everything here comes from the CV. Clients are described but never named: only the employers are.
 * The newest company is first.
 */
export const companies: Company[] = [
  {
    id: "eggsplain",
    name: "Eggsplain",
    when: "2026 to now",
    role: "Forward Deployed Engineer",
    about:
      "A Swedish company that builds private AI infrastructure, so that organisations can run AI models and agents on their own machines.",
    body: "egg",
    shows: "The Egg Nebula: a star that keeps its light inside a shell. Like AI that never leaves the building.",
    projects: [
      {
        id: "ad-platform",
        title: "An ad platform from scratch",
        short: "Campaigns that advertisers run themselves",
        about:
          "A client wanted a platform where advertisers create, run and improve their own campaigns. It had to be simple to use, and the ads had to fit the person who sees them.",
        did: [
          "I build both the frontend and the backend, in Next.js and TypeScript.",
          "I worked on the targeting. It uses context, such as location, to choose a more relevant ad.",
          "I work closely with the client and the team, and turn what the business needs into technical solutions.",
          "I packed the platform in Docker for Eggsplain’s own infrastructure, and automated tests and delivery with GitHub Actions.",
        ],
        tools: ["Next.js", "TypeScript", "React", "Node.js", "Supabase", "Prisma", "PostgreSQL", "Docker", "GitHub Actions"],
        form: "panels",
        shows: "Many ad spaces, and the one that fits.",
      },
      {
        id: "ai-workflow",
        title: "AI that helps us build",
        short: "Coding with models on our own machines",
        about:
          "AI can speed up software development, but not everybody wants to send their code to somebody else’s cloud. This workflow uses models that run on Eggsplain’s own infrastructure.",
        did: [
          "I connect locally hosted models to the way we develop software.",
          "The models help with implementation, so that we get from idea to working code faster.",
          "All the AI work stays inside Eggsplain’s own infrastructure.",
        ],
        tools: ["Agents", "Agentic workflows", "Local models", "Cursor", "Git"],
        form: "loop",
        shows: "Plan, build, check, and around again.",
      },
    ],
    moreTools: ["SQL", "CI/CD", "GitHub", "Agile", "Scrum"],
  },
  {
    id: "substorm",
    name: "Substorm",
    when: "2023 to 2026",
    role: "AI Engineer and Backend Engineer",
    about:
      "A Swedish deep-tech company that turns AI and computer vision into products for industry and business-critical work.",
    body: "storm",
    shows: "A planet in a substorm: the moment when the northern lights flare up.",
    projects: [
      {
        id: "quality-checks",
        title: "Quality checks with cameras",
        short: "Finding defects on the factory line",
        about:
          "Checking products by eye is tiring, and two people don’t always see the same thing. I was part of a team at Substorm that automated visual quality checks in manufacturing with computer vision.",
        isTeamWork: true,
        did: [
          "I worked on the backend in Python and FastAPI, and on connecting the cameras to the platform.",
          "I helped develop the pipelines that prepare and analyse images from live video on the factory line.",
          "I worked with SAM2, which separates objects in the image, and with fine-tuning YOLO models to find defects.",
          "Together we adapted the detection to each customer, and deployed it both in the cloud and on-prem.",
        ],
        tools: ["Python", "FastAPI", "OpenCV", "SAM2", "YOLO", "CNN", "Docker", "CI/CD", "On-prem", "Edge AI"],
        form: "parts",
        shows: "A line of parts, and the one with a defect.",
      },
      {
        id: "sensitive-documents",
        title: "Protecting sensitive documents",
        short: "Finding and hiding personal data",
        about:
          "Clients in the public sector have documents full of names and personal identity numbers. They needed a service that hides them, and that fits into the systems they already have. I was part of the team that developed it.",
        isTeamWork: true,
        did: [
          "I worked on the backend, with Python, FastAPI, PostgreSQL and gRPC.",
          "I helped develop the pipeline that takes text out of files, finds what is sensitive and hides it in the original document.",
          "The service combines models that recognise names, regular expressions and language models.",
          "I took part in deploying it in the clients’ own environments, and in turning each client’s needs into requirements.",
        ],
        tools: ["Python", "FastAPI", "PostgreSQL", "gRPC", "NER", "Regex", "LLM", "Docker", "On-prem"],
        form: "page",
        shows: "A page of text, and the words that must not get out.",
      },
      {
        id: "cv-matching",
        title: "Matching people and jobs",
        short: "Search that understands a CV",
        about:
          "Searching CVs by keyword is slow, and it misses good people who describe the same skill in other words. I was part of a team that built matching that understands the meaning.",
        isTeamWork: true,
        did: [
          "I worked on the matching, with Python, LangChain and models from Hugging Face. You describe who you need, and it recommends people.",
          "I researched how different embedding models change the quality of the search.",
          "The matching cut the time spent on finding candidates, and later it became part of a bigger solution for a customer.",
          "For that customer, I also worked on AI that turns a rough description into a structured job ad.",
        ],
        tools: ["Python", "RAG", "LangChain", "Hugging Face", "Embeddings", "Chroma", "FastAPI", "Azure"],
        form: "match",
        shows: "People and jobs, and the pair that fits.",
      },
      {
        id: "ask-the-database",
        title: "Asking a database in plain words",
        short: "Answers without knowing SQL",
        about:
          "A customer’s staff needed answers from their data, but only people who know SQL could get them. I built agents that let everybody ask in their own words.",
        did: [
          "I developed and customised agents with AutoGen. They understand the question, write the SQL and fetch the answer.",
          "I gave them tools, so that a model can work with the database and not only talk about it.",
          "I adapted the agents to the customer’s needs, together with their developers and stakeholders.",
        ],
        tools: ["Python", "AutoGen", "SQL agents", "Text-to-SQL", "PostgreSQL", "FastAPI", "Azure DevOps"],
        form: "database",
        shows: "Layers of data, and the row you asked for.",
      },
      {
        id: "small-model",
        title: "Teaching a small model SQL",
        short: "Fine-tuning Mistral",
        about:
          "Can a small, open model learn to translate a question into SQL? This was part of Substorm’s own research on language models.",
        did: [
          "I prepared the data, trained the model and measured how often its SQL was right.",
          "I fine-tuned Mistral with LoRA and QLoRA, which need much less computing power than full training.",
          "The model became clearly better at writing correct SQL. It ran locally with Ollama.",
        ],
        tools: ["Python", "Mistral", "LoRA", "QLoRA", "Ollama", "Hugging Face", "Pandas"],
        form: "layers",
        shows: "The layers of a model, and the few parts we train.",
      },
      {
        id: "live-voice",
        title: "Listening for incidents",
        short: "From live voice to an alert",
        about:
          "A client wanted to explore if incident reports could be automated. The idea was to listen to live voice communication and notice when something goes wrong.",
        did: [
          "I built a pipeline that turns live speech into text with OpenAI’s Whisper.",
          "Language models then read the text, judge its tone and flag possible incidents as they happen.",
          "It ran on AWS: Lambda for the processing, S3 for storage and EC2 for Whisper.",
        ],
        tools: ["Python", "Whisper", "Speech-to-text", "LLM", "AWS Lambda", "AWS S3", "AWS EC2"],
        form: "voice",
        shows: "A voice, and the moment that matters.",
      },
    ],
    moreTools: ["Pydantic", "SQLAlchemy", "Kubernetes", "Azure", "MLOps", "Linux", "NumPy", "Scikit-learn", "Git", "Agile", "Scrum"],
  },
  {
    id: "face2face",
    name: "Face2face",
    when: "2019 to 2021",
    role: "Sales Team Leader",
    about:
      "Face2face Design & Communication. Field sales across Sweden and Norway, with a new target every day. This is where I learned to listen first.",
    body: "faces",
    shows: "Two stars so close that they always show each other the same face, with gas flowing both ways.",
    projects: [
      {
        id: "sales",
        title: "More than 1,000 sales",
        short: "One conversation at a time",
        about: "Field sales means meeting people who did not ask you to come. You have a few seconds to understand what they need.",
        did: [
          "I closed more than 1,000 sales.",
          "I worked in the field, all over Sweden and Norway.",
          "I learned to ask, listen and explain. I use that in every meeting with a client today.",
        ],
        tools: ["Sales", "Communication", "Negotiation"],
        form: "sales",
        shows: "Exactly 1,000 pieces. One for each of the first 1,000 sales.",
      },
      {
        id: "days",
        title: "119 days in a row",
        short: "On target, every single day",
        about: "There was a sales target for every day. The hard part is not to reach it once, but to do it again tomorrow.",
        did: [
          "I reached the target 119 days in a row.",
          "That took discipline: every morning the count starts at zero again.",
        ],
        tools: ["Discipline", "Sales", "Customer relationships"],
        form: "days",
        shows: "119 bars. One for each day.",
      },
      {
        id: "team",
        title: "Leading a team",
        short: "Helping others reach their target",
        about: "As team leader, my own results were only one part. The whole team had to do well.",
        did: ["I led the sales team.", "I coached the people in it, so that they could perform better."],
        tools: ["Leadership", "Coaching", "Communication"],
        form: "team",
        shows: "A team, and the one who coaches.",
      },
    ],
    moreTools: [],
  },
];

export const experience = {
  title: "Experience",
  description: "Where Alisina Faramarzi has worked, as a space you can move through: companies, projects and tools.",
  opening: "Where I have worked",
  text: "Every world is a company. Choose one and fly in.",
  hintCompany: "Drag to look around. Choose a project to get closer.",
  chooseCompany: "Companies",
  chooseProject: "Projects",
  aboutTitle: "What it was",
  didTitle: "What I did",
  didTitleTeam: "My part in the team",
  toolsTitle: "What I built it with",
  toolsTitleTeam: "What we built it with",
  toolsTitlePeople: "What it took",
  allToolsTitle: "Everything I used here",
  showsTitle: "What you see:",
  toFrontPage: "Front page",
  toShort: "Short version",
  toCompanies: "All companies",
  next: "Next",
};

export const findCompany = (id: string | undefined) => companies.find((company) => company.id === id);
export const findProject = (company: Company | undefined, id: string | undefined) =>
  company?.projects.find((project) => project.id === id);

/** Every tool of a company once, without order. */
export const allTools = ({ projects, moreTools }: Company) => [
  ...new Set([...projects.flatMap(({ tools }) => tools), ...moreTools]),
];
