import type { Part } from "@/content/linkedin-assist";
import type { PlaceName } from "@/content/stage";

/** What the page tells the 3D world. The page works without the world, and the world never tells the page what to do. */
export type News =
  /** The visitor chose an answer in a step of the mission. */
  | { kind: "choice"; isRight: boolean }
  /** Where the brain runs, in step 3. */
  | { kind: "place"; name: PlaceName }
  /** How the ship searched, in step 4. */
  | { kind: "search" }
  /** Is the assistant ready for the launch, in step 5? */
  | { kind: "repair"; isReady: boolean }
  /** The parts of LinkedIn Assist that work at the moment. */
  | { kind: "work"; parts: Part[] }
  /** The step in the flight report that the visitor points at. */
  | { kind: "point"; step: number | null }
  /** Somebody asked Alisina something. */
  | { kind: "question" };

const listeners = new Set<(news: News) => void>();
/** The world starts later than the page, so it gets the last news of every kind when it wakes up. */
const latest = new Map<News["kind"], News>();
/** These say how things are. The others happen once, so nobody needs to hear them later. */
const lasting: News["kind"][] = ["place", "work", "repair"];

export function tell(news: News) {
  if (lasting.includes(news.kind)) latest.set(news.kind, news);
  for (const listener of listeners) listener(news);
}

export function listen(listener: (news: News) => void) {
  latest.forEach(listener);
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
