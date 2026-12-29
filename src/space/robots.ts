import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, type Material, Mesh, Points, ShaderMaterial } from "three";
import type { Paints } from "@/ship/paint";
import { ball, bar, box, pipe, sharp, turned, type Point } from "@/ship/shapes";
import { createWorkbench } from "@/ship/workbench";
import type { Body, Settings } from "./bodies";
import { createHeadPlate, headAt, type Plate } from "./robot-head";

/** How big a robot is, how far from the middle, and how much the faces turn to us. */
const [SIZE, ASIDE, TO_US] = [0.56, 0.86, 0.52];
/** Where the neck bends. */
const NECK: Point = [0, -0.72, -0.18];

/** The dark glass of the face: from under the mouth to the brow, and widest at the eyes. */
const FACE = { from: 1.45, to: 7.4, wide: (v: number) => 0.62 + 0.55 * Math.min(1, Math.max(0, (v - 1.45) / 3.6)) ** 0.8 };

const faceVertex = "attribute vec2 place; varying vec2 at; void main() { at = place; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";
/** Two eyes, and a mouth of small bars that move with the voice. */
const faceFragment = /* glsl */ `
  uniform vec3 light;
  uniform float time, talks, call, seed;
  varying vec2 at;
  void main() {
    float round = mod(time + seed, 5.3), blink = 1.0 - 0.94 * exp(-pow((round - 4.6) * 13.0, 2.0));
    vec2 eye = vec2(abs(at.x) - 0.4, (at.y - 5.75) * 0.3);
    float soft = max(0.03, 1.5 * fwidth(at.x));
    float open = 1.0 - smoothstep(1.0 - soft * 4.0, 1.0 + soft * 4.0, length(vec2(eye.x / 0.13, eye.y / (0.2 * blink))));
    // They are happy when somebody points at them.
    float arch = (1.0 - smoothstep(0.03, 0.03 + soft * 1.6, abs(length(vec2(eye.x, eye.y + 0.06)) - 0.14))) * step(-0.05, eye.y);
    float shine = mix(open, arch, smoothstep(0.4, 0.9, call)) * (0.86 + 0.14 * sin(at.y * 60.0));
    shine += 0.16 * exp(-dot(eye, eye) * 16.0);
    float bars = at.x * 10.0, one = floor(bars) + 0.5;
    float loud = 0.5 + 0.5 * sin(one * 1.9 + time * 7.0) * sin(one * 0.7 - time * 4.3);
    float tall = 0.045 + talks * 0.4 * loud * exp(-one * one * 0.08);
    float bar = (1.0 - smoothstep(tall, tall + 0.09, abs(at.y - 3.0) * 0.6)) * smoothstep(0.42, 0.3, abs(fract(bars) - 0.5)) * step(abs(one), 4.0);
    shine += bar * (0.35 + 0.8 * talks) + 0.1 * talks * exp(-pow(at.x * 2.6, 2.0) - pow((at.y - 3.0) * 0.8, 2.0));
    gl_FragColor = vec4(light * shine * (1.5 + 0.5 * call), 1.0);
  }
`;

/** Who talks at the moment: 0 is the one on the left, 1 the one on the right. It goes over slowly. */
const TALKING = "float turnTo = smoothstep(-0.35, 0.35, sin(time * 0.42));";

/** Words on their way: small rings of light from one mouth to the other. */
const wordsVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float time, call, gap;
  varying vec3 tint;
  void main() {
    ${TALKING}
    // Half of the words belong to each of them, and are only seen while that one talks.
    float isRight = step(0.5, seed.x), side = mix(1.0, -1.0, isRight);
    float strength = mix(1.0 - turnTo, turnTo, isRight);
    float word = floor(seed.y * 5.0), share = fract(word / 5.0 + time * 0.16);
    float around = seed.z * 6.2831853;
    // A ring grows on its way, like sound does. A few grains drift between the rings.
    float loose = step(0.78, seed.w);
    float along = share + loose * (fract(seed.w * 91.0) - 0.5) * 0.24;
    float wide = 0.025 + 0.17 * pow(clamp(along, 0.0, 1.0), 0.8);
    wide *= mix(1.0 + 0.05 * sin(around * 3.0 + word * 2.0 + time), sqrt(fract(seed.w * 37.0)), loose);
    float bend = wide * wide * 1.6;
    vec3 place = vec3(side * (mix(-gap, gap, along) - bend * (1.0 - loose)), cos(around) * wide, sin(around) * wide);
    vec4 seen = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(projectionMatrix[1][1] * (7.0 + 7.0 * seed.w) / -seen.z, 1.2, 6.0);
    vec3 own = mix(vec3(1.0, 0.62, 0.26), vec3(0.45, 0.72, 1.0), isRight);
    tint = mix(own, vec3(1.0, 0.86, 0.6), 0.35) * strength * (1.0 + call) * mix(0.6, 0.45, loose);
    tint *= smoothstep(0.0, 0.1, along) * smoothstep(1.0, 0.72, along);
  }
`;
const grainFragment = "varying vec3 tint; void main() { vec2 at = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(tint * exp(-dot(at, at) * 3.0), 1.0); }";
const shines = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

const createSeeds = (count: number) => new BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4);

/** One robot: a head that can turn on its neck, and a collar that floats. */
function createTalker(paints: Paints, isWarm: boolean, shared: Record<string, { value: number }>) {
  const { white, dark, steel, stripe, yellow, black, grey, glass } = paints;
  const [accent, lamp] = isWarm ? [yellow, paints.warm] : [stripe, paints.ice];
  const root = new Group();
  const head = new Group();
  const [skull, body] = [createWorkbench(), createWorkbench()];
  const { add } = skull;
  const plate = (material: Material, settings: Plate) => add(material, createHeadPlate(settings).shape);
  /** The same plate on both sides of the head. */
  const both = (material: Material, { u, ...rest }: Plate) => {
    plate(material, { u, ...rest });
    plate(material, { u: (v) => u(v).map((one) => -one).reverse() as [number, number], ...rest });
  };
  const still = (from: number, to: number) => () => [from, to] as [number, number];
  const back = Math.PI;

  // What we see in the gaps between the plates.
  plate(dark, { u: still(-back, back), v: [0, 10], lift: -0.035, bevel: 0, round: 0 });
  // The face, and its frame.
  const face: Plate = { u: (v) => [-FACE.wide(v), FACE.wide(v)], v: [FACE.from, FACE.to], lift: 0.012, bevel: 0.06, round: 0.2 };
  plate(glass, face);
  const edge = Array.from({ length: 96 }, (_, i): Point => {
    const angle = (i / 96) * Math.PI * 2;
    const round = (wave: number) => Math.sign(wave) * Math.abs(wave) ** 0.42;
    const v = (FACE.from + FACE.to) / 2 + ((FACE.to - FACE.from) / 2 + 0.05) * round(Math.sin(angle));
    return headAt((FACE.wide(v) + 0.02) * round(Math.cos(angle)), v, 0.012).toArray();
  });
  add(steel, pipe([...edge, edge[0]], 0.024, 300, 10));

  // The top: a coloured stripe from the brow to the neck, and plates beside it.
  plate(accent, { u: still(-0.36, 0.36), v: [7.62, 9.55], lift: 0.034 });
  plate(accent, { u: still(back - 0.3, back + 0.3), v: [7.62, 9.55], lift: 0.034 });
  both(white, { u: still(0.42, 1.52), v: [7.62, 9.55], lift: 0.02 });
  both(white, { u: still(1.57, back - 0.36), v: [7.62, 9.55], lift: 0.02 });
  add(steel, turned(sharp([[1.0, 0.2], [1.055, 0.17], [1.075, 0.12], [1.075, 0]]), "y", 40), { at: [0, 0, -0.1] });
  add(lamp, turned([[1.077, 0.05], [1.085, 0]], "y", 24), { at: [0, 0, -0.1] });
  // The sides and the back.
  both(white, { u: (v) => [FACE.wide(v) + 0.09, 2.18], v: [4.1, 7.5], lift: 0.02 });
  plate(white, { u: still(2.24, back * 2 - 2.24), v: [4.7, 7.5], lift: 0.02 });
  plate(grey, { u: still(2.3, back * 2 - 2.3), v: [2.5, 4.55], lift: 0.012 });
  for (let i = 0; i < 5; i++) plate(black, { u: still(2.62, back * 2 - 2.62), v: [2.8 + i * 0.32, 2.94 + i * 0.32], lift: 0.022, round: 0.02, bevel: 0.01 });
  // The jaw is its own piece, with a line of colour.
  both(white, { u: (v) => [FACE.wide(Math.max(v, FACE.from)) + 0.09, 1.86], v: [1.75, 3.95], lift: 0.03 });
  both(accent, { u: (v) => [FACE.wide(v) + 0.2, 1.72], v: [2.62, 2.86], lift: 0.04, round: 0.02, bevel: 0.012 });
  plate(grey, { u: still(-1.7, 1.7), v: [0.55, 1.3], lift: 0.02 });
  for (const side of [1, -1]) {
    for (const [u, v] of [[0.52, 7.8], [1.42, 7.8], [1.67, 7.8], [2.7, 7.8], [0.56, 9.2], [2.08, 7.3], [2.08, 4.3], [1.36, 7.3], [1.76, 3.75], [1.74, 2.0], [1.05, 2.0]]) add(steel, ball(0.017, 8), { at: headAt(side * u, v, 0.024).toArray() });
    // The ear turns with the sound, and has a ring of light.
    const ear = { at: [side * 0.74, 0.06, -0.02] as Point, size: [side, 1, 1] as Point };
    add(dark, turned(sharp([[-0.04, 0.31], [0.06, 0.31], [0.09, 0.28], [0.09, 0.1]]), "x", 56), ear);
    add(steel, turned(sharp([[0.09, 0.265], [0.12, 0.255], [0.12, 0.225], [0.09, 0.215]]), "x", 56), ear);
    add(lamp, turned(sharp([[0.09, 0.2], [0.104, 0.2], [0.104, 0.178], [0.09, 0.178]]), "x", 56), ear);
    add(accent, turned(sharp([[0.09, 0.16], [0.13, 0.15], [0.15, 0.11], [0.15, 0.07]]), "x", 40), ear);
    add(steel, turned(sharp([[0.12, 0.07], [0.165, 0.06], [0.165, 0]]), "x", 28), ear);
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + 0.2;
      add(steel, ball(0.013, 8), { at: [side * 0.83, 0.06 + Math.sin(angle) * 0.29, -0.02 + Math.cos(angle) * 0.29] });
    }
    // One has antennas, the other one has fins.
    if (isWarm) {
      add(dark, bar([side * 0.86, 0.2, -0.14], [side * 0.87, 0.34, -0.22], 0.035, 14));
      add(steel, bar([side * 0.87, 0.34, -0.22], [side * 0.9, 1.02, -0.6], 0.013, 10));
      add(lamp, ball(0.032, 14), { at: [side * 0.9, 1.03, -0.605] });
    } else {
      add(white, box(0.05, 0.62, 0.17, 0.022), { at: [side * 0.86, 0.42, -0.24], turn: [-0.5, 0, 0] });
      add(lamp, box(0.056, 0.4, 0.022, 0.008), { at: [side * 0.86, 0.46, -0.262], turn: [-0.5, 0, 0] });
    }
  }
  head.add(skull.build().solid);

  const uniforms = { ...shared, light: { value: new Color(isWarm ? "#ffb45e" : "#6cc0ff") }, seed: { value: isWarm ? 0 : 2.2 }, talks: { value: 0 } };
  const { shape: pane, spots } = createHeadPlate({ ...face, lift: 0.018 });
  pane.setAttribute("place", spots);
  const lights = new Mesh(pane, new ShaderMaterial({ vertexShader: faceVertex, fragmentShader: faceFragment, uniforms, ...shines }));
  head.add(lights);

  // The neck: rubber that can bend, two pistons on each side, and cables behind.
  const bellows = Array.from({ length: 61 }, (_, i): [number, number] => [-1.5 + (i / 60) * 0.85, 0.27 + 0.022 * Math.sin(i * 0.95)]);
  body.add(black, turned(bellows, "y", 48), { at: [0, 0, -0.18] });
  for (const side of [1, -1]) {
    for (const [z, top] of [[0.1, 0.2], [-0.42, -0.4]]) {
      body.add(grey, bar([side * 0.36, -1.5, z], [side * 0.36, -1.08, (z + top) / 2], 0.05, 16));
      body.add(steel, bar([side * 0.36, -1.1, (z + top) / 2], [side * 0.34, -0.66, top], 0.026, 12));
    }
    body.add(accent, pipe([[side * 0.12, -1.52, -0.6], [side * 0.15, -1.25, -0.64], [side * 0.16, -0.95, -0.56], [side * 0.14, -0.6, -0.5]], 0.032, 32, 10));
  }
  // The collar, with a lamp all around. Below it are small jets, because nobody stands in space.
  const collar = { at: [0, 0, -0.14] as Point };
  body.add(steel, turned(sharp([[-1.5, 0.3], [-1.44, 0.5], [-1.47, 0.56], [-1.53, 0.57]]), "y", 72), collar);
  body.add(white, turned([[-1.92, 0.78], [-1.86, 0.84], [-1.76, 0.84], [-1.64, 0.74], [-1.55, 0.58], [-1.52, 0.55]], "y", 72), collar);
  body.add(accent, turned(sharp([[-1.8, 0.842], [-1.8, 0.858], [-1.75, 0.852], [-1.75, 0.836]]), "y", 72), collar);
  body.add(dark, turned(sharp([[-2.02, 0], [-2.02, 0.62], [-1.92, 0.78]]), "y", 72), collar);
  body.add(lamp, turned(sharp([[-1.955, 0.735], [-1.955, 0.76], [-1.93, 0.795], [-1.93, 0.76]]), "y", 72), collar);
  for (let i = 0; i < 10; i++) {
    const angle = (i / 10) * Math.PI * 2 + 0.3;
    body.add(steel, ball(0.022, 10), { at: [Math.sin(angle) * 0.7, -1.625, Math.cos(angle) * 0.7 - 0.14] });
    if (i % 2) body.add(steel, turned(sharp([[-2.02, 0.05], [-2.1, 0.08], [-2.1, 0.06], [-2.03, 0.03]]), "y", 18), { at: [Math.sin(angle) * 0.42, 0, Math.cos(angle) * 0.42 - 0.14] });
  }
  root.add(body.build().solid);

  // The head turns around the top of the neck, not around its own middle.
  const joint = new Group();
  joint.position.set(...NECK);
  head.position.set(...NECK).negate();
  joint.add(head);
  root.add(joint);
  return { root, joint, uniforms };
}

/** Face2face is what the name says: two robots, face to face, and one conversation at a time. */
export function createRobots({ paints, isSmall }: Settings): Body {
  const root = new Group();
  // On a phone the companies are close to each other, so the two need to be smaller and a little lower.
  const pair = new Group();
  pair.scale.setScalar(isSmall ? 0.84 : 1);
  pair.position.y = isSmall ? -0.16 : 0;
  root.add(pair);
  const shared = { time: { value: 0 }, call: { value: 0 } };
  const robots = [-1, 1].map((side) => {
    const { root: robot, ...rest } = createTalker(paints, side < 0, shared);
    robot.scale.setScalar(SIZE);
    robot.position.set(side * ASIDE, 0.3, 0);
    pair.add(robot);
    return { side, robot, ...rest };
  });

  const count = isSmall ? 1500 : 2800;
  const grains = new BufferGeometry();
  grains.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  grains.setAttribute("seed", createSeeds(count));
  const words = new Points(grains, new ShaderMaterial({ vertexShader: wordsVertex, fragmentShader: grainFragment, uniforms: { ...shared, gap: { value: 0.36 } }, ...shines }));
  words.position.set(0, 0.3 - 0.52 * SIZE, 0.22);
  words.frustumCulled = false;
  words.renderOrder = 3;
  pair.add(words);

  return {
    root,
    isReady: () => true,
    below: 1.02,
    update(time, call, camera) {
      shared.time.value = time;
      shared.call.value = call;
      const swing = Math.min(1, Math.max(0, (Math.sin(time * 0.42) + 0.35) / 0.7));
      const turnTo = swing * swing * (3 - 2 * swing);
      // We always see them from the side, or one would hide the other.
      root.rotation.y = Math.atan2(camera.x - root.position.x, camera.z - root.position.z) + 0.16 * Math.sin(time * 0.13);
      for (const { side, robot, joint, uniforms } of robots) {
        const talks = side < 0 ? 1 - turnTo : turnTo;
        uniforms.talks.value = talks * (0.75 + 0.25 * Math.sin(time * 5.1) * Math.sin(time * 1.7));
        robot.rotation.y = -side * (Math.PI / 2 - TO_US);
        robot.position.y = 0.3 + 0.018 * Math.sin(time * 0.8 + side);
        // The one who listens leans in and nods a little. The one who talks moves more. Both look at a visitor who points at them.
        const nod = 0.03 * Math.sin(time * 0.9 + side) + talks * 0.03 * Math.sin(time * 2.3) + (1 - talks) * 0.06;
        joint.rotation.set(nod, side * 0.62 * call + 0.05 * Math.sin(time * 0.37 + side), (1 - talks) * side * 0.05, "YXZ");
      }
    },
  };
}
