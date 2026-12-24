/** The five repairs in scene 5. */
export const repairs = [
  { id: "removeOld", label: "Remove the old price list, and give every document an owner and a date." },
  { id: "newestWins", label: "Let newer documents win over older ones." },
  { id: "showSource", label: "Show the source and date with every answer." },
  { id: "admitDoubt", label: "When sources disagree, say “I don’t know, ask Karin”." },
  { id: "runTest", label: "Add this question to a test that runs before every change." },
] as const;

export type Repair = (typeof repairs)[number]["id"];

const oldList = { days: "five", source: "Price list, 2024" };
const newList = { days: "three", source: "Price list, 2026" };

/** What the assistant answers, and what the test says about it, with these repairs turned on. */
export function askAssistant(on: ReadonlySet<Repair>) {
  let found = on.has("removeOld") ? [newList] : [oldList, newList];
  if (on.has("newestWins")) found = [newList];

  const isUnsure = found.length > 1 && on.has("admitDoubt");
  // Without a rule, the assistant takes what it finds first. Here that is the old list.
  const used = found[0];
  const isCorrect = !isUnsure && used === newList;

  return {
    answer: isUnsure ? "I don’t know. Ask Karin." : `You have ${used.days} free days.`,
    source: on.has("showSource") && !isUnsure ? used.source : null,
    test: on.has("runTest") ? (isCorrect ? "passed" : "failed") : null,
    isCorrect,
    isUnsure,
  } as const;
}
