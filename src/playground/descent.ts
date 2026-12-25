import { dropWalker, findLowest, isNear, takeStep } from "./landscape";
import type { DescentSettings, Point, Walker } from "./landscape";

const runnerCount = 42;
const stepTime = 1000 / 26;
const longestWalk = 300;
export const FALL_TIME = 420;
const FADE_TIME = 500;

type Result = "found" | "stuck" | "lost" | "tired";

/** One dot on the map. When it is done it rests for a while, fades, and starts somewhere new. */
export type Runner = {
  walker: Walker;
  /** Milliseconds since it was dropped. Below zero it still waits for its turn. */
  age: number;
  sinceStep: number;
  /** How long it rests before it fades. */
  patience: number;
  rested: number;
  /** How the latest finished walk ended. */
  result: Result | null;
  isDone: boolean;
  /** True if the visitor dropped this one. */
  isYours: boolean;
};

export type DescentNews = { found: number; stuck: number; lost: number; total: number };

/** A steady flow of dots that all look for the lowest place. */
export function createDescent(settings: DescentSettings, onFound: () => void = () => {}) {
  let lowest: Point = findLowest(settings.hills);
  let runners: Runner[] = [];

  const createRunner = (place: Point, age: number, result: Result | null = null): Runner => ({
    walker: dropWalker(place.x, place.y),
    age,
    sinceStep: 0,
    patience: 300 + Math.random() * 1100,
    rested: 0,
    result,
    isDone: false,
    isYours: false,
  });

  /** Spread evenly over the map, like the seeds of a sunflower, with a little chance. */
  function somewhere(i: number): Point {
    const angle = i * 2.39996 + Math.random() * 0.6;
    const distance = 0.98 * Math.sqrt((i + 0.6) / runnerCount);
    return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance };
  }

  function dropAll() {
    runners = Array.from({ length: runnerCount }, (_, i) =>
      createRunner(somewhere(i), -Math.random() * 3200),
    );
  }

  function step(runner: Runner) {
    const { walker } = runner;
    takeStep(walker, settings);
    if (walker.state === "walking" && walker.trail.length < longestWalk) return;
    runner.isDone = true;
    if (walker.state === "lost") runner.result = "lost";
    else if (walker.state === "walking") runner.result = "tired";
    else if (isNear(walker, lowest)) {
      runner.result = "found";
      onFound();
    } else runner.result = "stuck";
  }

  dropAll();

  return {
    get runners() {
      return runners;
    },
    get lowest() {
      return lowest;
    },
    change(next: DescentSettings) {
      if (next.hills !== settings.hills) lowest = findLowest(next.hills);
      settings = next;
      dropAll();
    },
    dropAt(place: Point) {
      if (Math.hypot(place.x, place.y) > 1.15) return;
      // Yours takes the place of the one that has rested the longest.
      let oldest = 0;
      runners.forEach(({ rested }, i) => {
        if (rested > runners[oldest].rested) oldest = i;
      });
      runners[oldest] = { ...createRunner(place, 0, runners[oldest].result), isYours: true };
    },
    move(milliseconds: number) {
      runners.forEach((runner, i) => {
        runner.age += milliseconds;
        if (runner.age < FALL_TIME) return;
        if (runner.isDone) {
          runner.rested += milliseconds;
          if (runner.rested > runner.patience + FADE_TIME) {
            runners[i] = createRunner(somewhere(Math.random() * runnerCount), 0, runner.result);
          }
          return;
        }
        runner.sinceStep += milliseconds;
        for (; runner.sinceStep >= stepTime && !runner.isDone; runner.sinceStep -= stepTime) {
          step(runner);
        }
      });
    },
    /** Walks to the end at once, for people who don't want motion. */
    finish() {
      for (const runner of runners) {
        runner.age = FALL_TIME;
        while (!runner.isDone) step(runner);
      }
    },
    news(): DescentNews {
      const count = (result: Result) => runners.filter((runner) => runner.result === result).length;
      return {
        found: count("found"),
        stuck: count("stuck"),
        lost: count("lost"),
        total: runners.filter(({ result }) => result).length,
      };
    },
  };
}

/** How visible a dot is, from 0 to 1. */
export function strengthOf({ age, rested, patience }: Runner): number {
  if (age < 0) return 0;
  return Math.min(1, age / 200) * (1 - Math.min(1, Math.max(0, rested - patience) / FADE_TIME));
}

/**
 * Where a dot is right now. It walks in steps, but we show a soft curve through them. For that we
 * need to know the next step, so the dot on the screen is always one step behind.
 */
export function placeOf({ walker: { trail }, sinceStep, isDone }: Runner): Point {
  const last = trail.length - 1;
  if (last < 2 || isDone) return trail[Math.max(0, last)];
  const share = Math.min(1, sinceStep / stepTime);
  const [a, b, c, d] = [trail[Math.max(0, last - 3)], trail[last - 2], trail[last - 1], trail[last]];
  const curve = (p: number, q: number, r: number, s: number) =>
    q +
    0.5 * share * (r - p + share * (2 * p - 5 * q + 4 * r - s + share * (3 * (q - r) + s - p)));
  return { x: curve(a.x, b.x, c.x, d.x), y: curve(a.y, b.y, c.y, d.y) };
}
