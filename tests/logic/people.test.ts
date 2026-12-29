import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { readPeople } from "@/space/people";

const file = readFileSync("public/space/people.bin");
const people = readPeople(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer);

test("the file has two whole people", () => {
  expect(people).toHaveLength(2);
  for (const shape of people) {
    shape.computeBoundingBox();
    const { min, max } = shape.boundingBox!;
    // The other half is a mirror, so both sides are as wide.
    expect(min.x).toBeCloseTo(-max.x);
    expect(max.y).toBeGreaterThan(1.1);
    expect(max.z).toBeGreaterThan(0.9);
  }
});

test("every piece of the surface looks out", () => {
  for (const shape of people) {
    const [places, ways, corners] = [shape.getAttribute("position"), shape.getAttribute("way"), shape.getIndex()!];
    let wrong = 0;
    for (let i = 0; i < corners.count; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => corners.getX(i + k));
      const at = (n: number) => [places.getX(n), places.getY(n), places.getZ(n)];
      const [p, q, r] = [at(a), at(b), at(c)];
      const [u, v] = [q.map((one, k) => one - p[k]), r.map((one, k) => one - p[k])];
      const out = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      if (out[0] * ways.getX(a) + out[1] * ways.getY(a) + out[2] * ways.getZ(a) < 0) wrong++;
    }
    expect(wrong / (corners.count / 3)).toBeLessThan(0.02);
  }
});
