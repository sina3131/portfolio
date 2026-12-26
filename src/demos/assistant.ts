/** The five repairs in step 5. */
export const repairs = [
  { id: "removeOld", label: "Remove the old air manual, and give every document an owner and a date." },
  { id: "newestWins", label: "Let newer documents win over older ones." },
  { id: "showSource", label: "Show the source and date with every answer." },
  { id: "admitDoubt", label: "When sources disagree, say “I don’t know, ask Mira”." },
  { id: "runTest", label: "Add this question to a test that runs before every change." },
] as const;

export type Repair = (typeof repairs)[number]["id"];

const oldManual = { hours: "five", source: "Air manual, 2030" };
const newManual = { hours: "three", source: "Air manual, 2032" };

/** What the assistant answers, and what the test says about it, with these repairs turned on. */
export function askAssistant(on: ReadonlySet<Repair>) {
  let found = on.has("removeOld") ? [newManual] : [oldManual, newManual];
  if (on.has("newestWins")) found = [newManual];

  const isUnsure = found.length > 1 && on.has("admitDoubt");
  // Without a rule, the assistant takes what it finds first. Here that is the old manual.
  const used = found[0];
  const isCorrect = !isUnsure && used === newManual;

  return {
    answer: isUnsure ? "I don’t know. Ask Mira." : `You have ${used.hours} hours of air.`,
    source: on.has("showSource") && !isUnsure ? used.source : null,
    test: on.has("runTest") ? (isCorrect ? "passed" : "failed") : null,
    isCorrect,
    isUnsure,
  } as const;
}
