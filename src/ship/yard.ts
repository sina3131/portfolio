import { AdditiveBlending, ConeGeometry, DoubleSide, Group, Mesh, ShaderMaterial, SphereGeometry } from "three";
import type { Paints } from "./paint";
import { bar, box, sharp, turned, type Point } from "./shapes";
import { createWorkbench } from "./workbench";

const HALF = { x: 7.2, y: 4.7, z: 3.9 };

/** The dock where the ship is built: two big frames, bridges between them, floodlights, and a long arm that works. */
export function createYard(paints: Paints) {
  const root = new Group();
  const { add, build } = createWorkbench();
  const { grey, dark, yellow, steel, white, bright, warm, red, stripe, gold } = paints;

  /** A beam made of four tubes and diagonals. */
  function beam(from: Point, to: Point, size = 0.17) {
    const along = to.map((one, i) => one - from[i]) as Point;
    const axis = along.findIndex((one) => Math.abs(one) > 0.01);
    const length = Math.abs(along[axis]);
    const sides = [0, 1, 2].filter((i) => i !== axis);
    const count = Math.round(length / 0.75);
    const corner = (a: number, b: number, share: number) => {
      const at = [...from] as Point;
      at[axis] += along[axis] * share;
      at[sides[0]] += a * size;
      at[sides[1]] += b * size;
      return at;
    };
    const corners = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
    for (const [i, [a, b]] of corners.entries()) {
      const [c, d] = corners[(i + 1) % 4];
      add(grey, bar(corner(a, b, 0), corner(a, b, 1), 0.026, 6));
      for (let j = 0; j < count; j++) add(steel, bar(corner(a, b, j / count), corner(c, d, (j + 1) / count), 0.011, 4));
    }
  }

  for (const x of [-HALF.x, 1.6]) {
    for (const y of [-HALF.y, HALF.y]) beam([x, y, -HALF.z], [x, y, 0.4]);
    beam([x, -HALF.y, -HALF.z], [x, HALF.y, -HALF.z]);
    for (const y of [-HALF.y, HALF.y]) {
      add(dark, box(0.5, 0.5, 0.5, 0.05), { at: [x, y, -HALF.z] });
      add(yellow, box(0.52, 0.1, 0.52, 0.02), { at: [x, y, -HALF.z] });
      add(red, box(0.07, 0.07, 0.07, 0.03), { at: [x, y + Math.sign(y) * 0.29, -HALF.z] });
    }
  }
  for (const y of [-HALF.y, HALF.y]) beam([-HALF.x, y, -HALF.z], [HALF.x - 1.2, y, -HALF.z]);
  // The control room, with windows towards the ship.
  const room = { x: -4.4, y: 2.6, z: -HALF.z - 0.2 };
  add(grey, box(2.2, 1.0, 1.1, 0.14), { at: [room.x, room.y, room.z] });
  add(stripe, box(2.22, 0.1, 1.12, 0.02), { at: [room.x, room.y - 0.32, room.z] });
  for (let i = 0; i < 6; i++) add(warm, box(0.26, 0.3, 0.03, 0.01), { at: [room.x - 0.82 + i * 0.33, room.y + 0.14, room.z + 0.56] });
  beam([room.x, room.y + 0.5, room.z], [room.x, HALF.y, room.z], 0.13);
  beam([room.x, room.y - 0.5, room.z], [room.x, -HALF.y, room.z], 0.13);
  // Containers with parts that wait.
  for (const [x, y, paint] of [[-5.4, -HALF.y + 0.55, gold], [-4.5, -HALF.y + 0.55, stripe], [3.4, HALF.y - 0.5, white], [4.2, HALF.y - 0.5, yellow]] as const) {
    add(paint, box(0.8, 0.62, 0.7, 0.05), { at: [x, y, -HALF.z] });
    for (const side of [-0.28, 0.28]) add(dark, box(0.05, 0.66, 0.74, 0.01), { at: [x + side, y, -HALF.z] });
  }

  // Floodlights, with a cone of light that hits thin dust.
  const shine = new ShaderMaterial({
    vertexShader: /* glsl */ `
      varying float along;
      varying vec3 away, toUs;
      void main() {
        along = uv.y;
        vec4 seen = modelViewMatrix * vec4(position, 1.0);
        away = normalize(normalMatrix * normal);
        toUs = normalize(-seen.xyz);
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      varying float along;
      varying vec3 away, toUs;
      void main() {
        float soft = pow(abs(dot(normalize(away), normalize(toUs))), 2.2);
        gl_FragColor = vec4(0.86, 0.95, 1.0, 0.1 * soft * along * along);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
  const lamps: [Point, Point][] = [[[-HALF.x, HALF.y, 0.4], [-3, 0, 0]], [[1.6, HALF.y, 0.4], [1.5, 0, 0]], [[-HALF.x, -HALF.y, 0.4], [-3, 0, 0]], [[1.6, -HALF.y, 0.4], [1.5, 0, 0]]];
  for (const [at, to] of lamps) {
    const lamp = new Group();
    lamp.position.set(...at);
    const bench = createWorkbench();
    bench.add(dark, box(0.5, 0.36, 0.22, 0.04), { at: [0, 0, -0.1] });
    for (const x of [-0.12, 0.12]) for (const y of [-0.08, 0.08]) bench.add(bright, turned([[0, 0.065], [0.012, 0.0]], "y", 16), { at: [x, y, 0.012], turn: [Math.PI / 2, 0, 0] });
    const cone = new Mesh(new ConeGeometry(1.5, 5.2, 36, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 2.6), shine);
    cone.renderOrder = 12;
    lamp.add(bench.build().solid, cone);
    lamp.lookAt(...to);
    root.add(lamp);
  }
  root.add(build().solid);

  // The arm: seven joints, like the ones on real space stations.
  const arm = { base: new Group(), upper: new Group(), lower: new Group(), hand: new Group() };
  const make = (target: Group, fill: (bench: ReturnType<typeof createWorkbench>) => void) => {
    const bench = createWorkbench();
    fill(bench);
    target.add(bench.build().solid);
  };
  const tube = (length: number) => turned(sharp([[0.12, 0.1], [0.12, 0.13], [0.3, 0.13], [0.3, 0.105], [length - 0.3, 0.105], [length - 0.3, 0.13], [length - 0.12, 0.13], [length - 0.12, 0.1]]), "y", 24);
  const joint = () => turned(sharp([[-0.19, 0], [-0.19, 0.15], [0.19, 0.15], [0.19, 0]]), "x", 24);
  arm.base.position.set(4.6, HALF.y - 0.2, -HALF.z + 0.3);
  make(arm.base, ({ add: put }) => {
    put(dark, box(0.7, 0.24, 0.7, 0.05), { at: [0, 0.1, 0] });
    put(yellow, joint(), { at: [0, -0.1, 0] });
  });
  make(arm.upper, ({ add: put }) => {
    put(white, tube(2.9));
    put(stripe, turned([[1.4, 0.107], [1.6, 0.107]], "y", 24));
    put(yellow, joint(), { at: [0, 2.9, 0] });
  });
  make(arm.lower, ({ add: put }) => {
    put(white, tube(2.6));
    put(dark, joint(), { at: [0, 2.6, 0], size: 0.8 });
  });
  make(arm.hand, ({ add: put }) => {
    put(steel, turned(sharp([[0.05, 0.1], [0.05, 0.13], [0.34, 0.13], [0.34, 0.1], [0.3, 0.02]]), "y", 24));
    for (const side of [-1, 1]) put(steel, box(0.03, 0.18, 0.06, 0.01), { at: [side * 0.09, 0.4, 0] });
    put(bright, box(0.03, 0.03, 0.03, 0.01), { at: [0, 0.36, 0.12] });
  });
  const tip = new Mesh(new SphereGeometry(0.01, 4, 4), steel);
  tip.position.y = 0.5;
  tip.visible = false;
  arm.hand.add(tip);
  arm.upper.position.y = -0.1;
  arm.lower.position.y = 2.9;
  arm.hand.position.y = 2.6;
  arm.lower.add(arm.hand);
  arm.upper.add(arm.lower);
  arm.base.add(arm.upper);
  root.add(arm.base);

  return {
    root,
    /** The end of the arm, where the sparks fly. */
    tip,
    update(time: number) {
      // It goes to a place, works there for a while, and goes on to the next.
      const round = time / 9;
      const share = Math.min(1, (round % 1) * 2.6);
      const soft = share * share * (3 - 2 * share);
      const at = Math.floor(round);
      const spot = (i: number, seed: number) => Math.sin(i * 12.9 + seed * 4.1);
      const mix = (seed: number) => spot(at, seed) + (spot(at + 1, seed) - spot(at, seed)) * soft;
      const works = share === 1;
      arm.upper.rotation.set(2.2 + 0.16 * mix(1), 0, 0.5 + 0.28 * mix(2));
      arm.lower.rotation.set(-0.95 + 0.24 * mix(3), 0, -0.2 * mix(4));
      arm.hand.rotation.set(-0.3 + 0.3 * mix(5) + (works ? 0.03 * Math.sin(time * 9) : 0), 0, 0.2 * mix(6));
      return works;
    },
  };
}
