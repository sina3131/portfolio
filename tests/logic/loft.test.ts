import { Vector3 } from "three";
import { expect, test } from "vitest";
import { loft } from "@/about/loft";

const edge = Array.from({ length: 24 }, (_, i) => {
  const angle = (i / 24) * Math.PI * -2;
  return new Vector3(Math.sin(angle) * -0.5, Math.cos(angle) * 0.5, 1);
});
const middle = new Vector3(0, 1, 0);

function pointsOf(shape: ReturnType<typeof loft>) {
  const places = shape.getAttribute("position");
  return Array.from({ length: places.count }, (_, i) => new Vector3().fromBufferAttribute(places, i).sub(middle));
}

test("a hood starts at the edge of the face, and gets its own size further back", () => {
  const points = pointsOf(loft(edge, () => 2, { middle, settle: 0.3, rings: 10 }));
  expect(points[0].distanceTo(edge[0])).toBeLessThan(1e-6);
  expect(points[10].length()).toBeCloseTo(2);
  // The last ring is at the back of the head.
  expect(points[10].z).toBeCloseTo(-2);
});

test("a window fills the opening in front", () => {
  const points = pointsOf(loft(edge, () => 2, { middle, rings: 10, isWindow: true }));
  expect(points[10].z).toBeCloseTo(2);
  expect(Math.min(...points.map(({ z }) => z))).toBeGreaterThan(1.7);
});

test("both look outwards, so that light falls on the right side", () => {
  for (const isWindow of [false, true]) {
    const shape = loft(edge, () => 2, { middle, rings: 10, isWindow });
    const normals = shape.getAttribute("normal");
    const points = pointsOf(shape);
    expect(new Vector3().fromBufferAttribute(normals, 5).dot(points[5])).toBeGreaterThan(0);
  }
});
