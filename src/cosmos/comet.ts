import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from "three";

const COUNT = 2400;
/** How long it takes to cross the sky, and how long the sky is empty after that. In seconds. */
const FLIGHT = 34;
const PAUSE = 7;

const shader = {
  vertexShader: /* glsl */ `
    attribute vec4 seed;
    uniform vec2 head, tail, screen;
    uniform float time, size, ratio, strength;
    varying vec3 tint;
    varying float light;
    void main() {
      // The first grains are the head. The others leave it, all the time.
      float isHead = step(seed.w, 0.007);
      // One tail of dust, wide and bent. One tail of blue gas, thin and straight.
      float isGas = step(0.62, seed.w);
      float age = fract(seed.x + time * mix(0.05, 0.13, isGas));
      vec2 side = vec2(-tail.y, tail.x);
      float spread = (seed.y + seed.z - 1.0) * mix(0.05 + 0.3 * age, 0.025 + 0.09 * age, isGas);
      float bend = (1.0 - isGas) * 0.28 * age * age;
      vec2 at = tail * age * mix(0.85, 1.15, isGas) + side * (spread + bend);
      at = mix(at, (seed.xy - 0.5) * 0.012, isHead);
      vec2 place = head + at * size;
      light = strength * mix(pow(1.0 - age, 1.7) * (0.35 + 0.5 * seed.z), 0.5, isHead);
      tint = mix(mix(vec3(1.0, 0.93, 0.76), vec3(0.42, 0.74, 1.0), isGas), vec3(0.85, 1.0, 0.95), isHead);
      gl_Position = vec4(place.x / screen.x * 2.0 - 1.0, 1.0 - place.y / screen.y * 2.0, 0.0, 1.0);
      gl_PointSize = ratio * mix(1.3 + 2.2 * seed.y * (1.0 - 0.5 * age), size * 0.03 * (0.5 + seed.z), isHead);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 tint;
    varying float light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      gl_FragColor = vec4(tint, light * max(0.0, exp(-dot(at, at) * 4.0) - 0.02) * 0.6);
    }
  `,
};

/** A comet that crosses the screen slowly. Its tails point away from the light, not simply backwards. */
export function createComet() {
  const uniforms = {
    time: { value: 0 },
    ratio: { value: 1 },
    strength: { value: 1 },
    size: { value: 1 },
    head: { value: new Vector2() },
    tail: { value: new Vector2(0.86, -0.51) },
    screen: { value: new Vector2(1, 1) },
  };
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: COUNT * 4 }, Math.random), 4));
  const points = new Points(geometry, new ShaderMaterial({ ...shader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  points.frustumCulled = false;
  points.renderOrder = -4;
  return {
    points,
    /** "from" and "to" are places on the screen, in pixels. */
    fit(screen: Vector2, from: Vector2, to: Vector2, size: number) {
      uniforms.screen.value.copy(screen);
      uniforms.size.value = size;
      points.userData = { from, to };
    },
    update(time: number, ratio: number, strength: number) {
      const share = (time % (FLIGHT + PAUSE)) / FLIGHT;
      const { from, to } = points.userData as { from: Vector2; to: Vector2 };
      uniforms.head.value.lerpVectors(from, to, share);
      uniforms.time.value = time;
      uniforms.ratio.value = ratio;
      uniforms.strength.value = strength;
      points.visible = share < 1 && strength > 0.01;
    },
  };
}
