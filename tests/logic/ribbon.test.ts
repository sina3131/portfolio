import { describe, expect, test } from "vitest";
import { createTones, placePiece, tileRibbon } from "@/playground/ribbon";

describe("the red ribbon", () => {
  test("has no end: after one turn you are at the same place, on the other side", () => {
    const start = placePiece({ around: 0, across: 1, noise: 0 }, 1234, 0.5);
    const end = placePiece({ around: Math.PI * 2, across: -1, noise: 0 }, 1234, 0.5);
    expect(end.x).toBeCloseTo(start.x);
    expect(end.y).toBeCloseTo(start.y);
    expect(end.near).toBeCloseTo(start.near);
  });

  test("is drawn from the back to the front", () => {
    const distances = tileRibbon(500, 0.5).map(({ near }) => near);
    expect(distances).toEqual([...distances].sort((a, b) => a - b));
  });

  test("has the same light where it closes as next to it", () => {
    const tiles = tileRibbon(3200, 0.6);
    const angles = [...new Set(tiles.map(({ around }) => around))].sort((a, b) => a - b);
    const brightest = angles.map((angle) =>
      Math.max(...tiles.filter(({ around }) => around === angle).map(({ light }) => light)),
    );
    const jumps = brightest.map((light, i) => Math.abs(light - brightest.at(i - 1)!));
    expect(Math.max(...jumps)).toBeLessThan(0.08);
  });

  test("goes from the dark colour to the bright one", () => {
    const tones = createTones(["#860a02", " #ff2413", "#ff6350"]);
    expect(tones[0]).toBe("rgb(134 10 2)");
    expect(tones.at(-1)).toBe("rgb(255 99 80)");
  });
});
