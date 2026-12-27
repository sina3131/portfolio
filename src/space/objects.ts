import { Group, type Material } from "three";
import { createAstronaut, pointing, resting, thumbUp, waving, working } from "@/ship/astronaut";
import { createLuck, type Paints } from "@/ship/paint";
import { bar, ball, box, pipe, type Point, sharp, turned } from "@/ship/shapes";
import { createWorkbench } from "@/ship/workbench";

/**
 * Every project is a thing that somebody could have built, about 1.2 in radius. The metal and the
 * lamps are the same as on the ship. One part of it always shines like gold: what we were looking for.
 */
type Bench = ReturnType<typeof createWorkbench>;
type Maker = (paints: Paints, bench: Bench) => Group[] | void;

const TURN = Math.PI * 2;
const times = <T>(count: number, make: (i: number) => T) => Array.from({ length: count }, (_, i) => make(i));

/** One place for each of the first 1,000 sales, in a rising spiral. */
export const salesPlaces = (): Point[] =>
  times(1000, (i) => {
    const share = i / 999;
    const angle = share * TURN * 9;
    const radius = 1.15 - share * 0.85;
    return [Math.cos(angle) * radius, share * 2.1 - 1, Math.sin(angle) * radius];
  });

/** One bar for each of the 119 days: its angle, how far out it stands, and how tall it is. */
export const dayBars = () => times(119, (i) => ({ angle: (i / 119) * TURN * 2, far: 0.5 + (i / 118) * 0.62, tall: 0.22 + (i / 118) * 0.75 }));

const makers = {
  /** Ad spaces on a curved wall. One fits. */
  panels: ({ steel, dark, glass, ice, wire, found }, { add }) => {
    const luck = createLuck(3);
    for (let i = 0; i < 12; i++) {
      const [column, row, isFound] = [(i % 4) - 1.5, Math.floor(i / 4) - 1, i === 6];
      const angle = column * 0.44;
      const far = isFound ? 1.72 : 1.5;
      const on = (x: number, y: number, z: number): { at: Point; turn: Point } => ({
        at: [Math.sin(angle) * (far + z) + Math.cos(angle) * x, row * 0.6 + y, Math.cos(angle) * (far + z) - Math.sin(angle) * x - 1.15],
        turn: [0, angle, 0],
      });
      add(isFound ? steel : dark, box(0.6, 0.52, 0.06, 0.02), on(0, 0, 0));
      add(isFound ? found : glass, box(0.55, 0.47, 0.014, 0.005), on(0, 0, 0.032));
      if (isFound) continue;
      // Every screen shows something: a picture, and lines of text.
      const wide = 0.16 + luck() * 0.1;
      add(wire, box(wide, 0.2, 0.006), on(-0.23 + wide / 2, 0.08, 0.042));
      for (let line = 0; line < 3; line++) add(line ? wire : ice, box(0.12 + luck() * 0.3, 0.014, 0.006), on(-0.06, -0.09 - line * 0.045, 0.042));
      add(steel, bar([Math.sin(angle) * 1.47, row * 0.6 - 0.2, Math.cos(angle) * 1.47 - 1.15], [Math.sin(angle) * 1.3, row * 0.6 - 0.34, Math.cos(angle) * 1.3 - 1.15], 0.012));
    }
    for (const y of [-0.92, -0.3, 0.3, 0.92]) add(steel, pipe(times(13, (i): Point => [Math.sin((i / 6 - 1) * 0.92) * 1.42, y, Math.cos((i / 6 - 1) * 0.92) * 1.42 - 1.15]), 0.018, 48));
  },

  /** A band that goes around and comes back: plan, build, check, and around again. */
  loop: ({ white, dark, steel, line, found }, { add }) => {
    const count = 96;
    for (let i = 0; i < count; i++) {
      const around = (i / count) * TURN;
      const isFound = i > 7 && i < 13;
      // The band turns half around on its way, so its inside is also its outside.
      const place = { at: [Math.cos(around) * 0.98, Math.sin(around) * 0.98, 0] as Point, turn: [0, around * 0.5, around] as Point };
      const plate = (material: Material, wide: number, tall: number, deep: number, up = 0) => {
        const shape = box(wide, tall, deep, 0.008).translate(0, up, 0);
        // First around its own length, and then to its place on the ring.
        shape.rotateY(around * 1.5);
        add(material, shape, { at: place.at, turn: [0, 0, around] });
      };
      plate(i % 8 === 0 ? steel : i % 2 ? white : dark, 0.56, 0.058, 0.05);
      plate(isFound ? found : line, isFound ? 0.4 : 0.03, 0.062, 0.062);
      if (i % 8 === 0) for (const x of [-0.29, 0.29]) add(steel, ball(0.035, 12).translate(x, 0, 0).rotateY(around * 1.5), { at: place.at, turn: [0, 0, around] });
    }
  },

  /** Round parts on their way through a check. One has a scratch. */
  parts: ({ steel, dark, grey, line, ice, black, found }, { add }) => {
    add(dark, box(2.7, 0.07, 1.62, 0.02), { at: [0, -0.12, 0] });
    for (const z of [-0.83, 0.83]) {
      add(steel, box(2.76, 0.12, 0.05, 0.015), { at: [0, -0.1, z] });
      add(line, box(2.6, 0.014, 0.012), { at: [0, -0.06, z * 1.032] });
    }
    for (let i = 0; i < 15; i++) {
      const [x, z, isBad] = [((i % 5) - 2) * 0.52, (Math.floor(i / 5) - 1) * 0.52, i === 7];
      const up = isBad ? 0.42 : 0;
      add(steel, turned(sharp([[-0.06, 0.075], [-0.06, 0.215], [0, 0.215], [0.02, 0.15], [0.11, 0.13], [0.11, 0.075], [-0.06, 0.075]]), "y", 48), { at: [x, up, z] });
      for (let bolt = 0; bolt < 6; bolt++) {
        const angle = (bolt / 6) * TURN;
        add(black, turned(sharp([[0, 0], [0, 0.02], [0.012, 0.02], [0.012, 0]]), "y", 10), { at: [x + Math.cos(angle) * 0.182, up + 0.0, z + Math.sin(angle) * 0.182] });
      }
      if (!isBad) continue;
      add(found, box(0.2, 0.01, 0.018), { at: [x + 0.14, up + 0.006, z + 0.1], turn: [0, 0.7, 0] });
      add(found, turned(sharp([[-0.004, 0.27], [-0.004, 0.285], [0.004, 0.285], [0.004, 0.27], [-0.004, 0.27]]), "y", 64), { at: [x, up, z] });
    }
    // The camera on its arch, and the light that it needs.
    add(grey, pipe([[0, -0.08, -0.86], [0, 0.8, -0.8], [0, 1.02, -0.3], [0, 1.02, 0]], 0.035, 40, 12));
    add(dark, box(0.24, 0.24, 0.2, 0.03), { at: [0, 0.98, 0] });
    add(black, turned(sharp([[0, 0.08], [0.1, 0.08], [0.1, 0.06]]), "y", 28), { at: [0, 0.77, 0] });
    add(ice, turned(sharp([[0, 0.085], [0, 0.1], [0.012, 0.1], [0.012, 0.085], [0, 0.085]]), "y", 40), { at: [0, 0.77, 0] });
  },

  /** A few pages of text. The golden words are the sensitive ones. */
  page: ({ glass, steel, wire, ice, found }, { add }) => {
    const luck = createLuck(21);
    for (let layer = 0; layer < 3; layer++) {
      const [x, z] = [layer * 0.2 - 0.2, -layer * 0.34 + 0.3];
      add(glass, box(1.62, 2.16, 0.03, 0.012), { at: [x, 0, z] });
      for (const side of [-0.825, 0.825]) add(steel, box(0.022, 2.2, 0.05, 0.008), { at: [x + side, 0, z] });
      for (const side of [-1.09, 1.09]) add(steel, box(1.67, 0.022, 0.05, 0.008), { at: [x, side, z] });
      add(ice, box(0.62, 0.06, 0.008), { at: [x - 0.38, 0.92, z + 0.02] });
      for (let row = 0; row < 14; row++) {
        const end = row % 5 === 4 ? 0.1 : 0.68;
        for (let at = -0.69; at < end; ) {
          const wide = Math.min(0.08 + luck() * 0.22, end - at + 0.02);
          const isFound = layer === 0 && luck() < 0.15;
          add(isFound ? found : wire, box(wide, isFound ? 0.066 : 0.028, isFound ? 0.02 : 0.006), { at: [x + at + wide / 2, 0.74 - row * 0.122, z + 0.02] });
          at += wide + 0.045;
        }
      }
    }
  },

  /** People on one side, jobs on the other. One pair fits. */
  match: ({ silver, dark, steel, wire, line, found }, { add }) => {
    const luck = createLuck(5);
    const side = (x: number) =>
      times(12, (i): Point => {
        const far = 0.32 + 0.66 * Math.sqrt((i + 0.5) / 12);
        const angle = i * 2.4 + x;
        return [x + (luck() - 0.5) * 0.36, Math.cos(angle) * far, Math.sin(angle) * far];
      });
    const [people, jobs] = [side(-0.95), side(0.95)];
    people.forEach((at, i) => {
      const paint = i === 3 ? found : silver;
      add(paint, ball(0.075, 24), { at: [at[0], at[1] + 0.07, at[2]] });
      add(paint, turned([[-0.09, 0.1], [-0.05, 0.1], [-0.01, 0.06], [0, 0]], "y", 24), { at: [at[0], at[1] + 0.0, at[2]] });
    });
    jobs.forEach((at, i) => {
      add(i === 8 ? found : dark, box(0.21, 0.17, 0.1, 0.02), { at });
      add(steel, box(0.09, 0.03, 0.04, 0.008), { at: [at[0], at[1] + 0.1, at[2]] });
      if (i !== 8) add(line, box(0.212, 0.012, 0.102), { at });
    });
    people.forEach((from, i) => [1, 5].forEach((step) => add(wire, bar(from, jobs[(i * step + step) % 12], 0.0035, 5))));
    add(found, bar(people[3], jobs[8], 0.014, 10));
  },

  /** A database: round layers, and the one answer that lights up. */
  database: ({ steel, dark, white, line, found, black }, { add }) => {
    for (let layer = 0; layer < 5; layer++) {
      const y = (layer - 2) * 0.43;
      add(layer % 2 ? white : dark, turned(sharp([[-0.15, 0], [-0.15, 0.86], [-0.12, 0.9], [0.12, 0.9], [0.15, 0.86], [0.15, 0]]), "y", 96), { at: [0, y, 0] });
      add(steel, turned(sharp([[0.15, 0.7], [0.15, 0.78], [0.28, 0.78], [0.28, 0.7]]), "y", 64), { at: [0, y, 0] });
      for (let i = 0; i < 36; i++) {
        const angle = (i / 36) * TURN;
        const isFound = layer === 3 && i > 4 && i < 9;
        const place = { at: [Math.sin(angle) * 0.9, y, Math.cos(angle) * 0.9] as Point, turn: [0, angle, 0] as Point };
        add(isFound ? found : black, box(0.118, 0.13, 0.03, 0.006), place);
        if (!isFound && (i * 7 + layer * 3) % 5) add(line, box(0.05, 0.01, 0.034), { ...place, at: [place.at[0], y - 0.04, place.at[2]] });
      }
    }
    add(steel, turned(sharp([[-1.06, 0], [-1.06, 0.95], [-1.0, 0.95], [-1.0, 0]]), "y", 96));
    add(steel, turned(sharp([[1.0, 0], [1.02, 0.74], [1.06, 0.7], [1.08, 0]]), "y", 96));
  },

  /** The layers of a model. Only a few connections are trained. */
  layers: ({ silver, steel, wire, dark, line, found }, { add }) => {
    const nodes = [4, 6, 6, 3].map((count, layer) =>
      times(count, (i): Point => {
        const angle = (i / count) * TURN + layer * 0.5;
        return [(layer - 1.5) * 0.78, Math.cos(angle) * 0.7, Math.sin(angle) * 0.7];
      }),
    );
    nodes.forEach((layer) => {
      const x = layer[0][0];
      add(dark, turned(sharp([[-0.03, 0.655], [-0.03, 0.745], [0.03, 0.745], [0.03, 0.655], [-0.03, 0.655]]), "x", 72), { at: [x, 0, 0] });
      add(line, turned(sharp([[-0.006, 0.74], [-0.006, 0.752], [0.006, 0.752], [0.006, 0.74], [-0.006, 0.74]]), "x", 72), { at: [x, 0, 0] });
      layer.forEach((at) => {
        add(silver, ball(0.115, 28), { at });
        add(steel, turned(sharp([[-0.05, 0.1], [-0.05, 0.135], [0.05, 0.135], [0.05, 0.1]]), "x", 32), { at });
      });
    });
    nodes.slice(0, -1).forEach((from, layer) =>
      from.forEach((a, i) =>
        nodes[layer + 1].forEach((b, j) => {
          const isTrained = (i * 5 + j * 3 + layer) % 11 === 0;
          add(isTrained ? found : wire, bar(a, b, isTrained ? 0.013 : 0.004, isTrained ? 8 : 5));
        }),
      ),
    );
  },

  /** A voice that goes around. The loud moment shines. */
  voice: ({ silver, dark, steel, line, found }, { add }) => {
    for (let i = 0; i < 150; i++) {
      const angle = (i / 150) * TURN;
      const isLoud = Math.abs(i - 40) < 6;
      const high = 0.1 + 0.62 * Math.abs(Math.sin(i * 0.37) * Math.sin(i * 0.087)) + (isLoud ? 1.1 * Math.exp(-((i - 40) ** 2) / 14) : 0);
      add(isLoud ? found : silver, box(0.026, high, 0.05, 0.01), { at: [Math.sin(angle) * 1.1, 0, Math.cos(angle) * 1.1], turn: [0, angle, 0] });
    }
    for (const y of [-0.07, 0.07]) add(dark, turned(sharp([[y - 0.02, 1.03], [y - 0.02, 1.17], [y + 0.02, 1.17], [y + 0.02, 1.03], [y - 0.02, 1.03]]), "y", 120));
    add(line, turned(sharp([[-0.006, 1.168], [-0.006, 1.18], [0.006, 1.18], [0.006, 1.168]]), "y", 120));
    // The microphone in the middle, and the waves around it.
    add(steel, turned([[-0.2, 0], [-0.19, 0.1], [-0.08, 0.15], [0.12, 0.15], [0.25, 0.1], [0.3, 0]], "y", 40));
    add(dark, turned(sharp([[-0.03, 0.152], [-0.03, 0.166], [0.02, 0.166], [0.02, 0.152]]), "y", 40));
    add(steel, bar([0, -0.2, 0], [0, -0.52, 0], 0.03, 16));
    add(steel, turned(sharp([[-0.56, 0], [-0.56, 0.2], [-0.52, 0.18], [-0.52, 0]]), "y", 40));
  },

  /** Exactly 1,000 pieces in a rising spiral. */
  sales: ({ silver, white, dark, line, found }, { add }) => {
    salesPlaces().forEach((at, i) => {
      if (i === 999) add(found, ball(0.1, 28), { at: [at[0], at[1] + 0.08, at[2]] });
      else add(i % 100 === 99 ? line : i % 2 ? silver : white, box(0.04, 0.056, 0.04, 0), { at, turn: [0, i, 0] });
    });
    const rail = salesPlaces().filter((_, i) => i % 12 === 0).map(([x, y, z]): Point => [x, y - 0.04, z]);
    add(dark, pipe(rail, 0.014, 900, 6));
  },

  /** 119 bars, one for each day. */
  days: ({ silver, dark, steel, line, found }, { add }) => {
    dayBars().forEach(({ angle, far, tall }, i) => {
      const place = (y: number) => ({ at: [Math.cos(angle) * far, y, Math.sin(angle) * far] as Point, turn: [0, -angle, 0] as Point });
      add(i === 118 ? found : i % 7 === 6 ? dark : silver, box(0.09, tall, 0.036, 0.01), place(tall / 2 - 0.5));
      if (i < 118) add(line, box(0.07, 0.01, 0.022), place(tall - 0.495));
    });
    add(dark, turned(sharp([[-0.56, 0], [-0.56, 1.22], [-0.5, 1.18], [-0.5, 0]]), "y", 96));
    add(steel, turned(sharp([[-0.58, 1.2], [-0.58, 1.25], [-0.53, 1.25], [-0.53, 1.2]]), "y", 96));
  },

  /** A small team in a half circle, and the coach in front. */
  team: (paints) => {
    const poses = [working, thumbUp, resting, pointing, waving];
    const people = poses.map((pose, i) => {
      const angle = Math.PI * (0.1 + (i / 4) * 0.8);
      const person = createAstronaut(paints, { name: "", suit: "#dfe3ea", stripes: "#3f6fb0" });
      person.setPose(pose);
      person.root.scale.setScalar(0.62);
      person.root.position.set(Math.cos(angle) * 1.2, -0.42 + 0.08 * Math.sin(i * 2.2), -Math.sin(angle) * 0.8 + 0.1);
      person.root.rotation.y = -Math.cos(angle) * 0.9;
      return person.root;
    });
    const coach = createAstronaut(paints, { name: "", suit: "#d99a3c", stripes: "#fff1d6" });
    coach.setPose(pointing);
    coach.root.scale.setScalar(0.7);
    coach.root.position.set(0.05, -0.85, 0.7);
    coach.root.rotation.y = 0.5;
    return [...people, coach.root];
  },
} satisfies Record<string, Maker>;

export type ObjectName = keyof typeof makers;
export const objectNames = Object.keys(makers) as ObjectName[];

export function createObject(name: ObjectName, paints: Paints) {
  const bench = createWorkbench();
  const people = (makers[name] as Maker)(paints, bench) ?? [];
  const root = new Group();
  root.add(bench.build().solid, ...people);
  root.rotation.x = leans[name] ?? 0.08;
  return root;
}

/** How an object leans towards us, so that we see its best side. */
const leans: Partial<Record<ObjectName, number>> = { parts: 0.6, database: 0.3, voice: 0.32, days: 0.42, sales: 0.16, team: 0.1, layers: 0.14 };
