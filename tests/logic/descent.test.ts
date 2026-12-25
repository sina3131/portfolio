import { describe, expect, test, vi } from "vitest";
import { createDescent, FALL_TIME, placeOf, strengthOf } from "@/playground/descent";

const settings = { step: 0.01, momentum: 0.88, hills: 0 };

describe("the flow of dots", () => {
  test("without hills every dot finds the goal, and tells about it", () => {
    const onFound = vi.fn();
    const descent = createDescent(settings, onFound);
    descent.finish();
    const { found, total } = descent.news();
    expect(total).toBe(descent.runners.length);
    expect(found).toBe(total);
    expect(onFound).toHaveBeenCalledTimes(total);
  });

  test("a dot glides, it never jumps between two pictures", () => {
    const descent = createDescent(settings);
    descent.dropAt({ x: -0.8, y: 0.5 });
    const yours = descent.runners.find(({ isYours }) => isYours)!;
    descent.move(FALL_TIME);
    let before = placeOf(yours);
    let longest = 0;
    for (let i = 0; i < 240 && !yours.isDone; i++) {
      descent.move(1000 / 60);
      const now = placeOf(yours);
      longest = Math.max(longest, Math.hypot(now.x - before.x, now.y - before.y));
      before = now;
    }
    expect(longest).toBeGreaterThan(0);
    expect(longest).toBeLessThan(0.08);
  });

  test("a dot that has rested fades and starts again somewhere else", () => {
    const descent = createDescent(settings);
    descent.finish();
    const first = descent.runners[0];
    expect(strengthOf(first)).toBe(1);
    descent.move(first.patience + 250);
    expect(strengthOf(first)).toBeLessThan(1);
    descent.move(1000);
    expect(descent.runners[0]).not.toBe(first);
  });
});
