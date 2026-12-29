import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, Group, Matrix3, Mesh, Points, ShaderMaterial, Vector3 } from "three";
import type { Body, Settings } from "./bodies";
import { NOISE } from "./paint";

/** The one on the left is warm like a sun, and the one on the right is cool like a young star. */
const PEOPLE = [
  { side: -1, deep: "#2a0d05", light: "#ff9a4a", edge: "#ffb870", seed: 0 },
  { side: 1, deep: "#050f2c", light: "#5c9dff", edge: "#a6cdff", seed: 40 },
];
/** How big a person is, how far from the middle, and how much the faces turn to us. */
const [SIZE, ASIDE, TO_US] = [0.56, 0.84, 0.3];
/** Where the shoulders start to turn into dust, and where nothing is left. */
const [DUST_FROM, DUST_TO] = [-1.4, -2.2];

/** Reads the file from tools/people. It has half of every person, and the other half is its mirror. */
export function readPeople(file: ArrayBuffer) {
  const shapes: BufferGeometry[] = [];
  let at = 0;
  const take = (bytes: number) => {
    const start = at;
    at += Math.ceil(bytes / 4) * 4;
    return start;
  };
  while (at < file.byteLength) {
    const [points, count] = new Uint32Array(file, take(8), 2);
    const places = new Int16Array(file, take(points * 6), points * 3);
    const ways = new Int8Array(file, take(points * 4), points * 4);
    const corners = new Uint16Array(file, take(count * 2), count);

    const [allPlaces, allWays, allCorners] = [new Float32Array(points * 6), new Int8Array(points * 8), new Uint32Array(count * 2)];
    for (let i = 0; i < points * 2; i++) {
      const [from, mirror] = [i % points, i < points ? 1 : -1];
      for (let k = 0; k < 3; k++) allPlaces[i * 3 + k] = (places[from * 3 + k] / 10000) * (k ? 1 : mirror);
      for (let k = 0; k < 4; k++) allWays[i * 4 + k] = ways[from * 4 + k] * (k ? 1 : mirror);
    }
    allCorners.set(corners);
    // In a mirror the corners go the other way around.
    for (let i = 0; i < count; i++) allCorners[count + i] = corners[i - (i % 3) + (2 - (i % 3))] + points;

    const shape = new BufferGeometry();
    shape.setAttribute("position", new BufferAttribute(allPlaces, 3));
    shape.setAttribute("way", new BufferAttribute(allWays, 4, true));
    shape.setIndex(new BufferAttribute(allCorners, 1));
    shapes.push(shape);
  }
  return shapes;
}

let file: Promise<ArrayBuffer> | null = null;
const loadPeople = () =>
  (file ??= fetch("/space/people.bin").then((answer) => {
    if (answer.ok) return answer.arrayBuffer();
    file = null;
    throw new Error("No people today");
  }));

const personVertex = /* glsl */ `
  attribute vec4 way;
  varying vec3 own, out_, spot;
  varying float open;
  uniform mat3 toWorld;
  void main() {
    own = position;
    out_ = toWorld * way.xyz;
    open = way.w;
    vec4 world = modelMatrix * vec4(position, 1.0);
    spot = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

/** A person like dark glass, with a galaxy inside. The sun lights it from outside, and the words from the front. */
const personFragment = /* glsl */ `
  ${NOISE}
  uniform vec3 deep, light, edge, sun;
  uniform float time, call, seed, talks;
  varying vec3 own, out_, spot;
  varying float open;
  float stars(vec3 p, float many) {
    vec3 cell = floor(p), at = fract(p) - 0.5;
    float luck = hash(cell + seed);
    vec3 off = (vec3(hash(cell + 3.1), hash(cell + 7.7), hash(cell + 11.3)) - 0.5) * 0.5;
    float far = length(at - off), soft = max(0.09, 1.4 * length(fwidth(p)));
    return step(many, luck) * smoothstep(soft, 0.0, far) * (0.55 + 0.45 * sin(time * (0.7 + 2.0 * luck) + luck * 60.0)) * min(1.0, 0.02 / (soft * soft));
  }
  void main() {
    // The shoulders turn into dust.
    float gone = smoothstep(${DUST_FROM.toFixed(2)}, ${DUST_TO.toFixed(2)}, own.y);
    float grain = 0.62 * noise(own * 5.0 + seed) + 0.38 * noise(own * 21.0 - vec3(0.0, time * 0.15, 0.0));
    float left = grain - gone * 1.12 + 0.12;
    if (left < 0.0) discard;

    vec3 n = normalize(out_), us = normalize(cameraPosition - spot);
    float face = clamp(dot(n, us), 0.0, 1.0);
    // What is inside moves less than the surface when we move, so it looks deep.
    vec3 inside = own - 0.55 * us * vec3(1.0, 0.6, 1.0) * (0.35 + 0.65 * face);
    float gas = cloud(inside * 1.5 + vec3(seed, time * 0.025, 0.0));
    float lanes = 1.0 - abs(2.0 * noise(inside * 2.6 + 2.4 * gas + seed) - 1.0);
    float bright = smoothstep(0.34, 0.72, gas);
    vec3 galaxy = deep * (0.25 + 1.5 * gas) + light * (0.5 * bright * bright + 0.42 * pow(lanes, 9.0) * (0.25 + bright));
    galaxy += edge * (5.0 * stars(inside * 8.0, 0.8) + 3.0 * stars(inside * 17.0 + 5.0, 0.72));

    float day = dot(n, sun);
    float shade = 0.3 + 0.7 * open;
    vec3 color = galaxy * shade * (0.5 + 0.5 * face);
    // Sunlight on the skin, and a small shine on what is smooth.
    color += mix(light, vec3(1.0, 0.95, 0.88), 0.35) * pow(smoothstep(-0.25, 1.0, day), 1.7) * 0.31 * open * open;
    vec3 half_ = normalize(sun + us);
    color += edge * (0.5 * pow(max(0.0, dot(n, half_)), 42.0) + 0.1 * pow(max(0.0, dot(n, half_)), 9.0)) * open;
    // The edge shines, like a planet with air.
    float rim = pow(1.0 - max(face, 0.12), 3.2);
    color += edge * rim * (0.55 + 0.9 * max(0.0, day + 0.35)) * (0.35 + 0.65 * open);
    // The words of the other one light the face, and the own ones shine from the mouth.
    float mouth = length((own - vec3(0.0, -0.54, 0.9)) * vec3(1.0, 1.4, 1.0));
    float front = max(0.0, own.z) * smoothstep(-1.2, -0.3, own.y);
    color += vec3(1.0, 0.8, 0.5) * (talks * 0.75 * exp(-mouth * mouth * 26.0) + (1.0 - talks) * 0.16 * front * front) * (0.4 + 0.6 * face);
    // The last grains glow before they fly away.
    color += edge * 1.5 * smoothstep(0.09, 0.0, left) * smoothstep(0.02, 0.3, gone);
    gl_FragColor = vec4(color * (1.0 + 0.45 * call), 1.0);
  }
`;

/** Who talks at the moment: 0 is the one on the left, 1 the one on the right. It goes over slowly. */
const TALKING = "float turnTo = smoothstep(-0.35, 0.35, sin(time * 0.42));";

/** Dust that leaves the shoulders, and sinks and spreads. */
const dustVertex = /* glsl */ `
  attribute vec4 seed;
  uniform float time, call;
  uniform vec3 light, edge;
  varying vec3 tint;
  void main() {
    float age = fract(seed.x + time * (0.016 + 0.016 * seed.y));
    vec3 place = position;
    place.y -= age * (0.35 + 0.75 * seed.z);
    place.xz *= 1.0 + 0.22 * age;
    place += 0.09 * age * vec3(sin(time * 0.4 + seed.w * 40.0), 0.0, cos(time * 0.33 + seed.z * 40.0));
    vec4 seen = modelViewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * seen;
    gl_PointSize = clamp(projectionMatrix[1][1] * (4.0 + 9.0 * seed.w * seed.w) / -seen.z, 1.0, 5.0);
    tint = mix(light, edge, seed.y) * smoothstep(0.0, 0.12, age) * pow(1.0 - age, 1.6) * (0.2 + 0.9 * seed.w * seed.w) * (1.0 + call);
  }
`;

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

/** Face2face is what the name says: two people, and one conversation at a time. */
export function createPeople({ sun, isSmall, onReady }: Settings): Body {
  const root = new Group();
  // On a phone the companies are close to each other, so the two need to be smaller and a little lower.
  const pair = new Group();
  pair.scale.setScalar(isSmall ? 0.84 : 1);
  pair.position.y = isSmall ? -0.16 : 0;
  root.add(pair);
  const shared = { time: { value: 0 }, call: { value: 0 } };
  let isReady = false;

  const people = PEOPLE.map(({ side, deep, light, edge, seed }) => {
    const uniforms = {
      ...shared,
      sun,
      deep: { value: new Color(deep) },
      light: { value: new Color(light) },
      edge: { value: new Color(edge) },
      seed: { value: seed },
      talks: { value: 0 },
      toWorld: { value: new Matrix3() },
    };
    const holder = new Group();
    holder.scale.setScalar(SIZE);
    holder.position.set(side * ASIDE, 0.26, 0);
    pair.add(holder);
    return { side, uniforms, holder };
  });

  loadPeople()
    .then((bytes) => {
      readPeople(bytes).forEach((shape, i) => {
        const { uniforms, holder } = people[i];
        const person = new Mesh(shape, new ShaderMaterial({ vertexShader: personVertex, fragmentShader: personFragment, uniforms }));
        person.onBeforeRender = () => uniforms.toWorld.value.setFromMatrix4(person.matrixWorld).multiplyScalar(1 / person.getWorldScale(size).x);
        holder.add(person, createDust(shape, uniforms, isSmall ? 1500 : 3200));
      });
    })
    // Without the file there are still the words between them, and the name below.
    .catch(() => {})
    .finally(() => {
      isReady = true;
      onReady();
    });
  const size = new Vector3();

  const count = isSmall ? 1500 : 2800;
  const grains = new BufferGeometry();
  grains.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  grains.setAttribute("seed", createSeeds(count));
  const words = new Points(grains, new ShaderMaterial({ vertexShader: wordsVertex, fragmentShader: grainFragment, uniforms: { ...shared, gap: { value: 0.3 } }, ...shines }));
  words.position.set(0, 0.26 - 0.54 * SIZE, 0.14);
  words.frustumCulled = false;
  words.renderOrder = 3;
  pair.add(words);

  return {
    root,
    isReady: () => isReady,
    below: 1.02,
    update(time, call, camera) {
      shared.time.value = time;
      shared.call.value = call;
      const swing = Math.min(1, Math.max(0, (Math.sin(time * 0.42) + 0.35) / 0.7));
      const turnTo = swing * swing * (3 - 2 * swing);
      // We always see them from the side, or one would hide the other.
      root.rotation.y = Math.atan2(camera.x - root.position.x, camera.z - root.position.z) + 0.16 * Math.sin(time * 0.13);
      for (const { side, uniforms, holder } of people) {
        const talks = side < 0 ? 1 - turnTo : turnTo;
        uniforms.talks.value = talks * (0.72 + 0.28 * Math.sin(time * 5.1) * Math.sin(time * 1.7));
        // The one who listens leans in and nods a little. The one who talks moves more.
        const nod = 0.02 * Math.sin(time * 0.9 + side) + talks * 0.025 * Math.sin(time * 2.3) + (1 - talks) * 0.05;
        holder.rotation.set(nod, -side * (Math.PI / 2 - TO_US) + 0.03 * Math.sin(time * 0.37 + side), 0, "YXZ");
      }
    },
  };
}

function createDust(shape: BufferGeometry, uniforms: Record<string, { value: unknown }>, count: number) {
  const from = shape.getAttribute("position");
  const low = Array.from({ length: from.count }, (_, i) => i).filter((i) => from.getY(i) < DUST_FROM + 0.1);
  const places = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const at = low[Math.floor(Math.random() * low.length)];
    places.set([from.getX(at), from.getY(at), from.getZ(at)], i * 3);
  }
  const grains = new BufferGeometry();
  grains.setAttribute("position", new BufferAttribute(places, 3));
  grains.setAttribute("seed", createSeeds(count));
  const dust = new Points(grains, new ShaderMaterial({ vertexShader: dustVertex, fragmentShader: grainFragment, uniforms, ...shines }));
  dust.frustumCulled = false;
  dust.renderOrder = 3;
  return dust;
}
