import type { SearchMode } from "@/search/search";

/** What a scene must contain. If a part is missing, `npm run typecheck` says which one. */
export type Scene = {
  name: string;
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
    /** A short aside from Alisina, without quotation marks. */
    note: string;
  };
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
  modes: { mode: SearchMode; label: string; karin: string; remark?: string }[];
};

export type StepsView = { kind: "steps"; steps: Step[]; conclusion?: string };

export type Step = {
  text: string;
  /** Shown bigger and brighter than the others. */
  important?: boolean;
};

export type RouteView = {
  kind: "route";
  question: string;
  places: {
    name: string;
    staysInside: boolean;
    remark: string;
    facts: { label: string; value: string }[];
  }[];
};

export type PipelineView = { kind: "pipeline"; steps: Step[]; invitation: string };

export type RepairView = { kind: "repair"; invitation: string; customer: string };

export type SystemView = {
  kind: "system";
  parts: { name: string; job: string; scene: number }[];
  shortcomingsTitle: string;
  shortcomings: string[];
};
