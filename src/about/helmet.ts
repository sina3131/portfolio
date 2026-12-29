import { CatmullRomCurve3, Color, CustomBlending, DoubleSide, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, type Object3D, OneFactor, OneMinusSrcAlphaFactor, PointLight, ShaderMaterial, TubeGeometry, Vector3 } from "three";
import type { Paints } from "@/ship/paint";
import { ball, box, pipe, sharp, turned, type Point } from "@/ship/shapes";
import { createWorkbench } from "@/ship/workbench";
import { loft, mix, smooth } from "./loft";

/** Half of the size of the shell, in metres. It sits close around the head, so the face fills the window. */
const [WIDE, TALL, DEEP] = [0.139, 0.17, 0.163];
/** A little more square than an egg. */
const SQUARE = 2.35;
const MIDDLE = new Vector3(0, 0.016, -0.004);
/** Half of the size of the window, and how much further down than the middle it hangs. */
const WINDOW = { wide: 0.12, tall: 0.127, down: 0.002 };

const shellSize = (way: Vector3) => (Math.abs(way.x / WIDE) ** SQUARE + Math.abs(way.y / TALL) ** SQUARE + Math.abs(way.z / DEEP) ** SQUARE) ** (-1 / SQUARE);
const at = (way: Vector3, size: number) => way.clone().multiplyScalar(shellSize(way) * size).add(MIDDLE);

/** The two eyes on the head from `head.ts`, in metres. */
const EYES = [new Vector3(-0.031, 0.029, 0.066), new Vector3(0.034, 0.029, 0.066)];

/** The edge of the window, as ways out of the middle. "grow" makes it bigger or smaller. */
function windowEdge(grow = 1, count = 128) {
  return Array.from({ length: count }, (_, i) => {
    const angle = Math.PI / 2 - (i / count) * Math.PI * 2;
    const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.78;
    const [x, y] = [round(Math.cos(angle)) * WINDOW.wide * grow, round(Math.sin(angle)) * WINDOW.tall * grow - WINDOW.down];
    // The point of the shell that lies straight behind this point of the window.
    const z = DEEP * Math.max(0.02, 1 - Math.abs(x / WIDE) ** SQUARE - Math.abs(y / TALL) ** SQUARE) ** (1 / SQUARE);
    return new Vector3(x, y, z);
  });
}

/** A tube that goes once around the window. */
function frame(grow: number, size: number, radius: number) {
  const points = windowEdge(grow).map((way) => at(way.normalize(), size));
  return new TubeGeometry(new CatmullRomCurve3(points, true), 280, radius, 12, true);
}

/**
 * The helmet of the suit that people come close to. "scale" is how big one metre is where the helmet
 * goes, because the reach of a lamp does not grow with the things around it.
 */
export function createHelmet(paints: Paints, sun: Vector3, scale: number) {
  const root = new Group();
  const shell = new MeshPhysicalMaterial({ color: "#eceff4", roughness: 0.34, clearcoat: 0.8, clearcoatRoughness: 0.12 });
  const lining = new MeshStandardMaterial({ color: "#141a24", roughness: 0.95, side: DoubleSide, envMapIntensity: 0.3 });
  const glow = new MeshStandardMaterial({ color: "#000000", emissive: "#ffe9cf", emissiveIntensity: 1.1 });
  const { steel, black, dark, grey, bright } = paints;
  // Real gold, as thin as air. The dark sky above would make a perfect mirror black, so this one is not perfect.
  const gold = new MeshPhysicalMaterial({ color: "#f0ab3e", metalness: 0.45, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, side: DoubleSide });
  const stripe = paints.suit("#24406f");
  const { add, build } = createWorkbench();
  const collar = createWorkbench();

  // The shell, and the soft lining on its inside.
  const edge = windowEdge();
  add(shell, loft(edge, shellSize, { middle: MIDDLE, rings: 72 }));
  add(lining, loft(windowEdge(0.99), (way) => shellSize(way) * 0.93, { middle: MIDDLE, rings: 40 }));

  // The frame of the window, from the outside in: the shell gets thicker, then metal, rubber, and a line of light.
  add(shell, frame(1.035, 1.0, 0.0062));
  add(steel, frame(0.985, 1.012, 0.0028));
  add(black, frame(0.957, 0.995, 0.0044));
  add(lining, frame(0.95, 0.955, 0.007));
  add(glow, frame(0.897, 0.955, 0.0012));

  // A gold shade against the sun, pushed up over the head.
  const shade = (grow: number) => {
    const edges = Array.from({ length: 96 }, (_, i) => {
      const angle = (i / 96) * Math.PI * -2;
      const round = (value: number) => Math.sign(value) * Math.abs(value) ** 0.6;
      return { across: round(Math.cos(angle)) * 1.02, up: 1.32 + round(Math.sin(angle)) * 0.33 * grow };
    });
    return edges.map(({ across, up }) => new Vector3(Math.sin(across) * 0.95, Math.sin(up) * Math.cos(across * 0.6), Math.cos(up)).normalize());
  };
  add(gold, patch(shade(1), 1.034));
  add(steel, new TubeGeometry(new CatmullRomCurve3(shade(1).map((way) => at(way, 1.032)), true), 200, 0.0024, 8, true));

  for (const side of [1, -1]) {
    // The joint that the shade turns around, and the arm that holds it.
    const joint = { at: [side * 0.137, 0.022, -0.02] as Point, size: [side, 1, 1] as Point };
    add(shell, turned([[-0.01, 0.041], [0.004, 0.04], [0.009, 0.035], [0.009, 0.03]], "x", 56), joint);
    add(dark, turned(sharp([[0.004, 0.03], [0.0075, 0.029], [0.0075, 0]]), "x", 48), joint);
    add(steel, turned(sharp([[0.0075, 0.02], [0.0115, 0.019], [0.0115, 0.013], [0.009, 0.012], [0.009, 0]]), "x", 48), joint);
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + 0.3;
      add(steel, ball(0.0021, 8), { at: [side * 0.1448, 0.022 + Math.sin(angle) * 0.0247, -0.02 + Math.cos(angle) * 0.0247] });
    }
    const arm = Array.from({ length: 15 }, (_, i): Point => {
      const share = i / 14;
      return at(new Vector3(side * mix(1, 0.8, share), mix(0.2, 1.05, share), mix(-0.05, 0.12, share)).normalize(), 1.035).toArray();
    });
    add(steel, pipe(arm, 0.0042, 60, 10));

    // Lamps for work in the dark, low on both cheeks.
    const lamp = at(new Vector3(side * 0.92, 0.72, 0.42).normalize(), 1.03).toArray();
    add(dark, box(0.02, 0.026, 0.05, 0.007), { at: lamp, turn: [-0.2, side * 0.28, side * 0.42] });
    add(bright, ball(0.0062, 16), { at: [lamp[0] + side * 0.0065, lamp[1] + 0.004, lamp[2] + 0.024], size: [1, 1, 0.45] });
    // A blue line, and openings for the air behind it.
    const line = Array.from({ length: 21 }, (_, i): Point => {
      const angle = mix(-0.95, -0.12, i / 20);
      return at(new Vector3(side * Math.cos(angle) * 0.96, Math.sin(angle), -0.32).normalize(), 1.0).toArray();
    });
    add(stripe, pipe(line, 0.003, 60, 8));
    for (let i = 0; i < 4; i++) add(black, box(0.006, 0.022, 0.0045, 0.0015), { at: at(new Vector3(side * 0.94, -0.42 - i * 0.012, -0.5 - i * 0.075).normalize(), 0.998).toArray(), turn: [0.25, side * -0.55, side * -0.25] });
  }

  // Below the chin: a hose for air on each side, and a valve.
  add(dark, turned(sharp([[0, 0.013], [0.007, 0.013], [0.007, 0.009], [0.01, 0.008], [0.01, 0]]), "y", 28), { at: at(new Vector3(0, -0.77, 0.64).normalize(), 0.995).toArray(), turn: [2.2, 0, 0] });
  for (const side of [1, -1]) add(grey, turned(sharp([[0, 0.0075], [0.008, 0.0075], [0.008, 0]]), "y", 20), { at: at(new Vector3(side * 0.36, -0.77, 0.58).normalize(), 0.995).toArray(), turn: [2.2, 0, side * 0.4] });

  // The neck: rubber that can bend, and the ring that locks the helmet to the suit.
  const bellows = Array.from({ length: 49 }, (_, i): [number, number] => {
    const share = i / 48;
    return [mix(-0.156, -0.1, share), mix(0.137, 0.121, smooth(share)) + 0.002 * Math.sin(share * 30)];
  });
  collar.add(black, turned(bellows, "y", 96), { at: [0, 0, -0.004] });
  collar.add(shell, turned([[-0.187, 0.14], [-0.187, 0.16], [-0.184, 0.1655], [-0.178, 0.168], [-0.16, 0.168], [-0.153, 0.165], [-0.149, 0.158], [-0.148, 0.15], [-0.15, 0.13]], "y", 128));
  collar.add(steel, turned(sharp([[-0.1745, 0.1675], [-0.1745, 0.1705], [-0.1635, 0.1705], [-0.1635, 0.1675]]), "y", 128));
  collar.add(stripe, turned(sharp([[-0.199, 0.14], [-0.199, 0.16], [-0.187, 0.161], [-0.187, 0.14]]), "y", 128));
  for (const angle of [-1.15, 0, 1.15]) {
    const [x, z] = [Math.sin(angle), Math.cos(angle)];
    collar.add(dark, box(0.04, 0.019, 0.011, 0.004), { at: [x * 0.17, -0.169, z * 0.17], turn: [0, angle, 0] });
    collar.add(steel, box(0.026, 0.006, 0.005, 0.002), { at: [x * 0.1765, -0.169, z * 0.1765], turn: [0, angle, 0] });
  }
  const helmet = build().solid;
  // The edge of the window would draw a hard line of shadow across the face.
  helmet.traverse((thing) => (thing.castShadow = false));
  root.add(helmet, collar.build().solid);

  // ---- The glass ----
  const glass = createGlass(sun);
  const pane = new Mesh(loft(windowEdge(0.965), (way) => shellSize(way) * 0.985, { middle: MIDDLE, rings: 36, isWindow: true }), glass);
  pane.renderOrder = 5;
  root.add(pane);

  // Small lamps in the frame light the face behind the dark glass. They are weak, and warmer than the sky.
  for (const [x, y, z, power] of [[0.085, 0.1, 0.1, 0.075], [-0.085, 0.1, 0.1, 0.05], [0, -0.085, 0.135, 0.045]]) {
    const lamp = new PointLight("#ffe6cd", power, 0.42 * scale, 1.6);
    lamp.position.set(x, y, z);
    root.add(lamp);
  }
  return {
    root,
    /** The head turns inside the helmet, and the places where the glass lets light through go with the eyes. */
    follow(head: Object3D) {
      head.updateMatrix();
      glass.uniforms.eyes.value.forEach((eye: Vector3, i: number) => eye.copy(EYES[i]).applyMatrix4(head.matrix).sub(root.position));
    },
  };
}

/** A piece of the shell, a little above it. "edge" has the ways to the points around it. */
function patch(edge: Vector3[], size: number) {
  const middle = edge.reduce((sum, way) => sum.add(way), new Vector3()).normalize();
  // The loft looks along the z axis, so the piece is made there and every point finds its place on the shell.
  const shape = loft(edge.map((_, i) => new Vector3(Math.sin((i / edge.length) * Math.PI * 2), Math.cos((i / edge.length) * Math.PI * 2), 0.0001)), () => 1, { middle: new Vector3(), rings: 24, isWindow: true });
  const places = shape.getAttribute("position");
  const sides = edge.length;
  const way = new Vector3();
  for (let i = 0; i < places.count; i++) {
    const ring = i % 25;
    way.copy(edge[Math.floor(i / 25) % sides]).lerp(middle, ring / 24).normalize();
    at(way, size).toArray(places.array, i * 3);
  }
  shape.computeVertexNormals();
  return shape;
}

/**
 * Dark glass, like in sunglasses. About a twentieth of the light comes through where the two eyes are, and
 * nothing anywhere else, so we see that somebody is in there but no face. Dark glass is a good mirror, and what
 * it mirrors is what is really out there: the sun, the blue planet, the Milky Way and the stars.
 */
function createGlass(sun: Vector3) {
  return new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying vec3 facing, toUs, own, from;
      void main() {
        own = position;
        from = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz;
        vec4 world = modelMatrix * vec4(position, 1.0);
        facing = normalize(mat3(modelMatrix) * normal);
        toUs = cameraPosition - world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 sun, planet, eyes[2];
      varying vec3 facing, toUs, own, from;

      // How well we see one eye: 1 in its middle. We look through the glass at the eye behind it, from wherever we are.
      float look(vec3 eye) {
        vec2 off = mix(from, own, (from.z - eye.z) / (from.z - own.z)).xy - eye.xy;
        off /= vec2(0.0185, 0.0088);
        return exp(-pow(dot(off, off), 1.6));
      }

      vec3 sky(vec3 way) {
        float towards = dot(way, sun);
        // The sun, and the wide glow around it that every lens and pane has.
        vec3 light = vec3(1.0, 0.93, 0.82) * (90.0 * smoothstep(0.9965, 0.9985, towards) + 1.6 * pow(max(0.0, towards), 60.0) + 0.55 * pow(max(0.0, towards), 9.0));
        // The planet fills everything below. Its air makes a bright line at the edge.
        float above = way.y + 0.52 - 0.1 * way.x;
        light += planet * (smoothstep(0.02, -0.5, above) * 1.3 + 2.4 * exp(-abs(above) * (above > 0.0 ? 26.0 : 9.0)));
        // The Milky Way, as a soft stripe.
        float band = exp(-pow(dot(way, normalize(vec3(0.5, 0.75, -0.3))) * 3.6, 2.0));
        light += vec3(0.16, 0.18, 0.26) * band * smoothstep(-0.1, 0.4, above);
        // Stars: one in some of the cells of a net around us.
        vec3 cell = floor(way * 26.0);
        vec3 spot = fract(sin(vec3(dot(cell, vec3(12.99, 78.23, 37.72)), dot(cell, vec3(39.35, 11.14, 83.16)), dot(cell, vec3(73.16, 52.24, 9.15)))) * 43758.5);
        float star = smoothstep(0.16, 0.0, length(fract(way * 26.0) - 0.3 - 0.4 * spot)) * step(0.72, spot.x);
        light += vec3(0.85, 0.93, 1.1) * star * spot.y * 5.0 * smoothstep(0.0, 0.3, above);
        return light + vec3(0.004, 0.006, 0.012);
      }

      void main() {
        vec3 us = normalize(toUs);
        vec3 n = normalize(facing);
        if (dot(n, us) < 0.0) n = -n;
        float straight = dot(n, us);
        float mirror = 0.1 + 0.9 * pow(1.0 - straight, 4.0);
        // The coat gives the glass a hint of gold in the middle and blue at the edge.
        vec3 coat = mix(vec3(0.72, 0.95, 1.3), vec3(1.25, 1.0, 0.74), smoothstep(0.25, 0.9, straight));
        vec3 light = sky(reflect(-us, n)) * mirror * coat;
        // Two soft holes, one for each eye, and nothing of the rest of the face.
        float through = 0.05 * min(1.0, look(eyes[0]) + look(eyes[1])) * smoothstep(0.1, 0.75, straight);
        gl_FragColor = vec4(light + vec3(0.004, 0.007, 0.013), 1.0 - through);
      }
    `,
    uniforms: { sun: { value: sun }, planet: { value: new Color(0.16, 0.42, 1) }, eyes: { value: EYES.map((eye) => eye.clone()) } },
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
}
