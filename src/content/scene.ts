/** What a scene must contain. If a part is missing, `npm run typecheck` says which one. */
export type Scene = {
  name: string;
  surface: {
    /** For search engines and shared links. It is not shown on the page. */
    description: string;
    time: string;
    opening: string;
    then: string;
    question: string;
    choices: Choice[];
  };
  underneath: {
    description: string;
    title: string;
    steps: Step[];
    conclusion: string;
    /** A short aside from Alisina, without quotation marks. */
    note: string;
  };
};

export type Choice = {
  label: string;
  result: string;
  /** The words on the button back. The choice that moves the story forward has none. */
  back?: string;
};

export type Step = {
  text: string;
  /** Shown bigger and brighter than the others. */
  important?: boolean;
};
