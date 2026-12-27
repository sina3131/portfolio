import { CylinderGeometry, Group, Mesh } from "three";
import type { Paints } from "./paint";
import { around, ball, bar, box, pipe, sharp, turned, type Point } from "./shapes";
import { createWorkbench } from "./workbench";

/**
 * The parts of the starship. It points along the x axis: the cabin is at the positive end, and the
 * engines are at the negative end. One unit is about 3.3 metres, so the ship is 38 metres long.
 */
export type PartName = "backbone" | "cabin" | "ring" | "brain" | "power" | "antenna" | "engines";

export type Part = {
  solid: Group;
  ghost: Group;
  /** Where the part comes from when it is mounted. */
  from: Point;
  plan: ReturnType<Paints["createPlan"]>;
  /** Moves what moves by itself. "ready" goes from 0 to 1 while the part is being mounted. */
  update?: (time: number, ready: number) => void;
};

const TAU = Math.PI * 2;

/** The square frame that carries everything, with a tunnel for the crew inside. */
export function createBackbone(paints: Paints): Part {
  const { add, addAround, leaveOut, build } = createWorkbench();
  const { steel, silver, white, gold, black, yellow, grey, copper, dark, stripe, line } = paints;
  const [back, front, half] = [-3.1, 3.35, 0.4];
  const corners = [[half, half], [half, -half], [-half, -half], [-half, half]];
  const bays = 13;
  const step = (front - back) / bays;
  for (const [y, z] of corners) add(steel, bar([back, y, z], [front, y, z], 0.032, 10));
  for (let i = 0; i <= bays; i++) {
    const x = back + i * step;
    corners.forEach(([y, z], j) => {
      const [nextY, nextZ] = corners[(j + 1) % 4];
      add(steel, bar([x, y, z], [x, nextY, nextZ], 0.018, 6));
      add(grey, ball(0.05, 10), { at: [x, y, z] });
      // Every second diagonal leans the other way, because a frame of triangles can't fold.
      if (i < bays) add(steel, (i + j) % 2 ? bar([x, y, z], [x + step, nextY, nextZ], 0.013, 5) : bar([x, nextY, nextZ], [x + step, y, z], 0.013, 5));
    });
  }
  // The tunnel, wrapped in foil, with a collar at every second bay.
  add(silver, turned([[back, 0.21], [front, 0.21]], "x", 24));
  for (let i = 0; i <= bays; i += 2) add(white, turned(sharp([[-0.05, 0.2], [-0.05, 0.26], [0.05, 0.26], [0.05, 0.2]]), "x", 24), { at: [back + i * step, 0, 0] });
  // Pipes for cooling and fuel, and boxes with electronics.
  for (const [y, z, paint] of [[0.31, 0.1, copper], [0.31, 0.02, black], [-0.31, -0.12, steel], [-0.1, 0.32, yellow]] as const) {
    add(paint, pipe([[back, y, z], [back + 2, y, z], [back + 2.2, y * 0.9, z * 1.3], [back + 4.4, y * 0.9, z * 1.3], [front, y, z]], 0.018, 60, 6));
  }
  const boxes: [number, number, number, typeof gold][] = [[-2.6, 0.5, 0, gold], [-1.9, 0, 0.5, white], [-2.5, -0.5, 0.05, black], [2.45, 0.5, 0, white], [2.6, 0, 0.5, gold], [2.9, 0, -0.5, black], [2.5, -0.5, 0, gold]];
  for (const [x, y, z, paint] of boxes) {
    add(paint, box(0.34, 0.26, 0.26, 0.02), { at: [x, y, z] });
    addAround(steel, 1, () => bar([x - 0.1, y * 1.28, z * 1.28], [x + 0.1, y * 1.28, z * 1.28], 0.012));
  }
  // Armour against small stones. It leaves gaps, so that the frame and its pipes can be seen and repaired.
  for (const [start, end] of [[-3.0, -2.14], [0.42, 1.04], [2.1, 3.2]]) {
    const [middle, length] = [(start + end) / 2, end - start];
    for (const { angle, i } of around(4, Math.PI / 4)) {
      const turn: Point = [angle, 0, 0];
      add(white, box(length, 0.05, 0.62, 0.02).translate(middle, 0.7, 0), { turn });
      add(i % 2 ? stripe : dark, box(0.12, 0.056, 0.63, 0.02).translate(end - 0.12, 0.7, 0), { turn });
      add(line, box(length - 0.16, 0.014, 0.02).translate(middle, 0.735, 0.27), { turn });
      for (const x of [start + 0.1, end - 0.1]) add(steel, bar([x, 0.55, 0], [x, 0.69, 0], 0.03, 8), { turn });
      add(grey, box(0.2, 0.05, 0.16, 0.015).translate(middle - 0.1, 0.735, -0.06), { turn });
    }
  }
  leaveOut(line);
  const plan = paints.createPlan();
  return { ...build(plan), plan, from: [0, 0, 0] };
}

/** The cabin where the ship is steered, with windows, small engines for turning, and a door in the nose. */
export function createCabin(paints: Paints): Part {
  const { add, addAround, leaveOut, build } = createWorkbench();
  const { white, dark, stripe, steel, glass, black, yellow, warm, red, ice, bright, room, rack, gold, grey, line } = paints;
  // The hull: a flat back, a round room, and a cone towards the nose.
  add(dark, turned(sharp([[3.3, 0.3], [3.3, 0.86], [3.42, 1.0]])));
  add(gold, turned([[3.42, 1.0], [3.5, 1.03], [3.62, 1.03]]));
  add(white, turned(sharp([[3.62, 1.03], [3.66, 1.08], [4.72, 1.08], [4.8, 1.04]])));
  add(stripe, turned(sharp([[4.8, 1.04], [4.86, 1.03], [4.96, 0.985]])));
  add(white, turned([[4.96, 0.985], [5.5, 0.72], [5.72, 0.56]]));
  add(dark, turned(sharp([[5.72, 0.56], [5.76, 0.5], [5.84, 0.5]])));
  // The door where other ships can dock: a ring with guides and hooks.
  add(steel, turned(sharp([[5.84, 0.46], [5.98, 0.46], [5.98, 0.38], [5.9, 0.36], [5.9, 0.3], [5.84, 0.3]])));
  add(black, turned(sharp([[5.86, 0.3], [5.88, 0.02], [5.88, 0]])));
  addAround(steel, 3, () => box(0.16, 0.05, 0.16, 0.01), { at: [6.02, 0.36, 0], turn: [0, 0, 0.35] });
  addAround(steel, 12, () => box(0.05, 0.05, 0.05), { at: [5.93, 0.47, 0] });
  // Raised belts and handles, so that an astronaut always has something to hold.
  for (const x of [3.95, 4.45]) add(grey, turned(sharp([[x - 0.03, 1.07], [x - 0.03, 1.1], [x + 0.03, 1.1], [x + 0.03, 1.07]])));
  for (const { angle } of around(6, 0.26)) {
    const [y, z] = [Math.cos(angle), Math.sin(angle)];
    add(yellow, pipe([[4.05, 1.08 * y, 1.08 * z], [4.07, 1.15 * y, 1.15 * z], [4.33, 1.15 * y, 1.15 * z], [4.35, 1.08 * y, 1.08 * z]], 0.012, 20, 6));
  }

  // A thin line of light around the collar, and lamps that shine ahead.
  add(line, turned(sharp([[3.635, 1.032], [3.635, 1.05], [3.655, 1.05], [3.655, 1.032]])));
  addAround(bright, 4, () => ball(0.035, 12), { at: [5.62, 0.68, 0], start: 0.4 });
  addAround(dark, 4, () => box(0.12, 0.05, 0.12, 0.015), { at: [5.6, 0.64, 0], start: 0.4 });

  // Round windows in the room, and five big ones in the cone. The light inside is warm.
  for (const { angle, i } of around(12)) {
    if (i % 3 === 1) continue;
    const place = { at: [4.2, 0, 0] as Point, turn: [angle, 0, 0] as Point };
    const ring = turned(sharp([[1.07, 0.1], [1.07, 0.135], [1.105, 0.135], [1.105, 0.1]]), "y", 24);
    add(steel, ring, place);
    add(i % 2 ? warm : glass, new CylinderGeometry(0.1, 0.1, 0.02, 24).translate(0, 1.075, 0), place);
  }
  const lean = Math.atan2(0.265, 0.54);
  for (let i = -2; i <= 2; i++) {
    const turn: Point = [i * 0.42, 0, 0];
    const window = (wide: number, tall: number, deep: number) => box(wide, deep, tall, 0.02).rotateZ(-lean).translate(5.24, 0.865, 0);
    add(dark, window(0.46, 0.34, 0.05), { turn });
    add(glass, window(0.38, 0.26, 0.066), { turn });
    add(warm, box(0.3, 0.004, 0.012).rotateZ(-lean).translate(5.24, 0.9, 0.07), { turn });
  }

  // Four blocks with small engines. They turn the ship, and point in all directions.
  for (const { angle } of around(4, Math.PI / 4)) {
    const turn: Point = [angle, 0, 0];
    add(dark, box(0.26, 0.12, 0.26, 0.03), { at: [3.9, 1.12 * Math.cos(angle), 1.12 * Math.sin(angle)], turn });
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nozzle = turned([[0, 0.018], [0.03, 0.022], [0.1, 0.05]], "x", 14);
      if (z) nozzle.rotateY((-z * Math.PI) / 2);
      else if (x < 0) nozzle.rotateY(Math.PI);
      add(steel, nozzle.translate(3.9 + x * 0.12, 1.14, z * 0.12), { turn });
    }
  }
  // Lights like on a boat and an aeroplane: red on the left, green on the right, white on top.
  add(red, ball(0.035, 12), { at: [4.7, 0, -1.1] });
  add(ice, ball(0.035, 12), { at: [4.7, 0, 1.1] });
  add(bright, ball(0.03, 12), { at: [3.75, 1.1, 0] });

  // Inside: a floor, seats, screens and a green plant.
  add(room, box(1.7, 0.03, 1.5).translate(4.5, -0.45, 0));
  add(rack, box(0.14, 0.7, 1.5, 0.02).translate(3.75, 0, 0));
  for (const z of [-0.4, 0, 0.4]) {
    add(rack, box(0.24, 0.05, 0.24, 0.02).translate(4.75, -0.25, z));
    add(rack, box(0.05, 0.4, 0.24, 0.02).rotateZ(0.2).translate(4.62, -0.06, z));
    add(ice, box(0.01, 0.13, 0.26).rotateZ(-0.5).translate(5.16, -0.03, z));
  }
  add(rack, box(0.12, 0.3, 1.2, 0.03).rotateZ(-0.5).translate(5.2, -0.16, 0));

  // The name, on both sides.
  const name = paints.sign(1024, 160, (pen, wide, tall) => {
    pen.fillStyle = "#1c2624";
    pen.font = "700 118px 'Geist', Arial, sans-serif";
    pen.textBaseline = "middle";
    pen.textAlign = "center";
    pen.letterSpacing = "26px";
    pen.fillText("SMALL STEP", wide / 2 + 13, tall / 2 + 4);
  });
  leaveOut(warm, red, ice, bright, room, rack, line);
  const plan = paints.createPlan();
  const built = build(plan);
  for (const side of [1, -1]) {
    const sign = new Mesh(createCurvedSign(1.112, 1.06, 0.17), name);
    // On the other side of the ship it is turned around, so that it reads the right way there too.
    sign.rotation.set(0.2, side > 0 ? 0 : Math.PI, 0, "YXZ");
    sign.position.x = 4.2;
    built.solid.add(sign);
  }
  return { ...built, plan, from: [2.6, 0, 0] };
}

/** A sheet that follows the round hull. It is on the side of z, and "wide" goes along the ship. */
function createCurvedSign(radius: number, wide: number, tall: number) {
  const sheet = new CylinderGeometry(radius, radius, wide, 12, 1, true, -tall / radius / 2, tall / radius);
  // The cylinder stands on the y axis, so it is laid down. Then the picture is turned a quarter.
  sheet.rotateZ(-Math.PI / 2);
  const [uv, position] = [sheet.getAttribute("uv"), sheet.getAttribute("position")];
  for (let i = 0; i < uv.count; i++) uv.setXY(i, position.getX(i) / wide + 0.5, position.getY(i) / tall + 0.5);
  return sheet;
}

/** How many seconds one turn of the ring takes. */
const RING_TURN = 26;

/**
 * The ring where the crew lives. It turns, and that presses everybody against the outer wall, so
 * that wall is the floor. That is why the small people inside stand with their heads to the middle.
 */
export function createRing(paints: Paints): Part {
  const { add, addAround, leaveOut, build } = createWorkbench();
  const { white, dark, stripe, steel, glass, warm, room, silver, yellow, ice, grey, line } = paints;
  const [inner, outer, half] = [2.02, 2.72, 0.42];
  add(white, turned(sharp([[-half + 0.1, inner], [-half, inner + 0.1], [-half, outer - 0.12], [-half + 0.12, outer], [half - 0.12, outer], [half, outer - 0.12], [half, inner + 0.1], [half - 0.1, inner], [-half + 0.1, inner]]), "x", 96));
  // Twelve rooms, with a thick frame between them.
  for (const { angle, i } of around(12)) {
    const turn: Point = [angle, 0, 0];
    add(dark, box(0.94, 0.8, 0.14, 0.04).translate(0, 2.37, 0), { turn });
    add(i % 4 === 0 ? stripe : grey, box(0.62, 0.05, 0.62, 0.02).rotateX(0).translate(0, 2.7, 0), { turn: [angle + TAU / 24, 0, 0] });
    for (const shift of [-0.13, 0, 0.13]) {
      const isLit = (i * 5 + Math.round(shift * 30)) % 3 !== 0;
      for (const side of [1, -1]) {
        const at: Point = [0, 0, 0];
        const turned: Point = [angle + TAU / 24 + shift, 0, 0];
        add(dark, box(0.03, 0.3, 0.24, 0.012).translate(side * 0.42, 2.4, 0), { at, turn: turned });
        add(isLit ? warm : glass, box(0.034, 0.22, 0.17, 0.012).translate(side * 0.423, 2.4, 0), { at, turn: turned });
      }
    }
  }
  // Two lines of light follow the edge of the ring.
  for (const side of [1, -1]) add(line, turned(sharp([[side * 0.37 - 0.008, 2.665], [side * 0.37 - 0.008, 2.68], [side * 0.37 + 0.008, 2.68], [side * 0.37 + 0.008, 2.665]]), "x", 96));
  // Four spokes with a lift inside, and the wires that hold the ring together.
  for (const { angle } of around(4)) {
    const turn: Point = [angle, 0, 0];
    add(silver, bar([0, 0.8, 0], [0, 2.05, 0], 0.15, 20), { turn });
    for (const y of [0.95, 1.4, 1.85]) add(white, turned(sharp([[y - 0.04, 0.15], [y - 0.04, 0.19], [y + 0.04, 0.19], [y + 0.04, 0.15]]), "y", 20), { turn });
    add(yellow, bar([0.17, 0.9, 0], [0.17, 1.98, 0], 0.012, 6), { turn });
    for (const x of [-0.3, 0.3]) for (const z of [-1, 1]) add(steel, bar([x, 0.82, 0], [x, 2.06 * Math.cos(0.4), 2.06 * Math.sin(0.4) * z], 0.009, 5), { turn });
  }
  // The hub turns around the backbone.
  add(white, turned(sharp([[-0.42, 0.64], [-0.42, 0.8], [-0.34, 0.88], [0.34, 0.88], [0.42, 0.8], [0.42, 0.64], [-0.42, 0.64]]), "x", 48));
  add(stripe, turned(sharp([[-0.05, 0.87], [-0.05, 0.9], [0.05, 0.9], [0.05, 0.87]]), "x", 48));
  addAround(steel, 24, () => box(0.05, 0.03, 0.05), { at: [0.38, 0.84, 0] });

  // Life inside: a floor, beds, green plants and people.
  add(room, turned([[-0.34, 2.64], [0.34, 2.64]], "x", 72));
  for (const { angle, i } of around(24, 0.1)) {
    const turn: Point = [angle, 0, 0];
    if (i % 3 === 0) {
      // A person: legs, body and head. Their head points to the middle of the ring.
      add(room, bar([0, 2.62, 0], [0, 2.5, 0], 0.03, 8, 0.045), { turn });
      add(yellow, bar([0, 2.5, 0], [0, 2.36, 0], 0.045, 8, 0.05), { turn });
      add(room, ball(0.04, 10).translate(0, 2.3, 0), { turn });
    } else add(i % 3 === 1 ? room : ice, box(0.3, i % 3 === 1 ? 0.1 : 0.03, 0.2, 0.01).translate(0.1, i % 3 === 1 ? 2.57 : 2.1, 0), { turn });
  }
  leaveOut(warm, room, ice, line);
  const plan = paints.createPlan();
  const built = build(plan);
  return {
    ...built,
    plan,
    from: [7.5, 0, 0],
    update(time) {
      built.solid.rotation.x = built.ghost.rotation.x = (time / RING_TURN) * TAU;
    },
  };
}
export const RING_AT = 1.55;

/** The computer on board: eight cooled doors on the outside, and the brain itself inside. */
export function createBrain(paints: Paints): Part {
  const { add, leaveOut, build } = createWorkbench();
  const { white, dark, steel, black, ice, gold, rack, copper, silver } = paints;
  const [half, radius] = [0.62, 0.9];
  add(white, turned(sharp([[-half, 0.6], [-half, radius - 0.08], [-half + 0.1, radius + 0.04], [-half + 0.2, radius + 0.04]]), "x", 8));
  add(white, turned(sharp([[half - 0.2, radius + 0.04], [half - 0.1, radius + 0.04], [half, radius - 0.08], [half, 0.6]]), "x", 8));
  add(dark, turned([[-half + 0.2, radius], [half - 0.2, radius]], "x", 8));
  const flat = radius * Math.cos(Math.PI / 8);
  for (const { angle, i } of around(8, Math.PI / 8)) {
    const turn: Point = [angle, 0, 0];
    add(i % 2 ? black : gold, box(0.72, 0.05, 0.5, 0.015).translate(0, flat + 0.01, 0), { turn });
    // Thin openings where the cooling air comes out, with blue light from the inside.
    for (let j = -3; j <= 3; j++) add(ice, box(0.018, 0.012, 0.34).translate(j * 0.085, flat + 0.04, 0), { turn });
    add(steel, bar([-half + 0.12, radius + 0.03, 0.36], [half - 0.12, radius + 0.03, 0.36], 0.014, 6), { turn });
  }
  add(silver, turned(sharp([[-half - 0.12, 0.6], [-half - 0.12, 0.7], [-half, 0.7]]), "x", 32));
  add(silver, turned(sharp([[half, 0.7], [half + 0.12, 0.7], [half + 0.12, 0.6]]), "x", 32));

  // Inside: a circle of racks with small lamps, and copper pipes that carry the heat away.
  for (const { angle, i } of around(8, 0)) {
    const turn: Point = [angle, 0, 0];
    add(rack, box(0.9, 0.12, 0.34, 0.01).translate(0, 0.66, 0), { turn });
    for (let j = 0; j < 9; j++) if ((i * 7 + j * 3) % 4) add(ice, box(0.05, 0.01, 0.02).translate(-0.4 + j * 0.1, 0.595, (j % 3) * 0.08 - 0.08), { turn });
    add(copper, bar([-0.55, 0.76, 0.2], [0.55, 0.76, 0.2], 0.012, 6), { turn });
  }
  leaveOut(ice, rack);
  const plan = paints.createPlan();
  return { ...build(plan), plan, from: [-6, 0, 0] };
}
export const BRAIN_AT = -0.35;

const PANELS = 5;
const PANEL = { tall: 0.82, wide: 1.5 };

/** Power and cooling: two wings with solar cells that unfold, and two white plates that shine the heat into space. */
export function createPower(paints: Paints): Part {
  const { white, solar, steel, gold, dark, silver, copper } = paints;
  const plan = paints.createPlan();
  const [solid, ghost] = [new Group(), new Group()];
  const hinges: Group[][] = [];
  const wings: Group[] = [];

  function addTo(target: Group, make: (bench: ReturnType<typeof createWorkbench>) => void) {
    const bench = createWorkbench();
    make(bench);
    const built = bench.build(plan);
    target.add(built.solid, built.ghost);
    built.solid.userData.kind = "solid";
    built.ghost.userData.kind = "ghost";
  }

  // The collar around the backbone, with the motors that turn the wings.
  addTo(solid, ({ add, addAround }) => {
    add(white, turned(sharp([[-0.3, 0.6], [-0.3, 0.72], [0.3, 0.72], [0.3, 0.6], [-0.3, 0.6]]), "x", 32));
    addAround(gold, 2, () => turned(sharp([[0.7, 0.2], [0.95, 0.2], [0.95, 0.12], [1.05, 0.12]]), "y", 20));
    addAround(dark, 8, () => box(0.16, 0.05, 0.16, 0.01), { at: [0, 0.73, 0], start: 0.4 });
  });

  for (const side of [1, -1]) {
    const wing = new Group();
    wing.position.y = side * 1.05;
    if (side < 0) wing.rotation.x = Math.PI;
    solid.add(wing);
    wings.push(wing);
    let parent = wing;
    const chain: Group[] = [];
    for (let i = 0; i < PANELS; i++) {
      const hinge = new Group();
      if (i) hinge.position.y = PANEL.tall;
      parent.add(hinge);
      parent = hinge;
      chain.push(hinge);
      addTo(hinge, ({ add }) => {
        const middle = PANEL.tall / 2;
        for (const x of [-1, 1]) {
          const at: Point = [x * (PANEL.wide / 4 + 0.03), middle, 0.012];
          const cells = box(PANEL.wide / 2 - 0.05, PANEL.tall - 0.07, 0.012);
          const uv = cells.getAttribute("uv");
          for (let j = 0; j < uv.count; j++) uv.setXY(j, uv.getX(j) * 1.7, uv.getY(j) * 1.7);
          add(solar, cells, { at });
          add(gold, box(PANEL.wide / 2 - 0.03, PANEL.tall - 0.05, 0.012), { at: [at[0], middle, -0.004] });
        }
        add(steel, bar([0, 0, 0], [0, PANEL.tall, 0], 0.022));
        for (const y of [0.02, PANEL.tall - 0.02]) add(steel, bar([-PANEL.wide / 2, y, 0], [PANEL.wide / 2, y, 0], 0.013, 6));
        for (const x of [-0.5, 0.5]) add(dark, box(0.06, 0.05, 0.05, 0.01), { at: [x, 0, 0] });
      });
    }
    hinges.push(chain);
  }

  // The plates that cool. Hot liquid runs through the pipes, and the heat leaves as light that we can't see.
  const plates: Group[] = [];
  for (const side of [1, -1]) {
    const stand = new Group();
    stand.position.set(-0.05, 0, side * 0.7);
    solid.add(stand);
    plates.push(stand);
    addTo(stand, ({ add }) => {
      add(silver, bar([0, 0, 0], [0, 0, side * 0.35], 0.08, 14));
      for (let i = 0; i < 3; i++) {
        const z = side * (0.68 + i * 0.68);
        add(white, box(1.0, 0.03, 0.62, 0.012), { at: [0, 0, z] });
        for (let j = -3; j <= 3; j++) add(copper, bar([j * 0.14, 0.02, z - 0.3], [j * 0.14, 0.02, z + 0.3], 0.009, 5));
        add(steel, bar([-0.52, 0, z - side * 0.34], [0.52, 0, z - side * 0.34], 0.018, 6));
      }
    });
  }

  // The plan shows the wings unfolded from the start, so it has its own copy of everything.
  ghost.add(...solid.clone().children);
  const only = (group: Group, kind: string) => {
    const others: Group[] = [];
    group.traverse((one) => one.userData.kind && one.userData.kind !== kind && others.push(one as Group));
    others.forEach((one) => one.removeFromParent());
  };
  only(solid, "solid");
  only(ghost, "ghost");
  const ghostWings = ghost.children.slice(1, 3);

  return {
    solid,
    ghost,
    plan,
    from: [-5.4, 0, 0],
    update(time, ready) {
      // The wings unfold like an accordion, but only when the part is in its place.
      const open = Math.min(1, Math.max(0, (ready - 0.55) / 0.45));
      const fold = (1 - open * open * (3 - 2 * open)) * 1.5;
      for (const chain of hinges) chain.forEach((hinge, i) => (hinge.rotation.x = i === 0 ? fold : i % 2 ? -2 * fold : 2 * fold));
      for (const plate of plates) plate.scale.z = 0.05 + 0.95 * open;
      // They follow the sun slowly.
      wings.forEach((wing, i) => (ghostWings[i].rotation.y = wing.rotation.y = (i ? Math.PI + 0.38 : -0.38) + (i ? -0.1 : 0.1) * Math.sin(time * 0.11)));
    },
  };
}
export const POWER_AT = -1.75;

/** The big antenna that finds the Earth, and the telescopes that read the stars. */
export function createAntenna(paints: Paints): Part {
  const { white, steel, gold, dark, silver, black, glass, red, grey } = paints;
  const plan = paints.createPlan();
  const mast = createWorkbench();
  mast.add(dark, box(0.4, 0.12, 0.4, 0.03), { at: [0, 0.46, 0] });
  mast.add(steel, bar([0, 0.5, 0], [0, 1.35, 0], 0.045, 14));
  for (const [x, z] of [[0.17, 0.17], [-0.17, 0.17], [0.17, -0.17], [-0.17, -0.17]]) mast.add(steel, bar([x, 0.5, z], [0, 1.1, 0], 0.014, 6));
  mast.add(gold, box(0.17, 0.17, 0.17, 0.02), { at: [0, 1.4, 0] });
  // Under the backbone: a telescope that finds its way with the stars, and a camera.
  mast.add(dark, box(0.4, 0.1, 0.4, 0.03), { at: [0, -0.46, 0] });
  mast.add(gold, turned(sharp([[-0.34, 0.12], [-0.34, 0.16], [0.36, 0.16], [0.36, 0.2], [0.52, 0.2], [0.52, 0.17], [0.4, 0.15]]), "x", 28), { at: [0, -0.72, 0], turn: [0, 0.5, 0] });
  mast.add(glass, turned([[0.44, 0.17], [0.46, 0.0]], "x", 28), { at: [0, -0.72, 0], turn: [0, 0.5, 0] });
  mast.add(white, box(0.2, 0.2, 0.16, 0.03), { at: [-0.12, -0.62, 0.26] });
  mast.add(black, turned([[0, 0.05], [0.1, 0.06]], "y", 18), { at: [-0.12, -0.62, 0.32], turn: [Math.PI / 2, 0, 0] });

  const head = createWorkbench();
  const bowl: [number, number][] = Array.from({ length: 12 }, (_, i) => {
    const radius = 0.05 + (i / 11) * 0.75;
    return [radius * radius * 0.42, radius];
  });
  head.add(white, turned(bowl, "y", 48));
  head.add(grey, turned(bowl.map(([y, radius]) => [y - 0.025, radius] as [number, number]).toReversed(), "y", 48));
  head.add(steel, turned(sharp([[0.24, 0.79], [0.24, 0.82], [0.28, 0.82], [0.28, 0.79]]), "y", 48));
  for (const { y, z, angle } of around(12)) head.add(steel, bar([0.12 * z, -0.05, 0.12 * y], [0.72 * z, 0.18, 0.72 * y], 0.012, 5), { turn: [0, angle * 0, 0] });
  for (const { y, z } of around(3)) head.add(steel, bar([0.7 * z, 0.22, 0.7 * y], [0.05 * z, 0.66, 0.05 * y], 0.014, 6));
  head.add(silver, turned(sharp([[0.6, 0.02], [0.64, 0.12], [0.67, 0.12], [0.7, 0.05], [0.7, 0]]), "y", 24));
  head.add(gold, turned(sharp([[0, 0.07], [0.16, 0.05], [0.24, 0.035], [0.24, 0]]), "y", 20));
  head.add(red, ball(0.022, 10), { at: [0, 0.72, 0] });
  head.add(dark, turned(sharp([[-0.2, 0.1], [-0.2, 0.14], [-0.02, 0.14]]), "y", 20));
  head.leaveOut(red);

  const [mastBuilt, headBuilt] = [mast.build(plan), head.build(plan)];
  const [solid, ghost] = [new Group(), new Group()];
  const heads = [headBuilt.solid, headBuilt.ghost].map((one) => {
    const holder = new Group();
    holder.position.y = 1.55;
    holder.add(one);
    return holder;
  });
  solid.add(mastBuilt.solid, heads[0]);
  ghost.add(mastBuilt.ghost, heads[1]);
  return {
    solid,
    ghost,
    plan,
    from: [0, 4.5, 0],
    update(time) {
      for (const one of heads) one.rotation.set(0.62 + 0.08 * Math.sin(time * 0.23), 0.5 + 0.35 * Math.sin(time * 0.13), 0, "YXZ");
    },
  };
}
export const ANTENNA_AT = 2.72;

/** Where the engines sit, as y and z, and where their flames start. */
export const ENGINES: [number, number][] = [[0.66, 0], [-0.33, 0.57], [-0.33, -0.57]];
export const FLAME_AT = -6.72;

/** Four tanks, and three engines with the bell shape that lets hot gas push as hard as it can. */
export function createEngines(paints: Paints): Part {
  const { add, addAround, leaveOut, build } = createWorkbench();
  const { white, gold, steel, copper, dark, silver, black, stripe, red, grey, line } = paints;
  // The frame goes on between the tanks.
  for (const [y, z] of [[0.4, 0.4], [0.4, -0.4], [-0.4, -0.4], [-0.4, 0.4]]) add(steel, bar([-3.1, y, z], [-5.1, y, z], 0.032, 10));
  add(silver, turned([[-5.1, 0.2], [-3.1, 0.2]], "x", 20));
  const dome = (from: number, side: number): [number, number][] => Array.from({ length: 9 }, (_, i) => [from + side * 0.42 * Math.sin((i / 8) * (Math.PI / 2)), 0.6 * Math.cos((i / 8) * (Math.PI / 2))]);
  for (const { y, z, i } of around(4, Math.PI / 4)) {
    const at: Point = [0, y * 1.02, z * 1.02];
    // Hydrogen must stay at 253 degrees below zero, so its tanks are wrapped in foil.
    const isCold = i % 2 === 0;
    add(isCold ? gold : white, turned([[-4.55, 0.6], [-3.55, 0.6]]), { at });
    add(isCold ? silver : white, turned(dome(-3.55, 1).toReversed().concat([[-3.55, 0.6]]).toReversed()), { at });
    add(isCold ? silver : white, turned(dome(-4.55, -1).toReversed()), { at });
    for (const x of [-4.5, -4.05, -3.6]) add(isCold ? steel : stripe, turned(sharp([[x - 0.03, 0.6], [x - 0.03, 0.625], [x + 0.03, 0.625], [x + 0.03, 0.6]])), { at });
    add(copper, pipe([[-4.9, y * 1.02, z * 1.02], [-5.05, y * 0.98, z * 0.98], [-5.15, y * 0.7, z * 0.7], [-5.3, y * 0.5, z * 0.5]], 0.045, 24, 10));
    add(steel, bar([-3.35, y * 0.5, z * 0.5], [-3.35, y * 0.7, z * 0.7], 0.04));
  }
  // The plate that takes the push of the engines.
  add(dark, turned(sharp([[-5.08, 0.2], [-5.08, 1.15], [-5.14, 1.25], [-5.26, 1.25], [-5.3, 1.18], [-5.3, 0.2]]), "x", 48));
  addAround(steel, 20, () => box(0.05, 0.04, 0.09, 0.008), { at: [-5.2, 1.26, 0] });
  // A skirt that keeps the heat of the engines away from the tanks.
  add(white, turned(sharp([[-5.22, 1.27], [-5.3, 1.31], [-5.72, 1.46], [-5.78, 1.45], [-5.78, 1.41], [-5.34, 1.24]]).toReversed(), "x", 64));
  add(stripe, turned(sharp([[-5.5, 1.388], [-5.62, 1.431]]).toReversed(), "x", 64).scale(1, 1.004, 1.004));
  add(line, turned(sharp([[-5.785, 1.425], [-5.785, 1.44], [-5.8, 1.44], [-5.8, 1.425]]).toReversed(), "x", 64));
  addAround(dark, 8, () => box(0.3, 0.05, 0.1, 0.02), { at: [-5.5, 1.41, 0], turn: [0, 0, -0.34], start: 0.2 });
  addAround(grey, 6, () => box(0.05, 0.9, 0.05), { at: [-5.33, 0.72, 0] });

  for (const [y, z] of ENGINES) {
    const at: Point = [-5.35, y, z];
    // The pumps and the chamber.
    add(steel, turned(sharp([[0.02, 0.05], [0.02, 0.16], [-0.1, 0.17], [-0.22, 0.17], [-0.3, 0.15], [-0.38, 0.085]]), "x", 28), { at });
    add(copper, turned(sharp([[-0.12, 0.17], [-0.12, 0.2], [-0.19, 0.2], [-0.19, 0.17]]), "x", 28), { at });
    add(dark, box(0.22, 0.13, 0.13, 0.03), { at: [at[0] - 0.12, y * 1.32, z * 1.32] });
    add(steel, pipe([[at[0] - 0.05, y * 1.3, z * 1.3], [at[0] - 0.2, y * 1.5, z * 1.5], [at[0] - 0.42, y * 1.22, z * 1.22]], 0.022, 20, 8));
    // The bell opens quickly at first and then slower. That turns the gas straight backwards.
    const bell: [number, number][] = Array.from({ length: 16 }, (_, i) => {
      const share = i / 15;
      return [-0.38 - share * 0.96, 0.085 + 0.4 * share ** 0.62];
    });
    add(copper, turned(bell, "x", 40), { at });
    add(grey, turned(bell.map(([x, radius]) => [x, radius + 0.012] as [number, number]).toReversed(), "x", 40), { at });
    // Cold fuel runs through these rings and keeps the bell from melting.
    for (const i of [3, 6, 9, 12, 15]) add(steel, turned(sharp([[bell[i][0] - 0.012, bell[i][1]], [bell[i][0] - 0.012, bell[i][1] + 0.03], [bell[i][0] + 0.012, bell[i][1] + 0.03], [bell[i][0] + 0.012, bell[i][1]]]), "x", 40), { at });
    // Two arms lean the engine, and that is how the ship steers.
    for (const lean of [-0.5, 0.5]) add(black, bar([-5.32, y * 1.0 + lean * 0.45, z + lean * 0.3], [-5.95, y + lean * 0.24, z + lean * 0.16], 0.022));
  }
  add(red, ball(0.035, 12), { at: [-5.2, 1.3, 0] });
  leaveOut(red, line);
  const plan = paints.createPlan();
  return { ...build(plan), plan, from: [-7, 0, 0] };
}
