import { expect, test } from "vitest";
import { createGalaxy, createRings } from "@/space/sky";
import { createStars } from "@/space/stars";
import { Vector3 } from "three";

test("the sky is full of small stars, with a few big ones", () => {
  const stars = createStars();
  const big = stars.filter(({ size }) => size > 10);
  expect(stars.length).toBeGreaterThan(5000);
  expect(big.length).toBeGreaterThan(20);
  expect(big.length).toBeLessThan(stars.length / 20);
  for (const { place } of stars) expect(place.length()).toBeCloseTo(60, 3);
});

test("a galaxy is a flat disc", () => {
  for (const { place } of createGalaxy(5, 2, "#ffffff")) {
    expect(Math.hypot(place.x, place.z)).toBeLessThanOrEqual(5.001);
    expect(Math.abs(place.y)).toBeLessThan(0.5);
  }
});

test("rings go around a planet, and not through it", () => {
  const rings = createRings({ at: new Vector3(0, 0, -40), radius: 2, land: "#000000", light: "#ffffff", hasRings: true });
  expect(rings.length).toBeGreaterThan(2000);
  for (const { place } of rings) expect(place.length()).toBeGreaterThan(2.8);
});
