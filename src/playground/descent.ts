import { dropWalker, findLowest, isNear, takeStep } from "./landscape";
import type { DescentSettings, Point, Walker } from "./landscape";

const walkerCount = 42;
const stepsPerSecond = 14;
const longestWalk = 260;
/** How long the result stays before new walkers are dropped. */
const restTime = 2600;

export type DescentNews = { found: number; stuck: number; lost: number; total: number };

/** A group of walkers that all look for the lowest place, and start again when they are done. */
export function createDescent(settings: DescentSettings) {
  let walkers: Walker[] = [];
  let lowest: Point = findLowest(settings.hills);
  let sinceStep = 0;
  let steps = 0;
  let resting = 0;

  function dropAll() {
    steps = resting = 0;
    // Spread evenly over a circle, like the seeds of a sunflower, with a little chance.
    walkers = Array.from({ length: walkerCount }, (_, i) => {
      const angle = i * 2.39996 + Math.random() * 0.5;
      const distance = 0.98 * Math.sqrt((i + 0.6) / walkerCount);
      return dropWalker(Math.cos(angle) * distance, Math.sin(angle) * distance);
    });
  }

  function stepAll() {
    steps++;
    for (const walker of walkers) takeStep(walker, settings);
  }

  const isDone = () => steps > longestWalk || walkers.every(({ state }) => state !== "walking");
  dropAll();

  return {
    get walkers() {
      return walkers;
    },
    get lowest() {
      return lowest;
    },
    /** How far we are between two steps, from 0 to 1. */
    get between() {
      return isDone() ? 1 : sinceStep;
    },
    change(next: DescentSettings) {
      if (next.hills !== settings.hills) lowest = findLowest(next.hills);
      settings = next;
      dropAll();
    },
    dropAt({ x, y }: Point) {
      if (Math.hypot(x, y) > 1.15) return;
      if (isDone()) steps = resting = 0;
      walkers = [...walkers.slice(1), dropWalker(x, y)];
    },
    move(milliseconds: number) {
      if (isDone()) {
        resting += milliseconds;
        if (resting > restTime) dropAll();
        return;
      }
      sinceStep += (milliseconds / 1000) * stepsPerSecond;
      for (; sinceStep >= 1; sinceStep--) stepAll();
    },
    /** Walks to the end at once, for people who don't want motion. */
    finish() {
      while (!isDone()) stepAll();
    },
    news(): DescentNews {
      const lost = walkers.filter(({ state }) => state === "lost").length;
      const calm = walkers.filter(({ state }) => state === "resting");
      const found = calm.filter((walker) => isNear(walker, lowest)).length;
      return { found, lost, stuck: calm.length - found, total: walkers.length };
    },
  };
}
