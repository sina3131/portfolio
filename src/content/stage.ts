import type { SearchMode } from "@/search/search";

/** What a step of the mission must contain. If a part is missing, `npm run typecheck` says which one. */
export type Stage = {
  name: string;
  /** What the right answer adds to the ship. */
  part: string;
  surface: {
    /** For search engines and shared links. It is not shown on the page. */
    description: string;
    time: string;
    opening: string;
    then?: string;
    /** What the visitor does here. */
    task: ChoicesTask | SortTask | SearchTask;
  };
  underneath: {
    description: string;
    title: string;
    /** What the visitor can take apart here. */
    view: StepsView | RouteView | PipelineView | RepairView | SystemView;
    /** What the same thing looks like in an ordinary company. */
    onEarth: string;
    /** A short aside from Alisina, without quotation marks. */
    note: string;
  };
  /** One line for the flight report: what a forward deployed engineer does in this step. */
  skill: { title: string; text: string };
  /** Where Alisina has done this for real. Only facts from the CV, and team work is called team work. */
  proof: { text: string; href: string; label: string };
};

export type ChoicesTask = { kind: "choices"; question: string; choices: Choice[] };

export type Choice = {
  label: string;
  result: string;
  /** The words on the button back. The choice that moves the story forward has none. */
  back?: string;
};

export type SortTask = {
  kind: "sort";
  question: string;
  answers: string[];
  problems: { text: string; best: string; why: string }[];
  tryAgain: string;
  /** Shown if the visitor gives the first answer to every problem. */
  sameForAll: string;
  allRight: string;
};

export type SearchTask = {
  kind: "search";
  question: string;
  modes: { mode: SearchMode; label: string; mira: string; remark?: string }[];
};

export type StepsView = { kind: "steps"; steps: Step[]; conclusion?: string };

export type Step = {
  text: string;
  /** Shown bigger and brighter than the others. */
  important?: boolean;
};

/** Where the brain can be. The 3D shows the way there. */
export type PlaceName = "Earth" | "Relay station" | "On board";

export type RouteView = {
  kind: "route";
  question: string;
  places: {
    name: PlaceName;
    /** What the same choice is called in an ordinary company. */
    onEarth: string;
    staysInside: boolean;
    remark: string;
    facts: { label: string; value: string }[];
  }[];
};

export type PipelineView = { kind: "pipeline"; steps: Step[]; invitation: string };

export type RepairView = { kind: "repair"; invitation: string; customer: string };

export type SystemView = {
  kind: "system";
  parts: { name: string; job: string; stage: number }[];
  shortcomingsTitle: string;
  shortcomings: string[];
};
