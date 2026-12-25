import { describe, expect, test } from "vitest";
import { getHandStep, roundTime, type Lessons } from "@/space/guide";

const play = (lessons: Lessons) =>
  Array.from({ length: Math.ceil(roundTime(lessons) * 60) }, (_, i) => getHandStep(i / 60, lessons));

describe("the hand that shows how the space works", () => {
  test("pulls to both sides, comes back, and then taps a shape", () => {
    const steps = play({ drag: true, choose: true });
    const pulls = steps.map(({ pull }) => pull);
    expect(Math.min(...pulls)).toBeCloseTo(-1, 1);
    expect(Math.max(...pulls)).toBeCloseTo(1, 1);
    const tap = steps.find(({ hasTapped }) => hasTapped)!;
    expect(tap).toMatchObject({ arrived: 1, strength: 1, isDown: true });
    expect(tap.pull).toBeCloseTo(0);
  });

  test("only shows what the visitor has not done yet", () => {
    expect(play({ drag: false, choose: true }).every(({ pull }) => pull === 0)).toBe(true);
    expect(play({ drag: true, choose: false }).some(({ hasTapped }) => hasTapped)).toBe(false);
  });

  test("moves without jumps, and rests at the end", () => {
    const steps = play({ drag: true, choose: true });
    steps.slice(1).forEach((step, i) => {
      expect(Math.abs(step.pull - steps[i].pull)).toBeLessThan(0.06);
      expect(Math.abs(step.strength - steps[i].strength)).toBeLessThan(0.06);
    });
    expect(steps.at(-1)!.strength).toBe(0);
  });
});
