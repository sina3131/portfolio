import { expect, test } from "vitest";
import { findLowest, groundAt } from "@/playground/landscape";
import { toStage } from "@/playground/stage";

const box = { width: 900, height: 600 };

test("what is close looks bigger and lower than what is far away", () => {
  const [near, far] = [toStage(box, 0, 0, -1, 0), toStage(box, 0, 0, 1, 0)];
  expect(near.zoom).toBeGreaterThan(far.zoom);
  expect(near.y).toBeGreaterThan(far.y);
});

test("a hill looks higher than the ground, from every side", () => {
  for (let turn = 0; turn < 6; turn++) {
    expect(toStage(box, turn, 0.3, 0.2, 0.5).y).toBeLessThan(toStage(box, turn, 0.3, 0.2, 0).y);
  }
});

test("the ribbon lights the ground below it, and not the far side of the map", () => {
  const lowest = findLowest(0.6);
  const below = groundAt(lowest.x, lowest.y, 0.6, lowest);
  const away = groundAt(-1, 1, 0.6, lowest);
  expect(below.lit).toBeGreaterThan(away.lit + 0.2);
});
