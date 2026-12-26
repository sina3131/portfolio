import { BoxGeometry, type BufferGeometry, CatmullRomCurve3, CylinderGeometry, LatheGeometry, Matrix4, SphereGeometry, TubeGeometry, Vector2, Vector3 } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

export type Point = [number, number, number];

/**
 * Stretches the picture on a shape so that one repeat always covers one unit. Then every plate,
 * rivet and thread has the same size on the whole ship.
 */
function measure(shape: BufferGeometry, across: number, along: number) {
  const uv = shape.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * across, uv.getY(i) * along);
  return shape;
}

/** A shape made on a lathe. The profile is a list of [place on the axis, radius]. */
export function turned(profile: [number, number][], axis: "x" | "y" = "x", sides = 48) {
  const widest = Math.max(...profile.map(([, radius]) => radius));
  const length = profile.slice(1).reduce((sum, [at, radius], i) => sum + Math.hypot(at - profile[i][0], radius - profile[i][1]), 0);
  const shape = new LatheGeometry(profile.map(([at, radius]) => new Vector2(Math.max(radius, 0.0001), at)), sides);
  measure(shape, Math.max(1, Math.round(widest * Math.PI * 2)), length);
  return axis === "x" ? shape.rotateZ(-Math.PI / 2) : shape;
}

/** Makes the profile for a lathe sharp at every corner. */
export const sharp = (profile: [number, number][]) => profile.flatMap((point, i) => (i === 0 || i === profile.length - 1 ? [point] : [point, point])) as [number, number][];

export function box(wide: number, tall: number, deep: number, round = 0) {
  if (!round) return measure(new BoxGeometry(wide, tall, deep), Math.max(wide, deep), Math.max(tall, deep));
  return measure(new RoundedBoxGeometry(wide, tall, deep, 2, round), Math.max(wide, deep), Math.max(tall, deep));
}

export const ball = (radius: number, sides = 24) => measure(new SphereGeometry(radius, sides, Math.round(sides * 0.7)), radius * 6, radius * 3);

/** A straight bar between two points. */
export function bar(from: Point, to: Point, radius: number, sides = 8, end = radius) {
  const [start, stop] = [new Vector3(...from), new Vector3(...to)];
  const way = stop.clone().sub(start);
  const length = way.length();
  const shape = new CylinderGeometry(end, radius, length, sides, 1);
  measure(shape, Math.max(1, Math.round(radius * 6)), length);
  shape.translate(0, length / 2, 0);
  const up = new Vector3(0, 1, 0);
  const turn = new Vector3().crossVectors(up, way.clone().normalize());
  const angle = up.angleTo(way);
  if (turn.lengthSq() > 1e-9) turn.normalize();
  else turn.set(1, 0, 0);
  return shape.applyMatrix4(rotation(turn, angle)).translate(start.x, start.y, start.z);
}

const rotation = (axis: Vector3, angle: number) => new Matrix4().makeRotationAxis(axis, angle);

/** A soft pipe or cable through all points. */
export function pipe(points: Point[], radius: number, steps = points.length * 8, sides = 8) {
  const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
  return measure(new TubeGeometry(curve, steps, radius, sides), curve.getLength(), 1);
}

/** The places of "count" things around the x axis: the angle, and the direction as y and z. */
export function around(count: number, start = 0) {
  return Array.from({ length: count }, (_, i) => {
    const angle = start + (i / count) * Math.PI * 2;
    return { angle, y: Math.cos(angle), z: Math.sin(angle), i };
  });
}
