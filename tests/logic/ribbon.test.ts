import { describe, expect, test } from "vitest";
import { createTones, placePiece, sliceRibbon } from "@/playground/ribbon";

describe("the red ribbon", () => {
  test("has no end: after one turn you are at the same place, on the other side", () => {
    const start = placePiece({ around: 0, across: 1, noise: 0 }, 1234, 0.5);
    const end = placePiece({ around: Math.PI * 2, across: -1, noise: 0 }, 1234, 0.5);
    expect(end.x).toBeCloseTo(start.x);
    expect(end.y).toBeCloseTo(start.y);
    expect(end.near).toBeCloseTo(start.near);
  });

  test("is drawn from the back to the front", () => {
    const distances = sliceRibbon(500, 0.5).map(({ near }) => near);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  test("has no hard line in the light, not even where it closes", () => {
    const slices = sliceRibbon(3200, 0.6).sort((a, b) => a.around - b.around);
    const jumps = slices.map(({ light }, i) => Math.abs(light - slices.at(i - 1)!.light));
    expect(Math.max(...jumps)).toBeLessThan(0.08);
  });

  test("goes from the dark colour to the bright one", () => {
    const tones = createTones(["#860a02", " #ff2413", "#ff6350"]);
    expect(tones[0]).toBe("rgb(134 10 2)");
    expect(tones.at(-1)).toBe("rgb(255 99 80)");
  });
});
