import { Group, Mesh, MeshStandardMaterial, PlaneGeometry, SphereGeometry } from "three";
import type { Paints } from "./paint";
import { ball, bar, box, pipe, sharp, turned, type Point } from "./shapes";
import { createWorkbench } from "./workbench";

export type Person = {
  name: string;
  /** The colour of the suit, and of its stripes. Real crews use stripes to tell who is who. */
  suit: string;
  stripes: string;
  /** A helmet that people can look into. The face comes from somewhere else. */
  isOpen?: boolean;
};

/** The angles of all joints, in radians. Left and right are from the astronaut's own view. */
export type Pose = {
  /** Up and down, left and right, and to the side. */
  head: Point;
  body: Point;
  /** Forward, out to the side, and around itself. */
  shoulders: [Point, Point];
  elbows: [number, number];
  hips: [Point, Point];
  knees: [number, number];
};

/** Without weight, a body rests like this: arms up in front of it, and knees a little bent. */
export const resting: Pose = {
  head: [0.08, 0, 0],
  body: [0.12, 0, 0],
  shoulders: [[-0.85, 0.42, 0], [-0.75, 0.38, 0]],
  elbows: [-0.85, -0.95],
  hips: [[-0.42, 0.1, 0], [-0.28, 0.12, 0]],
  knees: [0.75, 0.6],
};
export const waving: Pose = { ...resting, shoulders: [[-0.7, 0.35, 0], [-0.35, 2.35, 0]], elbows: [-0.9, -0.55], head: [0, 0, 0.12] };
/** Both hands in front of the chest, for somebody who holds something or works. */
export const working: Pose = { ...resting, shoulders: [[-0.95, 0.12, 0.35], [-0.95, 0.12, 0.35]], elbows: [-1.05, -1.05], head: [0.35, 0, 0] };
export const pointing: Pose = { ...resting, shoulders: [[-0.6, 0.3, 0], [-1.35, 0.55, 0]], elbows: [-0.8, -0.12], head: [0, -0.3, 0] };
export const thumbUp: Pose = { ...resting, shoulders: [[-0.7, 0.35, 0], [-1.05, 0.25, 0]], elbows: [-0.9, -0.75], head: [0, 0.1, -0.08] };

/** An astronaut in a full spacesuit, about 1.9 tall. It looks along the z axis. */
export function createAstronaut(paints: Paints, { name, suit, stripes, isOpen }: Person) {
  const { steel, black, dark, white, visor, bubble, lining, bright, ice, red, gold, grey, sign } = paints;
  const cloth = paints.suit(suit);
  const stripe = paints.suit(stripes);
  const joints: Record<string, Group> = {};
  const root = new Group();

  /** Adds a joint at a place, and fills it. Everything inside turns around that place. */
  function addJoint(id: string, parent: Group, at: Point, fill: (bench: ReturnType<typeof createWorkbench>) => void) {
    const joint = new Group();
    joint.position.set(...at);
    const bench = createWorkbench();
    fill(bench);
    joint.add(bench.build().solid);
    parent.add(joint);
    joints[id] = joint;
    return joint;
  }

  /** A sleeve with folds, so that a suit full of air can bend. It goes down from 0. */
  const sleeve = (length: number, top: number, bottom: number, folds: number): [number, number][] =>
    Array.from({ length: folds * 6 + 1 }, (_, i) => {
      const share = i / (folds * 6);
      return [-length * share, (top + (bottom - top) * share) * (1 + 0.075 * Math.sin(share * folds * Math.PI * 2 - 1.2))] as [number, number];
    }).toReversed();
  const cuff = (y: number, radius: number, tall = 0.035) => turned(sharp([[y - tall, radius - 0.02], [y - tall, radius], [y, radius], [y, radius - 0.02]]), "y", 28);

  const body = addJoint("body", root, [0, 1.02, 0], ({ add }) => {
    // Hips, waist and the hard shell around the chest.
    add(cloth, turned([[-0.17, 0.02], [-0.15, 0.15], [-0.08, 0.2], [0.02, 0.205], [0.1, 0.19]], "y", 32), { size: [1, 1, 0.82] });
    add(steel, cuff(0.13, 0.2, 0.04), { size: [1, 1, 0.84] });
    add(cloth, turned([[0.12, 0.185], [0.17, 0.215], [0.3, 0.25], [0.42, 0.255], [0.5, 0.225], [0.56, 0.16], [0.58, 0.1]], "y", 36), { size: [1, 1, 0.8] });
    add(stripe, turned([[0.135, 0.2], [0.165, 0.216]], "y", 36), { size: [1, 1, 0.82] });
    // The ring that the helmet locks into.
    add(steel, turned(sharp([[0.55, 0.13], [0.55, 0.165], [0.6, 0.165], [0.6, 0.145]]), "y", 36));
    // The box on the chest: a small screen, switches, and hoses for air and water.
    add(white, box(0.25, 0.19, 0.11, 0.018), { at: [0, 0.36, 0.22] });
    add(black, box(0.12, 0.05, 0.01, 0.004), { at: [-0.045, 0.405, 0.277] });
    if (!isOpen) add(ice, box(0.1, 0.03, 0.004), { at: [-0.045, 0.405, 0.2835] });
    add(red, ball(0.009, 8), { at: [0.05, 0.415, 0.278] });
    for (const [x, y] of [[-0.085, 0.33], [-0.03, 0.33], [0.025, 0.33], [0.08, 0.33]]) {
      add(grey, turned(sharp([[0, 0.016], [0.022, 0.014], [0.022, 0]]), "y", 14), { at: [x, y, 0.275], turn: [Math.PI / 2, 0, 0] });
      add(black, box(0.005, 0.02, 0.006), { at: [x, y, 0.299] });
    }
    add(gold, turned(sharp([[0, 0.022], [0.03, 0.022], [0.03, 0.014], [0.05, 0.014]]), "y", 16), { at: [0.09, 0.37, 0.27], turn: [Math.PI / 2, 0, 0] });
    for (const [side, paint] of [[1, dark], [-1, stripe]] as const) {
      add(paint, pipe([[side * 0.1, 0.29, 0.26], [side * 0.18, 0.22, 0.25], [side * 0.25, 0.22, 0.12], [side * 0.26, 0.28, -0.05], [side * 0.2, 0.32, -0.18]], 0.017, 40, 10));
      // Straps and hooks at the waist. Tools and the safety line hang here.
      add(steel, turned([[0, 0.022], [0.008, 0.028], [0.016, 0.022]], "y", 16), { at: [side * 0.19, 0.1, 0.05], turn: [0, 0, 1.4] });
      add(cloth, box(0.05, 0.33, 0.02, 0.008), { at: [side * 0.13, 0.375, 0.198], turn: [-0.12, 0, side * -0.06] });
    }

    // The backpack: air, cooling, battery and radio. With small jets, so that nobody drifts away.
    add(white, box(0.5, 0.68, 0.22, 0.035), { at: [0, 0.35, -0.3] });
    add(white, box(0.42, 0.2, 0.18, 0.03), { at: [0, 0.76, isOpen ? -0.34 : -0.29] });
    add(stripe, box(0.505, 0.035, 0.224, 0.01), { at: [0, 0.53, -0.3] });
    add(grey, box(0.36, 0.34, 0.02, 0.01), { at: [0, 0.32, -0.414] });
    for (const y of [0.24, 0.32, 0.4]) add(black, box(0.28, 0.012, 0.012), { at: [0, y, -0.424] });
    add(dark, box(0.46, 0.1, 0.24, 0.02), { at: [0, -0.02, -0.29] });
    for (const x of [-0.26, 0.26]) {
      add(dark, box(0.05, 0.6, 0.09, 0.012), { at: [x, 0.35, -0.33] });
      for (const y of [0.12, 0.58]) for (const turn of [0, Math.PI / 2]) add(steel, turned([[0, 0.008], [0.028, 0.018]], "y", 12), { at: [x * 1.09, y, -0.33], turn: [turn, 0, x > 0 ? -1.2 : 1.2] });
      add(steel, bar([x * 0.8, 0.86, -0.29], [x * 0.8, 0.98, -0.31], 0.005, 6));
    }
    add(bright, ball(0.012, 8), { at: [0.17, 0.87, -0.29] });
  });

  // The name on the chest, and the patch of the mission.
  const label = sign(256, 64, (pen, wide, tall) => {
    pen.fillStyle = "#14201c";
    pen.fillRect(0, 0, wide, tall);
    pen.fillStyle = "#e9f6ee";
    pen.font = "700 40px 'Geist', Arial, sans-serif";
    pen.textAlign = "center";
    pen.textBaseline = "middle";
    pen.letterSpacing = "4px";
    pen.fillText(name.toUpperCase(), wide / 2 + 2, tall / 2 + 3);
  });
  const tag = new Mesh(new PlaneGeometry(0.13, 0.0325), label);
  tag.position.set(0, 0.49, 0.2105);
  tag.rotation.set(-0.2, 0, 0);
  body.add(tag);

  if (isOpen) {
    // Somebody comes close to this suit, so its screen shows something: a heart that beats.
    const heart = sign(256, 84, (pen, wide, tall) => {
      pen.fillStyle = "#03101f";
      pen.fillRect(0, 0, wide, tall);
      pen.strokeStyle = "#7cc8ff";
      pen.lineWidth = 3;
      pen.beginPath();
      for (let x = 0; x <= wide; x++) {
        const at = ((x + 20) % 86) / 86;
        const beat = 3 * Math.exp(-(((at - 0.2) * 22) ** 2)) - 30 * Math.exp(-(((at - 0.36) * 46) ** 2)) + 10 * Math.exp(-(((at - 0.42) * 46) ** 2)) - 6 * Math.exp(-(((at - 0.62) * 15) ** 2));
        pen.lineTo(x, tall * 0.62 + beat);
      }
      pen.stroke();
    });
    heart.emissive.set("#ffffff");
    heart.emissiveMap = heart.map;
    heart.emissiveIntensity = 1.6;
    const screen = new Mesh(new PlaneGeometry(0.104, 0.034), heart);
    screen.position.set(-0.045, 0.405, 0.2835);
    body.add(screen);
    addClearHelmet();
  }
  else addGoldHelmet();

  for (const side of [1, -1]) {
    // Positive x is the astronaut's left hand, because it looks towards us.
    const which = side > 0 ? "left" : "right";
    const upper = addJoint(`${which}Shoulder`, body, [side * 0.25, 0.44, 0], ({ add }) => {
      add(cloth, ball(0.112, 24));
      add(steel, turned(sharp([[-0.02, 0.105], [-0.02, 0.118], [0.012, 0.118], [0.012, 0.105]]), "x", 28), { at: [side * -0.02, 0, 0] });
      add(cloth, turned(sleeve(0.29, 0.105, 0.088, 3), "y", 24), { at: [0, -0.02, 0] });
      add(stripe, cuff(-0.105, 0.112, 0.028));
      add(stripe, cuff(-0.15, 0.108, 0.02));
    });
    const lower = addJoint(`${which}Elbow`, upper, [0, -0.31, 0], ({ add }) => {
      add(cloth, ball(0.09, 20));
      add(cloth, turned(sleeve(0.23, 0.088, 0.074, 3), "y", 24));
      add(steel, cuff(-0.215, 0.08, 0.04));
      add(stripe, cuff(-0.205, 0.081, 0.012));
      // A small mirror on the wrist. The astronaut uses it to read the box on the chest.
      add(dark, box(0.05, 0.035, 0.012, 0.004), { at: [0, -0.18, 0.082] });
      // The glove: a palm, a thumb, and four fingers that bend a little.
      add(grey, box(0.095, 0.1, 0.06, 0.024), { at: [0, -0.305, 0] });
      add(cloth, box(0.1, 0.05, 0.064, 0.02), { at: [0, -0.275, 0] });
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * 0.024;
        const long = [0.036, 0.042, 0.04, 0.032][i];
        add(grey, bar([x, -0.35, 0], [x * 1.1, -0.35 - long, 0.012], 0.0125, 10));
        add(grey, ball(0.0128, 10), { at: [x * 1.1, -0.35 - long, 0.012] });
        add(dark, bar([x * 1.1, -0.35 - long, 0.012], [x * 1.1, -0.35 - long * 1.65, 0.04], 0.0122, 10));
        add(dark, ball(0.0122, 10), { at: [x * 1.1, -0.35 - long * 1.65, 0.04] });
      }
      add(grey, bar([side * -0.04, -0.29, 0.012], [side * -0.072, -0.33, 0.036], 0.0145, 10));
      add(dark, bar([side * -0.072, -0.33, 0.036], [side * -0.068, -0.365, 0.05], 0.0135, 10));
      add(dark, ball(0.0136, 10), { at: [side * -0.068, -0.365, 0.05] });
    });
    lower.name = which;

    const thigh = addJoint(`${which}Hip`, body, [side * 0.105, -0.09, 0], ({ add }) => {
      add(cloth, ball(0.125, 24));
      add(cloth, turned(sleeve(0.4, 0.125, 0.105, 4), "y", 26));
      add(stripe, cuff(-0.2, 0.128, 0.03));
      add(stripe, cuff(-0.25, 0.124, 0.02));
      if (side < 0) {
        // A pocket with tools.
        add(cloth, box(0.03, 0.15, 0.12, 0.012), { at: [side * 0.125, -0.14, 0.02] });
        add(steel, bar([side * 0.142, -0.03, 0.03], [side * 0.142, -0.1, 0.03], 0.009));
        add(red, bar([side * 0.142, -0.035, 0], [side * 0.142, -0.08, 0], 0.012));
      }
    });
    addJoint(`${which}Knee`, thigh, [0, -0.41, 0], ({ add }) => {
      add(cloth, ball(0.108, 22));
      add(grey, box(0.12, 0.13, 0.04, 0.018), { at: [0, -0.01, 0.092] });
      add(cloth, turned(sleeve(0.35, 0.106, 0.092, 3), "y", 26));
      add(steel, cuff(-0.32, 0.1, 0.03));
      // A boot with a thick sole.
      add(cloth, box(0.155, 0.13, 0.2, 0.05), { at: [0, -0.41, 0.015] });
      add(cloth, box(0.15, 0.095, 0.2, 0.045), { at: [0, -0.428, 0.085] });
      add(stripe, box(0.158, 0.02, 0.12, 0.006), { at: [0, -0.39, 0.02] });
      add(dark, box(0.165, 0.035, 0.31, 0.015), { at: [0, -0.485, 0.05] });
      for (let i = 0; i < 6; i++) add(black, box(0.167, 0.014, 0.018), { at: [0, -0.502, -0.08 + i * 0.05] });
    });
  }

  /** The helmet for work in the sun. */
  function addGoldHelmet() {
    addJoint("head", body, [0, 0.6, 0], ({ add }) => {
      // The shell, the edge of the visor, and a shade that can be pulled down.
      add(white, new SphereGeometry(0.212, 40, 28, 0, Math.PI * 2, 0, Math.PI * 0.86), { at: [0, 0.165, -0.022], size: [0.96, 1.04, 1] });
      add(steel, turned(sharp([[-0.045, 0.15], [-0.045, 0.168], [0.0, 0.168], [0.0, 0.15]]), "y", 36), { at: [0, 0.03, 0] });
      // Lamps and a camera, because the shadow in space is completely black.
      for (const side of [1, -1]) {
        add(dark, box(0.055, 0.085, 0.12, 0.014), { at: [side * 0.222, 0.215, 0.03] });
        for (const y of [0.195, 0.235]) add(bright, ball(0.013, 10), { at: [side * 0.222, y, 0.088], size: [1, 1, 0.5] });
        add(grey, turned(sharp([[-0.012, 0.05], [0.012, 0.05], [0.012, 0.03]]), "x", 20), { at: [side * 0.21, 0.11, -0.01] });
      }
      add(dark, box(0.05, 0.035, 0.06, 0.008), { at: [0.1, 0.395, 0.05] });
      add(stripe, new SphereGeometry(0.215, 24, 24, Math.PI * 0.47, Math.PI * 0.06, 0, Math.PI * 0.8).rotateY(Math.PI), { at: [0, 0.165, -0.022], size: [0.965, 1.045, 1] });
    });
    // The visor is covered with real gold. It keeps the sun out, and mirrors the whole sky.
    const window = new Mesh(new SphereGeometry(0.2, 48, 32, Math.PI * 0.16, Math.PI * 0.68, Math.PI * 0.24, Math.PI * 0.47), visor);
    window.position.set(0, 0.165, 0.028);
    window.scale.set(1, 1.02, 1);
    const frame = createWorkbench();
    const edge: Point[] = Array.from({ length: 33 }, (_, i) => {
      const angle = (i / 32) * Math.PI * 2;
      // A rounded frame that follows the ball.
      const [x, y] = [0.182 * Math.sign(Math.cos(angle)) * Math.abs(Math.cos(angle)) ** 0.8, 0.142 * Math.sign(Math.sin(angle)) * Math.abs(Math.sin(angle)) ** 0.8];
      return [x, 0.17 + y, 0.028 + Math.sqrt(Math.max(0, 0.204 ** 2 - x * x - y * y))];
    });
    frame.add(steel, pipe(edge, 0.011, 96, 8));
    joints.head.add(window, frame.build().solid);
  }

  /** A bubble of glass in front, and a hard shell with a soft lining behind the head. */
  function addClearHelmet() {
    addJoint("head", body, [0, 0.6, 0], ({ add }) => {
      const back = (radius: number) => new SphereGeometry(radius, 64, 48, Math.PI * 1.03, Math.PI * 0.94, 0, Math.PI * 0.86);
      add(white, back(0.206), { at: [0, 0.168, -0.004] });
      add(lining, back(0.197), { at: [0, 0.168, 0.0] });
      // The rim that the glass is locked into, over the head from one side to the other.
      const rim = (radius: number, thick: number) => pipe(Array.from({ length: 41 }, (_, i): Point => {
        const angle = -0.24 * Math.PI + (i / 40) * Math.PI * 1.48;
        return [Math.cos(angle) * radius, 0.168 + Math.sin(angle) * radius, 0.012];
      }), thick, 160, 12);
      add(steel, rim(0.205, 0.0085));
      add(black, rim(0.1965, 0.006));
      add(stripe, rim(0.211, 0.004), { at: [0, 0, -0.022] });
      // The ring around the neck, with the lock on it.
      add(steel, turned(sharp([[-0.05, 0.15], [-0.05, 0.176], [-0.03, 0.184], [0.004, 0.184], [0.012, 0.176], [0.012, 0.15]]), "y", 72));
      add(dark, turned(sharp([[-0.022, 0.183], [-0.022, 0.188], [-0.006, 0.188], [-0.006, 0.183]]), "y", 72));
      add(ice, turned(sharp([[0.0105, 0.158], [0.0135, 0.158], [0.0135, 0.163], [0.0105, 0.163]]), "y", 72));
      for (const angle of [-0.9, 0, 0.9]) add(steel, box(0.05, 0.026, 0.016, 0.005), { at: [Math.sin(angle) * 0.19, -0.014, Math.cos(angle) * 0.19], turn: [0, angle, 0] });
      // Lamps on both sides, and the arm of the microphone.
      for (const side of [1, -1]) {
        add(dark, box(0.034, 0.1, 0.09, 0.012), { at: [side * 0.221, 0.2, -0.02] });
        add(steel, turned(sharp([[-0.008, 0.034], [0.01, 0.034], [0.01, 0.02]]), "x", 32), { at: [side * 0.232, 0.13, -0.02] });
        for (const y of [0.18, 0.222]) add(bright, ball(0.0095, 14), { at: [side * 0.221, y, 0.026], size: [1, 1, 0.4] });
      }
    });
    const glass = new Mesh(new SphereGeometry(0.199, 72, 48, Math.PI * 0.0, Math.PI, 0, Math.PI * 0.86), bubble);
    glass.position.set(0, 0.168, 0.006);
    glass.renderOrder = 5;
    joints.head.add(glass);
  }

  function hold(thing: Group, hand: "left" | "right", at: Point) {
    thing.position.set(...at);
    joints[`${hand}Elbow`].add(thing);
  }

  return {
    root,
    joints,
    hold,
    setPose({ head, body: lean, shoulders, elbows, hips, knees }: Pose) {
      joints.head.rotation.set(...head, "YXZ");
      joints.body.rotation.set(...lean);
      for (const [i, which] of (["left", "right"] as const).entries()) {
        const side = i ? -1 : 1;
        joints[`${which}Shoulder`].rotation.set(shoulders[i][0], shoulders[i][2] * -side, shoulders[i][1] * side, "ZXY");
        joints[`${which}Elbow`].rotation.x = elbows[i];
        joints[`${which}Hip`].rotation.set(hips[i][0], hips[i][2] * side, hips[i][1] * side, "ZXY");
        joints[`${which}Knee`].rotation.x = knees[i];
      }
    },
  };
}
export type Astronaut = ReturnType<typeof createAstronaut>;

/** A pose between two others. */
export function mixPoses(a: Pose, b: Pose, share: number): Pose {
  const mix = (from: number, to: number) => from + (to - from) * share;
  const mixPoint = (from: Point, to: Point) => from.map((one, i) => mix(one, to[i])) as Point;
  return {
    head: mixPoint(a.head, b.head),
    body: mixPoint(a.body, b.body),
    shoulders: [mixPoint(a.shoulders[0], b.shoulders[0]), mixPoint(a.shoulders[1], b.shoulders[1])],
    elbows: [mix(a.elbows[0], b.elbows[0]), mix(a.elbows[1], b.elbows[1])],
    hips: [mixPoint(a.hips[0], b.hips[0]), mixPoint(a.hips[1], b.hips[1])],
    knees: [mix(a.knees[0], b.knees[0]), mix(a.knees[1], b.knees[1])],
  };
}

/** A flat computer that astronauts hold in both hands. */
export function createTablet(paints: Paints) {
  const { add, build } = createWorkbench();
  add(paints.dark, box(0.3, 0.2, 0.016, 0.007));
  add(paints.yellow, box(0.32, 0.03, 0.02, 0.008), { at: [0, -0.1, 0] });
  const tablet = build().solid;
  const screen = new Mesh(
    new PlaneGeometry(0.27, 0.165),
    new MeshStandardMaterial({ color: "#000", emissive: "#7cc4ff", emissiveIntensity: 2.4 }),
  );
  screen.position.z = 0.0095;
  tablet.add(screen);
  return tablet;
}
