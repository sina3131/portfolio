import { type BufferGeometry, EdgesGeometry, Group, LineSegments, type Material, Matrix4, Euler, Mesh, Vector3, Quaternion } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Paints } from "./paint";
import type { Point } from "./shapes";

/** A mirror turns every corner around, and then we would see the inside of a shape. */
function turnInsideOut(shape: BufferGeometry) {
  for (const { array, itemSize } of Object.values(shape.attributes)) {
    for (let i = 0; i < array.length; i += itemSize * 3) {
      for (let k = i; k < i + itemSize; k++) [array[k], array[k + itemSize]] = [array[k + itemSize], array[k]];
    }
  }
}

type Place = { at?: Point; turn?: Point; size?: number | Point };

/**
 * Here a part is put together from many small shapes. In the end, all shapes with the same material
 * become one, so that a part with a thousand bolts is still quick to draw.
 */
export function createWorkbench() {
  const shapes = new Map<Material, BufferGeometry[]>();
  const unplanned = new Set<Material>();

  function add(material: Material, shape: BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Place = {}) {
    const scale = typeof size === "number" ? new Vector3(size, size, size) : new Vector3(...size);
    const place = new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), scale);
    const loose = shape.index ? shape.toNonIndexed() : shape;
    if (loose !== shape) shape.dispose();
    loose.applyMatrix4(place);
    if (place.determinant() < 0) turnInsideOut(loose);
    shapes.set(material, [...(shapes.get(material) ?? []), loose]);
  }

  return {
    add,
    /** The same shape in many places around the x axis. */
    addAround(material: Material, count: number, make: () => BufferGeometry, { at = [0, 0, 0], turn = [0, 0, 0], start = 0 }: { at?: Point; turn?: Point; start?: number } = {}) {
      for (let i = 0; i < count; i++) {
        const angle = start + (i / count) * Math.PI * 2;
        const shape = make();
        shape.applyMatrix4(new Matrix4().compose(new Vector3(...at), new Quaternion().setFromEuler(new Euler(...turn)), new Vector3(1, 1, 1)));
        add(material, shape, { turn: [angle, 0, 0] });
      }
    },
    /** These materials are too small or too bright to be a part of the plan. */
    leaveOut: (...materials: Material[]) => materials.forEach((one) => unplanned.add(one)),
    build(plan?: ReturnType<Paints["createPlan"]>) {
      const solid = new Group();
      const ghost = new Group();
      for (const [material, list] of shapes) {
        const shape = mergeGeometries(list)!;
        list.forEach((one) => one.dispose());
        const mesh = new Mesh(shape, material);
        mesh.castShadow = mesh.receiveShadow = true;
        solid.add(mesh);
        if (!plan || unplanned.has(material)) continue;
        const faces = new Mesh(shape, plan.faces);
        const lines = new LineSegments(new EdgesGeometry(shape, 32), plan.lines);
        faces.renderOrder = lines.renderOrder = 10;
        ghost.add(faces, lines);
      }
      return { solid, ghost };
    },
  };
}
