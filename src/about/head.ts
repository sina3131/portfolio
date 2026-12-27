import { BufferAttribute, BufferGeometry, CatmullRomCurve3, DoubleSide, Group, Mesh, MeshPhysicalMaterial, SRGBColorSpace, TextureLoader, TubeGeometry, Vector3 } from "three";
import type { Paints } from "@/ship/paint";
import { bar, box, pipe, sharp, turned } from "@/ship/shapes";
import { createWorkbench } from "@/ship/workbench";
import { isSmallScreen } from "@/universe/maps";
import { loft, mix, smooth } from "./loft";

/** How the file from tools/head is built up: where the head is on the photo, the edge of the hood, and the depth. */
const RIM = 96;
/** The net of points on the face: how many, where it starts, and how far they are apart, in metres. */
const [COLUMNS, ROWS] = [103, 151];
const PIXEL = 0.0007401;
const [NET_LEFT, NET_TOP, STEP] = [-102 * PIXEL, 172 * PIXEL, 2 * PIXEL];
/** The depth where the hood is. */
const NOTHING = -32768;

/** The round top of the head and the jaw, in metres: the middle, and half of the size. The hood lies around both. */
const SKULL = { at: [0, 0.036, -0.012], half: [0.083, 0.102, 0.103] };
const JAW = { at: [0, -0.034, 0.012], half: [0.07, 0.07, 0.076] };
/** Everything around the head is seen from this point inside of it. */
const MIDDLE = new Vector3(0, 0.008, 0);

/** How far the cloth is from the middle, in every direction. */
function hoodSize(way: Vector3) {
  // Two balls that melt together where they meet.
  let sum = 0;
  for (const { at, half } of [SKULL, JAW]) {
    const [a, b, c] = [0, 1, 2].map((i) => way.getComponent(i) / half[i]);
    const [x, y, z] = [0, 1, 2].map((i) => (MIDDLE.getComponent(i) - at[i]) / half[i]);
    const [square, half2, rest] = [a * a + b * b + c * c, a * x + b * y + c * z, x * x + y * y + z * z - 1];
    const far = (-half2 + Math.sqrt(Math.max(0, half2 * half2 - square * rest))) / square;
    sum += far ** 14;
  }
  return sum ** (1 / 14);
}

/**
 * Alisina's head. The face is a photo on the shape that was measured in it, with the light of the photo
 * taken out, so that the sun and the lamps of the helmet light it like everything else here. A photo has
 * no other side, so the head wears what astronauts really wear under a helmet: a cloth hood with
 * headphones. It covers everything that the photo does not show, and nobody has to invent it.
 *
 * The middle between the ears is the middle of the head. It looks along the z axis.
 */
export async function createHead(paints: Paints) {
  const [map, file] = await Promise.all([
    new TextureLoader().loadAsync(`/about/alisina${isSmallScreen() ? "-small" : ""}.webp`),
    fetch("/about/alisina.bin").then((answer) => {
      if (!answer.ok) throw new Error("No head today");
      return answer.arrayBuffer();
    }),
  ]);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 8;
  const toPhoto = new Float32Array(file, 0, 8);
  const numbers = new Int16Array(file, 32);
  const rim = Array.from({ length: RIM }, (_, i) => new Vector3().fromArray(numbers, i * 3).divideScalar(100000));
  const depth = numbers.subarray(RIM * 3);

  const head = new Group();
  const face = new Mesh(createFaceShape(depth, toPhoto), createSkin(map));
  face.castShadow = face.receiveShadow = true;
  head.add(face, createHood(rim, paints));
  return head;
}

function createFaceShape(depth: Int16Array, toPhoto: Float32Array) {
  const places = new Float32Array(COLUMNS * ROWS * 3);
  const spots = new Float32Array(COLUMNS * ROWS * 2);
  const corners: number[] = [];
  for (let row = 0; row < ROWS; row++) {
    for (let column = 0; column < COLUMNS; column++) {
      const i = row * COLUMNS + column;
      if (depth[i] === NOTHING) continue;
      const at = [NET_LEFT + column * STEP, NET_TOP - row * STEP, (depth[i] / 100) * PIXEL];
      const [across, down] = [0, 4].map((line) => at.reduce((sum, one, k) => sum + one * toPhoto[line + k], toPhoto[line + 3]));
      places.set(at, i * 3);
      spots.set([across, 1 - down], i * 2);
      const [left, above, both] = [i - 1, i - COLUMNS, i - COLUMNS - 1];
      if (!row || !column || [left, above, both].some((one) => depth[one] === NOTHING)) continue;
      corners.push(i, above, left, above, both, left);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(places, 3));
  shape.setAttribute("uv", new BufferAttribute(spots, 2));
  shape.setIndex(corners);
  shape.computeVertexNormals();
  return shape;
}

/** Light goes a little way into skin and comes out red, so the edge of a shadow on a face is soft and warm. */
function createSkin(map: MeshPhysicalMaterial["map"]) {
  const skin = new MeshPhysicalMaterial({ map, color: "#dde1e6", roughness: 0.55, specularIntensity: 0.6, bumpMap: map, bumpScale: 0.2, envMapIntensity: 0.55, side: DoubleSide });
  skin.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 ahead;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nahead = normalMatrix * vec3(0.0, 0.0, 1.0);");
    // Hair and eyebrows are not shiny like skin.
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <lights_physical_fragment>",
      `#include <lights_physical_fragment>
      float isSkin = smoothstep(0.02, 0.16, max(diffuseColor.r, diffuseColor.g));
      material.specularColor *= mix(0.08, 1.0, isSkin);
      material.roughness = mix(0.7, material.roughness, isSkin);`,
    ).replace(
      "#include <lights_physical_pars_fragment>",
      `#include <lights_physical_pars_fragment>
      varying vec3 ahead;
      void lightSkin(const in IncidentLight light, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
        // The helmet is open in front only. Light from behind can't reach the face.
        IncidentLight directLight = light;
        directLight.color *= smoothstep(-0.2, 0.3, dot(light.direction, normalize(ahead)));
        RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
        float towards = dot(geometryNormal, directLight.direction);
        vec3 depth = vec3(0.5, 0.3, 0.24);
        vec3 soft = clamp((towards + depth) / ((1.0 + depth) * (1.0 + depth)), 0.0, 1.0) - clamp(towards, 0.0, 1.0);
        reflectedLight.directDiffuse += max(soft, vec3(-0.12)) * directLight.color * BRDF_Lambert(material.diffuseColor);
      }
      #undef RE_Direct
      #define RE_Direct lightSkin`,
    );
  };
  return skin;
}

/** The hood, the headphones, the microphone, and the collar that goes down into the suit. */
function createHood(rim: Vector3[], paints: Paints) {
  const cloth = paints.suit("#dfe3ea");
  const middlePart = paints.suit("#20293a");
  // Deep inside a helmet, less light arrives from the sky.
  for (const one of [cloth, middlePart]) one.envMapIntensity = 0.5;
  const { black, dark, steel, grey } = paints;
  const { add, build } = createWorkbench();

  // The edge lies on the face, so the cloth starts there and goes out to its own shape.
  const ways = rim.map((point) => point.clone().sub(MIDDLE));
  add(cloth, loft(ways, hoodSize, { middle: MIDDLE, lift: -0.002, settle: 0.42, rings: 40 }));
  const edge = new CatmullRomCurve3(rim.map((point, i) => point.clone().addScaledVector(ways[i].clone().normalize(), 0.0014)), true);
  add(middlePart, new TubeGeometry(edge, 260, 0.0052, 12, true));

  // Where two pieces of cloth meet, somebody has sewn a soft edge over it: one over the head on each side.
  const seam = (side: number, from: number, to: number) =>
    Array.from({ length: 41 }, (_, i): [number, number, number] => {
      const angle = mix(from, to, i / 40);
      const way = new Vector3(side * 0.42, Math.sin(angle), Math.cos(angle)).normalize();
      return way.multiplyScalar(hoodSize(way) + 0.0008).add(MIDDLE).toArray();
    });
  for (const side of [1, -1]) add(middlePart, pipe(seam(side, 1.8, 3.6), 0.0016, 120, 6));

  for (const side of [1, -1]) {
    // A headphone: a soft ring, a shell, and a cap.
    const at: [number, number, number] = [side * 0.077, 0.0, -0.012];
    const put = { at, turn: [0, side * 0.1, side * -0.04] as [number, number, number], size: [side, 1.18, 1] as [number, number, number] };
    add(black, turned([[0, 0.034], [0.004, 0.0385], [0.011, 0.039], [0.016, 0.034]], "x", 40), put);
    add(dark, turned([[0.012, 0.034], [0.02, 0.033], [0.025, 0.028], [0.0265, 0.018], [0.0265, 0]], "x", 40), put);
    add(steel, turned(sharp([[0.0262, 0.021], [0.0276, 0.021], [0.0276, 0.0185], [0.0262, 0.0185]]), "x", 40), put);
  }
  // Two microphones, because one of them may break. They stay below the mouth.
  for (const side of [1, -1]) {
    add(black, pipe([[side * 0.092, -0.03, 0.0], [side * 0.084, -0.062, 0.036], [side * 0.058, -0.078, 0.078], [side * 0.032, -0.078, 0.101]], 0.0019, 50, 8));
    add(dark, pipe([[side * 0.033, -0.078, 0.1], [side * 0.026, -0.0775, 0.1045], [side * 0.019, -0.077, 0.107]], 0.0044, 16, 12));
  }
  add(grey, box(0.012, 0.02, 0.006, 0.002), { at: [0.0935, -0.026, 0.0], turn: [0, 0, 0.2] });
  add(grey, box(0.012, 0.02, 0.006, 0.002), { at: [-0.0935, -0.026, 0.0], turn: [0, 0, -0.2] });

  // The collar. Air has to be able to go around the neck, so the cloth has ribs.
  const ribs = Array.from({ length: 61 }, (_, i): [number, number] => {
    const share = i / 60;
    return [mix(-0.2, -0.06, share), mix(0.088, 0.057, smooth(share)) + 0.0016 * Math.sin(share * 60)];
  });
  add(middlePart, turned(ribs, "y", 56), { at: [0, 0, -0.022], size: [1, 1, 1.08] });
  add(black, bar([0.094, -0.03, -0.02], [0.1, -0.19, -0.04], 0.0028, 8));
  return build().solid;
}

