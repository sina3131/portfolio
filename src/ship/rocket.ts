import { Group } from "three";
import type { Paints } from "./paint";
import { around, bar, box, sharp, turned, type Point } from "./shapes";
import { createWorkbench } from "./workbench";

/** The nose of a rocket: the curve that lets it cut through air with the least push. */
const nose = (from: number, length: number, radius: number): [number, number][] =>
  Array.from({ length: 16 }, (_, i) => {
    const share = 1 - i / 15;
    // The Von Kármán curve.
    const angle = Math.acos(1 - 2 * share);
    return [from + length * (1 - share), (radius / Math.sqrt(Math.PI)) * Math.sqrt(Math.max(0, angle - Math.sin(2 * angle) / 2))];
  });

/** A rocket that carries cargo, about 4 long. It points along the y axis, and its flame starts at y = 0. */
export function createRocket(paints: Paints) {
  const { add, build } = createWorkbench();
  const { white, stripe, steel, dark, copper, black, silver, grey, warm, bright } = paints;
  add(steel, turned([[0.55, 0.42], [2.1, 0.42]], "y", 40));
  for (const y of [0.55, 0.95, 1.35, 1.75, 2.1]) add(grey, turned(sharp([[y - 0.012, 0.42], [y - 0.012, 0.432], [y + 0.012, 0.432], [y + 0.012, 0.42]]), "y", 40));
  add(dark, turned(sharp([[0.32, 0.36], [0.36, 0.44], [0.55, 0.44]]), "y", 40));
  add(dark, turned(sharp([[2.1, 0.425], [2.32, 0.425]]), "y", 40));
  add(white, turned([[2.32, 0.42], [2.95, 0.42], ...nose(2.95, 1.05, 0.42)], "y", 40));
  add(stripe, turned(sharp([[2.5, 0.422], [2.5, 0.427], [2.62, 0.427], [2.62, 0.422]]), "y", 40));
  // Windows, a door for cargo, and a pipe on the outside.
  for (const { angle, i } of around(8)) {
    if (i > 2) continue;
    const turn: Point = [0, angle, 0];
    add(steel, turned(sharp([[0, 0.075], [0.02, 0.075], [0.02, 0.055]]), "y", 20).rotateX(Math.PI / 2).translate(0, 2.82, 0.41), { turn });
    add(i === 1 ? black : warm, turned([[0.012, 0.056], [0.013, 0]], "y", 20).rotateX(Math.PI / 2).translate(0, 2.82, 0.41), { turn });
  }
  add(silver, bar([-0.42, 0.6, 0.12], [-0.42, 2.28, 0.12], 0.028, 10));
  // Fins, and legs that are folded along the body.
  for (const { angle } of around(4, Math.PI / 4)) {
    const turn: Point = [0, angle, 0];
    add(dark, box(0.03, 0.62, 0.4, 0.012).rotateX(0.35).translate(0, 0.66, 0.56), { turn });
    add(dark, box(0.024, 0.2, 0.26, 0.01).translate(0, 2.2, 0.52), { turn });
    add(grey, box(0.1, 0.7, 0.05, 0.02).translate(0, 0.78, 0.435).rotateY(0.6), { turn });
  }
  for (const { y, z } of [{ y: 0, z: 0 }, ...around(6)]) {
    add(copper, turned([[0.34, 0.04], [0.3, 0.05], [0.2, 0.085], [0.06, 0.105]], "y", 20), { at: [y * 0.24, 0, z * 0.24] });
    add(steel, turned([[0.06, 0.112], [0.2, 0.092], [0.32, 0.055]], "y", 20), { at: [y * 0.24, 0, z * 0.24] });
  }
  add(bright, box(0.03, 0.03, 0.03, 0.01), { at: [0, 2.45, 0.43] });
  const root = new Group();
  root.add(build().solid);
  return root;
}

/** A lander for the last kilometres to Mars, about 1.6 tall, with its legs out. */
export function createLander(paints: Paints) {
  const { add, build } = createWorkbench();
  const { white, dark, steel, gold, copper, glass, warm, silver, black, stripe } = paints;
  add(gold, turned(sharp([[0.42, 0.5], [0.42, 0.72], [0.78, 0.72], [0.78, 0.5]]), "y", 8));
  add(white, turned([[0.78, 0.52], [0.84, 0.56], [1.12, 0.5], [1.42, 0.3], [1.5, 0.2]], "y", 40));
  add(stripe, turned([[0.95, 0.549], [1.0, 0.54]], "y", 40));
  add(dark, turned(sharp([[1.5, 0.2], [1.6, 0.2], [1.6, 0]]), "y", 24));
  for (const { y, z, angle } of around(4, Math.PI / 4)) {
    add(steel, bar([y * 0.62, 0.72, z * 0.62], [y * 1.12, 0.06, z * 1.12], 0.03, 10));
    add(steel, bar([y * 0.6, 0.44, z * 0.6], [y * 1.02, 0.2, z * 1.02], 0.018, 8));
    add(silver, turned(sharp([[0, 0.14], [0.02, 0.15], [0.05, 0.06]]), "y", 24), { at: [y * 1.13, 0.02, z * 1.13] });
    add(silver, turned([[0, 0.13], [0.16, 0.18], [0.34, 0.13], [0.36, 0]], "y", 20), { at: [y * 0.5, 0.42, z * 0.5] });
    add(glass, box(0.2, 0.14, 0.03, 0.01).rotateX(-0.45).translate(0, 1.2, 0.485), { turn: [0, angle + 0.78, 0] });
  }
  add(warm, box(0.13, 0.01, 0.03).rotateX(-0.45).translate(0, 1.2, 0.5), { turn: [0, 0.0, 0] });
  add(copper, turned([[0.4, 0.07], [0.3, 0.1], [0.1, 0.21]], "y", 28));
  add(black, bar([0.2, 1.55, 0], [0.24, 1.95, 0], 0.008, 6));
  const root = new Group();
  root.add(build().solid);
  return root;
}

/** A relay station: it passes messages on, and is closer than the Earth. */
export function createRelay(paints: Paints) {
  const { add, build } = createWorkbench();
  const { gold, solar, white, steel, dark, grey, red } = paints;
  add(gold, box(0.7, 0.8, 0.6, 0.04));
  add(dark, box(0.74, 0.12, 0.64, 0.02), { at: [0, -0.3, 0] });
  for (const side of [1, -1]) {
    add(steel, bar([side * 0.35, 0, 0], [side * 0.75, 0, 0], 0.03));
    for (let i = 0; i < 3; i++) {
      add(solar, box(0.66, 0.8, 0.02), { at: [side * (1.1 + i * 0.7), 0, 0.01] });
      add(grey, box(0.68, 0.82, 0.015), { at: [side * (1.1 + i * 0.7), 0, -0.005] });
    }
  }
  const bowl: [number, number][] = Array.from({ length: 9 }, (_, i) => [((i / 8) * 0.42) ** 2 * 0.8, 0.03 + (i / 8) * 0.42]);
  add(white, turned(bowl, "y", 36), { at: [0, 0.5, 0] });
  add(grey, turned(bowl.map(([y, radius]) => [y - 0.02, radius] as [number, number]).toReversed(), "y", 36), { at: [0, 0.5, 0] });
  add(steel, bar([0, 0.4, 0], [0, 0.92, 0], 0.016));
  add(red, box(0.05, 0.05, 0.05, 0.02), { at: [0, 0.94, 0] });
  const root = new Group();
  root.add(build().solid);
  return root;
}
