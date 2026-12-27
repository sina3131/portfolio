import { BufferAttribute, BufferGeometry, Vector3 } from "three";

export const mix = (from: number, to: number, share: number) => from + (to - from) * share;
export const smooth = (share: number) => {
  const inside = Math.min(1, Math.max(0, share));
  return inside * inside * (3 - 2 * inside);
};

type Settings = {
  /** The point inside, from where all ways start. */
  middle: Vector3;
  /** How much higher than the edge the shape starts. */
  lift?: number;
  /** How far from the edge, in radians, it has reached its own size. */
  settle?: number;
  rings?: number;
  /** Fills the opening instead, like a window. */
  isWindow?: boolean;
};

const FORWARD = new Vector3(0, 0, 1);
const [ACROSS, ALONG] = [8, 6];

/**
 * A round shape with an opening in front, such as a hood or a helmet. "edge" has the points around the
 * opening, seen from the middle, and "size" tells how far away the shape is in every direction. It
 * starts at the edge and goes around to the back.
 */
export function loft(edge: Vector3[], size: (way: Vector3) => number, { middle, lift = 0, settle = 0, rings = 32, isWindow = false }: Settings) {
  const sides = edge.length;
  const places = new Float32Array((sides + 1) * (rings + 1) * 3);
  const spots = new Float32Array((sides + 1) * (rings + 1) * 2);
  const corners: number[] = [];
  const [way, out] = [new Vector3(), new Vector3()];
  for (let side = 0; side <= sides; side++) {
    const start = edge[side % sides];
    const open = start.angleTo(FORWARD);
    out.set(start.x, start.y, 0).normalize();
    for (let ring = 0; ring <= rings; ring++) {
      // More rings near the edge, because that is where the shape bends most.
      const angle = mix(open, isWindow ? 0.0001 : Math.PI, (ring / rings) ** (isWindow ? 1 : 1.35));
      way.copy(FORWARD).multiplyScalar(Math.cos(angle)).addScaledVector(out, Math.sin(angle));
      const own = size(way);
      const far = settle ? mix(start.length() + lift, own, smooth((angle - open) / settle)) : own;
      const i = side * (rings + 1) + ring;
      way.multiplyScalar(far).add(middle).toArray(places, i * 3);
      spots.set([(side / sides) * ACROSS * 0.12, (angle / Math.PI) * ALONG * 0.1], i * 2);
      if (!side || !ring) continue;
      const [a, b] = isWindow ? [i - 1, i - rings - 1] : [i - rings - 1, i - 1];
      corners.push(i, a, b, i - rings - 2, b, a);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute("position", new BufferAttribute(places, 3));
  shape.setAttribute("uv", new BufferAttribute(spots, 2));
  shape.setIndex(corners);
  shape.computeVertexNormals();
  // The first and the last side are the same place, so they need the same light.
  const normals = shape.getAttribute("normal");
  for (let ring = 0; ring <= rings; ring++) {
    const [a, b] = [ring, sides * (rings + 1) + ring];
    way.fromBufferAttribute(normals, a).add(out.fromBufferAttribute(normals, b)).normalize();
    for (const i of [a, b]) normals.setXYZ(i, way.x, way.y, way.z);
  }
  return shape;
}
