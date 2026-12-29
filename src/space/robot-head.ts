import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/**
 * The shape of a robot's head, as eleven slices from the chin to the top: how high, how far the front
 * and the back reach, and half of the width. The face looks along the z axis, and the head is 2 tall.
 */
const SLICES = [
  [-1.0, 0.44, 0.26, 0.05],
  [-0.97, 0.64, 0.02, 0.3],
  [-0.84, 0.75, -0.18, 0.45],
  [-0.6, 0.82, -0.44, 0.57],
  [-0.3, 0.87, -0.7, 0.67],
  [0.0, 0.9, -0.88, 0.74],
  [0.3, 0.91, -0.96, 0.77],
  [0.55, 0.86, -0.96, 0.75],
  [0.8, 0.67, -0.82, 0.63],
  [0.98, 0.36, -0.54, 0.41],
  [1.06, -0.04, -0.16, 0.06],
];
/** A little more square than a circle. */
const SQUARE = 2.35;

/** A soft line through one column of the slices. */
function slice(v: number, column: number) {
  const last = SLICES.length - 1;
  const place = Math.min(last, Math.max(0, v));
  const i = Math.min(last - 1, Math.floor(place));
  const share = place - i;
  const at = (n: number) => SLICES[Math.min(last, Math.max(0, n))][column];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b + 0.5 * share * (c - a + share * (2 * a - 5 * b + 4 * c - d + share * (3 * (b - c) + d - a)));
}

function surface(u: number, v: number) {
  const [y, front, back, wide] = [0, 1, 2, 3].map((column) => slice(v, column));
  const round = (wave: number) => Math.sign(wave) * Math.abs(wave) ** (2 / SQUARE);
  return new Vector3(wide * round(Math.sin(u)), y, (front + back) / 2 + ((front - back) / 2) * round(Math.cos(u)));
}

/** A point on the head. "u" goes around it (0 is the nose), "v" from the chin (0) to the top (10), and "lift" is how far above it. */
export function headAt(u: number, v: number, lift = 0) {
  const place = surface(u, v);
  if (!lift) return place;
  const step = 0.01;
  const across = surface(u + step, v).sub(surface(u - step, v));
  const up = surface(u, Math.min(10, v + step)).sub(surface(u, Math.max(0, v - step)));
  return place.addScaledVector(across.cross(up).normalize(), lift);
}

/** A plate on the head: from where to where, how far above the head, and how round its edges and corners are. */
export type Plate = { u: (v: number) => [number, number]; v: [number, number]; lift: number; bevel?: number; round?: number };

/** About how long one step of u and v is on the head. */
const [U_LONG, V_LONG] = [0.78, 0.25];

/** Places from 0 to "long", close to each other at both ends, where the edges are round. */
function spread(long: number, bevel: number, round: number) {
  const end = Math.min(long / 2, Math.max(bevel, round));
  const near = end ? Array.from({ length: 9 }, (_, i) => end * (i / 9) ** 1.8) : [0];
  const count = Math.max(2, Math.round((long - 2 * end) / 0.045));
  const middle = Array.from({ length: count + 1 }, (_, i) => end + ((long - 2 * end) * i) / count);
  return [...near.filter((one) => one < end), ...middle, ...near.toReversed().filter((one) => one < end).map((one) => long - one)];
}

/** The shape of a plate, and where on the head (u and v) each of its points is. */
export function createHeadPlate({ u, v: [low, high], lift, bevel = 0.024, round = 0.07 }: Plate) {
  const tall = (high - low) * V_LONG;
  const rows = spread(tall, bevel, round);
  const [wideFrom, wideTo] = u((low + high) / 2);
  const wide = (wideTo - wideFrom) * U_LONG;
  const columns = spread(wide, bevel, round);
  const [places, uv, spots, corners]: number[][] = [[], [], [], []];
  for (const down of rows) {
    const v = low + down / V_LONG;
    const edge = Math.min(down, tall - down);
    // Near the ends the rows are shorter, and that makes round corners.
    const short = edge < round ? (round - Math.sqrt(round ** 2 - (round - edge) ** 2)) / U_LONG : 0;
    const [from, to] = [u(v)[0] + short, u(v)[1] - short];
    for (const along of columns) {
      const at = from + (to - from) * (along / wide);
      const inside = Math.min(1, Math.min(edge, along, wide - along) / (bevel || 1));
      // The edges go down below the head, so that a plate has a side.
      const above = bevel ? (lift + 0.03) * Math.sqrt(1 - (1 - inside) ** 2) - 0.03 : lift;
      places.push(...headAt(at, v, above));
      uv.push(at * U_LONG * 0.5, v * V_LONG * 0.5);
      spots.push(at, v);
    }
  }
  const many = columns.length;
  for (let i = 0; i < rows.length - 1; i++) {
    for (let j = 0; j < many - 1; j++) {
      const a = i * many + j;
      corners.push(a, a + 1, a + many, a + 1, a + many + 1, a + many);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  shape.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  shape.setIndex(corners);
  shape.computeVertexNormals();
  return { shape, spots: new BufferAttribute(new Float32Array(spots), 2) };
}
