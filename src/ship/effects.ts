import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, CylinderGeometry, DoubleSide, Group, LineBasicMaterial, LineSegments, Mesh, Points, ShaderMaterial, Vector3 } from "three";
import { createLuck } from "./paint";
import type { Point } from "./shapes";

/**
 * The flame of an engine. In space there is no air that holds it together, so it opens wide and
 * fades. The flames with bright diamonds in them only exist where there is air.
 */
export function createFlame(radius: number, length: number, tint: string) {
  const uniforms = { time: { value: 0 }, power: { value: 0 }, radius: { value: radius }, reach: { value: length }, tint: { value: new Color(tint) } };
  const material = new ShaderMaterial({
    vertexShader: /* glsl */ `
      uniform float radius, reach, power, time;
      varying float along;
      varying vec3 away, toUs;
      attribute float layer;
      void main() {
        along = uv.y;
        float open = radius * (0.72 + 3.1 * pow(along, 0.62) * (0.4 + 0.6 * power)) * mix(1.0, 0.36, layer);
        vec3 at = vec3(position.x * open, -along * reach * (0.25 + 0.75 * power) * mix(1.0, 0.55, layer), position.z * open);
        vec4 seen = modelViewMatrix * vec4(at, 1.0);
        away = normalize(normalMatrix * vec3(position.x, 0.35, position.z));
        toUs = normalize(-seen.xyz);
        gl_Position = projectionMatrix * seen;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float power, time;
      uniform vec3 tint;
      varying float along;
      varying vec3 away, toUs;
      void main() {
        float soft = pow(abs(dot(normalize(away), normalize(toUs))), 2.4);
        float fade = pow(1.0 - along, 2.6) + 0.55 * exp(-along * 22.0);
        float shiver = 0.92 + 0.08 * sin(time * 61.0) * sin(time * 37.0 + along * 9.0);
        vec3 colour = mix(tint, vec3(1.0, 0.97, 0.92), clamp(exp(-along * 7.0) * soft * 1.2, 0.0, 1.0));
        gl_FragColor = vec4(colour * (1.6 + 9.0 * exp(-along * 9.0)), soft * fade * shiver * power * 0.9);
      }
    `,
    uniforms,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: AdditiveBlending,
  });
  const root = new Group();
  for (const layer of [0, 1]) {
    const shape = new CylinderGeometry(1, 1, 1, 40, 24, true);
    // From the engine (0) to the end (1).
    const uv = shape.getAttribute("uv");
    for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
    shape.setAttribute("layer", new BufferAttribute(new Float32Array(uv.count).fill(layer), 1));
    const cone = new Mesh(shape, material);
    cone.frustumCulled = false;
    cone.renderOrder = 11;
    root.add(cone);
  }
  return {
    root,
    update(time: number, power: number) {
      uniforms.time.value = time;
      uniforms.power.value = power;
      root.visible = power > 0.005;
    },
  };
}

const pointShader = {
  vertexShader: /* glsl */ `
    attribute vec4 tint;
    attribute float size;
    uniform float pixel;
    varying vec4 light;
    void main() {
      light = tint;
      vec4 seen = modelViewMatrix * vec4(position, 1.0);
      gl_Position = projectionMatrix * seen;
      gl_PointSize = clamp(size * pixel / -seen.z, 1.0, 90.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec4 light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      float far = dot(at, at);
      gl_FragColor = vec4(2.4 * mix(light.rgb, vec3(1.0), 0.6 * exp(-far * 14.0)), light.a * (exp(-far * 4.0) - 0.018));
    }
  `,
};

type Speck = { at: Vector3; speed: Vector3; age: number; life: number; size: number; tint: Color };

/** Small points of light. They fly straight on, because there is no air that slows them down. */
export function createSpecks(most: number) {
  const uniforms = { pixel: { value: 1 } };
  const geometry = new BufferGeometry();
  const [places, tints, sizes] = [[3, "position"], [4, "tint"], [1, "size"]].map(([width, name]) => {
    const list = new BufferAttribute(new Float32Array(most * (width as number)), width as number);
    geometry.setAttribute(name as string, list);
    return list;
  });
  const points = new Points(geometry, new ShaderMaterial({ ...pointShader, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  points.frustumCulled = false;
  points.renderOrder = 13;
  let specks: Speck[] = [];

  return {
    points,
    add(at: Vector3, speed: Vector3, { life, size, tint }: { life: number; size: number; tint: string }) {
      if (specks.length < most) specks.push({ at: at.clone(), speed: speed.clone(), age: 0, life, size, tint: new Color(tint) });
    },
    /** Many at once, in all directions. */
    burst(at: Vector3, count: number, speed: number, look: { life: number; size: number; tint: string }) {
      for (let i = 0; i < count; i++) {
        const way = new Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        this.add(at, way.multiplyScalar(speed * (0.3 + Math.random())), { ...look, life: look.life * (0.4 + Math.random() * 0.6) });
      }
    },
    update(passed: number, pixel: number) {
      uniforms.pixel.value = pixel;
      specks = specks.filter((one) => (one.age += passed) < one.life);
      specks.forEach((one, i) => {
        one.at.addScaledVector(one.speed, passed);
        const left = 1 - one.age / one.life;
        places.setXYZ(i, one.at.x, one.at.y, one.at.z);
        tints.setXYZW(i, one.tint.r, one.tint.g, one.tint.b, left);
        sizes.setX(i, one.size * (0.5 + 0.5 * left));
      });
      geometry.setDrawRange(0, specks.length);
      for (const list of [places, tints, sizes]) list.needsUpdate = true;
    },
  };
}
export type Specks = ReturnType<typeof createSpecks>;

/** A question that travels to a place and comes back as an answer. */
export function createMessage(count = 90) {
  const uniforms = { pixel: { value: 1 } };
  const geometry = new BufferGeometry();
  const [places, tints, sizes] = [[3, "position"], [4, "tint"], [1, "size"]].map(([width, name]) => {
    const list = new BufferAttribute(new Float32Array(count * (width as number)), width as number);
    geometry.setAttribute(name as string, list);
    return list;
  });
  const points = new Points(geometry, new ShaderMaterial({ ...pointShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  points.frustumCulled = false;
  points.renderOrder = 15;
  const spot = new Vector3();
  const [ask, answer] = [new Color("#7cc8ff"), new Color("#ffc65c")];
  return {
    points,
    /** "time" is how long one way takes. The path bends a little to "side", so that both ways are easy to see. */
    update(clock: number, pixel: number, from: Vector3, to: Vector3, time: number, side: Vector3, strength: number) {
      points.visible = strength > 0.01;
      if (!points.visible) return;
      uniforms.pixel.value = pixel;
      const round = (clock % (time * 2)) / time;
      const isAnswer = round > 1;
      const head = isAnswer ? 2 - round : round;
      const far = from.distanceTo(to);
      for (let i = 0; i < count; i++) {
        const share = i / (count - 1);
        const bend = Math.sin(share * Math.PI) * (isAnswer ? -1 : 1);
        spot.lerpVectors(from, to, share).addScaledVector(side, bend);
        places.setXYZ(i, spot.x, spot.y, spot.z);
        // A bright head with a tail, over a path of weak dots.
        const behind = (head - share) * (isAnswer ? -1 : 1);
        const light = behind >= 0 ? Math.exp(-behind * 16) : 0;
        const tint = isAnswer ? answer : ask;
        tints.setXYZW(i, tint.r, tint.g, tint.b, (0.3 + light) * strength);
        sizes.setX(i, (0.07 + 0.34 * light) * (1 + far * 0.025 * share));
      }
      for (const list of [places, tints, sizes]) list.needsUpdate = true;
    },
  };
}

/** The thoughts of the brain: points with lines between them, like in a neural network. They light up in waves. */
export function createThoughts() {
  const luck = createLuck(5);
  const nodes: Point[] = Array.from({ length: 5 }, (_, layer) => {
    const count = [5, 8, 8, 8, 4][layer];
    return Array.from({ length: count }, (_, i): Point => {
      const angle = (i / count) * Math.PI * 2 + layer * 0.4;
      const far = 0.3 + 0.12 * luck();
      return [(layer - 2) * 0.22, Math.cos(angle) * far, Math.sin(angle) * far];
    });
  }).flat();
  const lines: number[] = [];
  nodes.forEach((a, i) => nodes.forEach((b, j) => j > i && Math.abs(b[0] - a[0] - 0.22) < 0.01 && luck() > 0.45 && lines.push(...a, ...b)));
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  const wires = new LineSegments(geometry, new LineBasicMaterial({ color: "#6db8ff", transparent: true, opacity: 0.35, depthWrite: false, blending: AdditiveBlending }));
  const root = new Group();
  const lights = createSpecks(nodes.length);
  root.add(wires, lights.points);
  const [still, at] = [new Vector3(), new Vector3()];
  return {
    root,
    update(time: number, pixel: number, strength: number) {
      root.visible = strength > 0.01;
      if (!root.visible) return;
      wires.material.opacity = 0.35 * strength;
      lights.update(9, pixel);
      nodes.forEach(([x, y, z], i) => {
        // The wave goes from the first layer to the last.
        const wave = Math.max(0, Math.sin(time * 3.2 - x * 7 + (i % 3) * 0.5)) ** 3;
        lights.add(at.set(x, y, z), still, { life: 8, size: (0.07 + 0.13 * wave) * strength, tint: wave > 0.5 ? "#eaf6ff" : "#58aef5" });
      });
      lights.update(0, pixel);
    },
  };
}
