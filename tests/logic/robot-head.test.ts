import { expect, test } from "vitest";
import { Vector3 } from "three";
import { createHeadPlate, headAt } from "@/space/robot-head";

test("the head is the same on both sides", () => {
  for (const u of [0.3, 1.2, 2.6]) {
    const [left, right] = [headAt(-u, 6, 0.02), headAt(u, 6, 0.02)];
    expect(left.x).toBeCloseTo(-right.x);
    expect(left.z).toBeCloseTo(right.z);
  }
});

test("a plate looks out, lies on the head and has no broken points", () => {
  const { shape, spots } = createHeadPlate({ u: () => [0.4, 1.5], v: [4, 7], lift: 0.02 });
  const [places, ways] = [shape.getAttribute("position"), shape.getAttribute("normal")];
  expect(spots.count).toBe(places.count);
  for (let i = 0; i < places.count; i++) {
    const [at, way] = [places, ways].map((one) => new Vector3().fromBufferAttribute(one, i));
    expect(Number.isFinite(at.length())).toBe(true);
    const ground = headAt(spots.getX(i), spots.getY(i));
    expect(at.distanceTo(ground)).toBeLessThan(0.031);
    // The middle of the plate is the part that everybody sees.
    if (at.distanceTo(headAt(spots.getX(i), spots.getY(i), 0.02)) < 0.0001) expect(way.dot(at.setY(0))).toBeGreaterThan(0);
  }
});
