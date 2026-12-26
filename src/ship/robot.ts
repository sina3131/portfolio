import { Group, Mesh, PlaneGeometry, ShaderMaterial, SphereGeometry, Vector2 } from "three";
import { partNames, type Part as Piece } from "@/content/linkedin-assist";
import type { Paints } from "./paint";
import { around, ball, bar, box, pipe, sharp, turned, type Point } from "./shapes";
import { createWorkbench } from "./workbench";

/** The two eyes on the dark screen. They blink, and look at the visitor's hand. */
const face = {
  vertexShader: "varying vec2 spot; void main() { spot = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: /* glsl */ `
    uniform vec2 look;
    uniform float time, happy;
    varying vec2 spot;
    void main() {
      vec2 at = spot * vec2(1.0, 0.62) - look * vec2(0.13, 0.08);
      at.x = abs(at.x) - 0.33;
      float round = mod(time, 4.7), blink = 1.0 - 0.94 * exp(-pow((round - 4.4) * 14.0, 2.0));
      // A happy eye is an arch.
      vec2 eye = vec2(at.x / 0.13, at.y / (0.21 * blink));
      float open = 1.0 - smoothstep(0.86, 1.04, length(eye));
      float arch = 1.0 - smoothstep(0.03, 0.055, abs(length(vec2(at.x, at.y + 0.08)) - 0.15));
      arch *= step(-0.06, at.y);
      float light = mix(open, arch, happy);
      // The screen has thin lines, like every screen that somebody has repaired.
      light *= 0.82 + 0.18 * sin(spot.y * 150.0);
      float glow = 0.13 * exp(-dot(at, at) * 9.0);
      gl_FragColor = vec4(vec3(0.5, 1.0, 0.72) * (light * 1.25 + glow), 1.0);
      #include <colorspace_fragment>
    }
  `,
};

/** The parts inside the robot. They are the parts of LinkedIn Assist. */
const PIECES: Record<Piece, { at: Point; size: Point }> = {
  extension: { at: [0, 0.5, 0.12], size: [0.34, 0.12, 0.2] },
  web: { at: [-0.42, 0.12, 0.12], size: [0.16, 0.26, 0.22] },
  api: { at: [0, 0.08, 0], size: [0.3, 0.2, 0.3] },
  jobs: { at: [0.42, 0.12, 0.12], size: [0.16, 0.26, 0.22] },
  memory: { at: [-0.24, -0.34, 0.05], size: [0.28, 0.18, 0.28] },
  ai: { at: [0.24, -0.34, 0.05], size: [0.28, 0.18, 0.28] },
  model: { at: [0, -0.6, 0], size: [0.26, 0.12, 0.22] },
};
const WIRES: [Piece, Piece][] = [["extension", "api"], ["web", "api"], ["api", "jobs"], ["api", "memory"], ["api", "ai"], ["ai", "model"]];

/** The screen is a ball that is this much taller than wide, so that it lies on the egg. */
const TALL = 1.1;

/** A small robot that floats, about 2 tall. It stands for LinkedIn Assist: it listens, and writes a draft. */
export function createRobot(paints: Paints) {
  const { white, dark, steel, green, gold, black, grey, mint, red, rack, wire } = paints;
  const root = new Group();
  const plan = paints.createPlan();
  const shell = createWorkbench();
  const { add } = shell;
  // The body is an egg with a belt.
  const egg: [number, number][] = Array.from({ length: 25 }, (_, i) => {
    const angle = -Math.PI / 2 + (i / 24) * Math.PI;
    return [Math.sin(angle) * 0.95, Math.cos(angle) * (0.86 - 0.07 * Math.sin(angle))];
  });
  add(white, turned(egg.slice(0, 11), "y", 64));
  add(dark, turned(egg.slice(10, 12), "y", 64));
  add(white, turned(egg.slice(11), "y", 64));
  add(steel, turned(sharp([[-0.21, 0.86], [-0.21, 0.885], [-0.17, 0.885], [-0.17, 0.86]]), "y", 64));
  add(green, turned(sharp([[-0.05, 0.86], [-0.05, 0.875], [0.01, 0.872], [0.01, 0.855]]), "y", 64));
  // The frame around the face.
  const frame: Point[] = Array.from({ length: 41 }, (_, i) => {
    const angle = (i / 40) * Math.PI * 2;
    const round = (wave: number) => Math.sign(wave) * Math.abs(wave) ** 0.55;
    const [x, y] = [0.54 * round(Math.cos(angle)), 0.36 * round(Math.sin(angle))];
    return [x, y + 0.26, Math.sqrt(Math.max(0, 0.89 ** 2 - x * x - ((y + 0.26) / TALL) ** 2))];
  });
  add(steel, pipe(frame, 0.026, 160, 10));
  // Ears that listen, with a lamp, and an antenna on top.
  for (const side of [1, -1]) {
    add(grey, turned(sharp([[0, 0.2], [0.09, 0.2], [0.13, 0.16], [0.13, 0]]), "y", 32), { at: [side * 0.8, 0.22, 0], turn: [0, 0, side * -Math.PI / 2] });
    add(steel, turned(sharp([[0.13, 0.11], [0.15, 0.1], [0.15, 0]]), "y", 28), { at: [side * 0.8, 0.22, 0], turn: [0, 0, side * -Math.PI / 2] });
    add(mint, turned([[0.151, 0.05], [0.155, 0.0]], "y", 20), { at: [side * 0.8, 0.22, 0], turn: [0, 0, side * -Math.PI / 2] });
  }
  add(dark, turned(sharp([[0.92, 0.16], [0.98, 0.14], [1.0, 0.08]]), "y", 28));
  add(steel, bar([0, 0.98, 0], [0.05, 1.36, -0.03], 0.013, 10));
  add(red, ball(0.035, 14), { at: [0.05, 1.38, -0.03] });
  // Small jets around the bottom, so that it can turn, and a screen for its mood.
  for (const { y, z } of around(6)) add(steel, turned(sharp([[-0.72, 0.07], [-0.78, 0.09], [-0.78, 0.07], [-0.74, 0.05]]), "y", 18), { at: [y * 0.42, -0.04, z * 0.42] });
  add(black, box(0.3, 0.09, 0.02, 0.01), { at: [0, -0.37, 0.795], turn: [0.42, 0, 0] });
  for (let i = 0; i < 5; i++) add(i < 4 ? mint : rack, box(0.035, 0.045, 0.01, 0.003), { at: [-0.1 + i * 0.05, -0.37, 0.808], turn: [0.42, 0, 0] });
  add(gold, box(0.16, 0.3, 0.1, 0.03), { at: [0, -0.1, -0.84] });
  shell.leaveOut(mint, red);
  const { solid, ghost } = shell.build(plan);
  root.add(solid, ghost);

  // The screen is cut out of a ball, a little smaller than its frame.
  const screen = (radius: number, wide: number, top: number, bottom: number) => {
    const shape = new SphereGeometry(radius, 48, 32, Math.PI / 2 - wide, wide * 2, Math.PI / 2 - top, top + bottom);
    return shape.scale(1, TALL, 1);
  };
  const glass = new Mesh(screen(0.884, 0.655, 0.66, 0.075), black);
  const uniforms = { look: { value: new Vector2() }, time: { value: 0 }, happy: { value: 0 } };
  const eyes = new Mesh(screen(0.887, 0.56, 0.58, 0.02), new ShaderMaterial({ ...face, uniforms }));
  root.add(glass, eyes);

  // Two arms that are not fixed to anything. They float next to the body, held by magnets.
  const arms = [1, -1].map((side) => {
    const bench = createWorkbench();
    bench.add(white, turned([[-0.42, 0.075], [-0.36, 0.11], [-0.1, 0.1], [0.02, 0.06], [0.05, 0]], "y", 28));
    bench.add(green, turned(sharp([[-0.33, 0.11], [-0.33, 0.118], [-0.29, 0.118], [-0.29, 0.11]]), "y", 28));
    for (const x of [-0.045, 0, 0.045]) {
      bench.add(steel, bar([x, -0.42, 0], [x * 1.4, -0.52, 0.02], 0.018, 10));
      bench.add(dark, bar([x * 1.4, -0.52, 0.02], [x * 1.3, -0.6, 0.06], 0.017, 10));
    }
    const { solid: armSolid, ghost: armGhost } = bench.build(plan);
    const arm = new Group();
    arm.add(armSolid, armGhost);
    arm.position.set(side * 1.12, 0.02, 0.12);
    root.add(arm);
    return arm;
  });

  // The inside. Every part has a lamp that shines when it works.
  const pieces = {} as Record<Piece, Mesh>;
  const inside = createWorkbench();
  const words: Mesh[] = [];
  for (const [name, { at, size }] of Object.entries(PIECES) as [Piece, (typeof PIECES)[Piece]][]) {
    inside.add(rack, box(...size, 0.02), { at });
    const lamp = new Mesh(box(size[0] * 1.03, size[1] * 1.05, size[2] * 1.03, 0.02), paints.wire.clone());
    lamp.material.transparent = true;
    const word = paints.createWord(partNames[name], 0.062);
    word.position.set(at[0], at[1], at[2] + size[2] / 2 + 0.02);
    words.push(word);
    root.add(word);
    lamp.position.set(...at);
    pieces[name] = lamp;
    root.add(lamp);
  }
  const wires = WIRES.map(([a, b]) => {
    const [from, to] = [PIECES[a].at, PIECES[b].at];
    const middle = from.map((one, i) => (one + to[i]) / 2 + (i === 2 ? 0.16 : 0)) as Point;
    inside.add(wire, pipe([from, middle, to], 0.014, 24, 8));
    const spark = new Mesh(new SphereGeometry(0.035, 12, 10), paints.mint);
    root.add(spark);
    return { a, b, from, middle, to, spark };
  });
  root.add(inside.build().solid);

  // What it writes floats in front of it as lines of light.
  const draft = new Mesh(
    new PlaneGeometry(1.5, 1),
    new ShaderMaterial({
      vertexShader: "varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform float time;
        varying vec2 spot;
        float luck(float seed) { return fract(sin(seed * 91.3) * 4375.5); }
        void main() {
          float round = mod(time, 11.0), sheet = floor(time / 11.0);
          float row = floor(spot.y * 9.0), line = 8.0 - row;
          vec2 at = vec2(spot.x, fract(spot.y * 9.0));
          // Words of different lengths, written one after the other.
          float x = at.x * 26.0, seed = row * 13.0 + sheet * 7.0;
          float gap = step(0.18, luck(floor(x) + seed)) ;
          float end = 0.94 - 0.4 * step(6.5, line) - 0.22 * luck(seed);
          float written = clamp(round * 1.35 - line, 0.0, 1.0) * end;
          float edge = step(0.08, spot.x) * step(line, 7.5) * step(0.5, line);
          float ink = gap * edge * step(at.x, written) * smoothstep(0.28, 0.36, at.y) * (1.0 - smoothstep(0.62, 0.7, at.y));
          float pen = edge * exp(-pow((at.x - written) * 60.0, 2.0)) * step(0.02, written) * step(written, end - 0.001) * step(0.15, at.y) * step(at.y, 0.85);
          vec2 rim = min(spot, 1.0 - spot) * vec2(1.5, 1.0);
          float frame = 1.0 - smoothstep(0.004, 0.012, min(rim.x, rim.y));
          float fade = 1.0 - smoothstep(9.8, 10.8, round);
          float light = (0.035 + 0.75 * ink + 1.6 * pen) * fade + 0.4 * frame;
          light *= 0.86 + 0.14 * sin(spot.y * 260.0 - time * 9.0);
          gl_FragColor = vec4(0.5, 1.0, 0.72, light);
        }
      `,
      uniforms: { time: uniforms.time },
      transparent: true,
      depthWrite: false,
      side: 2,
    }),
  );
  draft.position.set(-1.6, 0.42, 0.75);
  draft.rotation.y = 0.5;
  draft.scale.setScalar(0.95);
  root.add(draft);

  let busy: readonly Piece[] = [];
  return {
    root,
    plan,
    /** Shows which parts work at the moment. */
    showWork: (parts: readonly Piece[]) => (busy = parts),
    /** "open" goes from 0 (closed) to 1 (the hull is glass). */
    update(time: number, look: { x: number; y: number }, isHappy: boolean, open: number) {
      uniforms.time.value = time;
      uniforms.look.value.set(look.x, look.y);
      uniforms.happy.value += ((isHappy ? 1 : 0) - uniforms.happy.value) * 0.15;
      eyes.visible = open < 0.5;
      draft.visible = open < 0.5;
      arms[0].rotation.set(-0.25 + 0.1 * Math.sin(time * 1.1), 0, 0.22 + 0.06 * Math.sin(time * 0.9));
      // The right hand writes in the air.
      arms[1].rotation.set(-1.25 + 0.12 * Math.sin(time * 5.1), 0.12 * Math.sin(time * 1.35 * Math.PI * 2), -0.35);
      arms.forEach((arm, i) => (arm.position.y = 0.02 + 0.03 * Math.sin(time * 1.3 + i * 2)));
      for (const word of words) word.visible = open > 0.5;
      for (const [name, lamp] of Object.entries(pieces) as [Piece, Mesh][]) {
        const isBusy = busy.includes(name);
        lamp.visible = open > 0.02;
        (lamp.material as typeof paints.wire).opacity = isBusy ? 0.75 + 0.2 * Math.sin(time * 4) : 0.08;
      }
      for (const { a, b, from, middle, to, spark } of wires) {
        spark.visible = open > 0.5 && busy.includes(a) && busy.includes(b);
        const share = 0.5 - 0.5 * Math.cos(time * 2.2);
        const at = (i: number) => (1 - share) ** 2 * from[i] + 2 * share * (1 - share) * (middle[i] * 2 - (from[i] + to[i]) / 2) + share ** 2 * to[i];
        spark.position.set(at(0), at(1), at(2));
      }
    },
  };
}
