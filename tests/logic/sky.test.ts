import { expect, test } from "vitest";
import { placeStar } from "@/space/constellations";
import { placeMoon } from "@/space/sky";
import { starTint } from "@/universe/sky";

test("the middle of the Milky Way is straight ahead, and its north pole is up", () => {
  // Both places are the official ones, from 1958.
  const middle = placeStar([17.7611, -28.936]);
  expect(middle.z).toBeCloseTo(-1, 4);
  expect(placeStar([12.857, 27.128]).y).toBeCloseTo(1, 4);
});

test("hot stars are blue and cool stars are orange", () => {
  const [rigel, betelgeuse] = [starTint(-0.03), starTint(1.85)];
  expect(rigel.b).toBeGreaterThan(rigel.r);
  expect(betelgeuse.r).toBeGreaterThan(betelgeuse.b * 1.5);
});

test("after one turn of Ganymede, Io and Europa are back too", () => {
  for (const moon of [0, 1, 2]) expect(placeMoon(moon, 44).distanceTo(placeMoon(moon, 0))).toBeCloseTo(0);
  // Io is quicker than Europa: after a quarter of the time it is back alone.
  expect(placeMoon(0, 11).distanceTo(placeMoon(0, 0))).toBeCloseTo(0);
  expect(placeMoon(1, 11).distanceTo(placeMoon(1, 0))).toBeGreaterThan(1);
});
