import { AdditiveBlending, BufferAttribute, BufferGeometry, type IUniform, Points, ShaderMaterial, type Vector2, Vector3, Vector4 } from "three";

const COUNT = 1500;
/** How long an eruption lasts, in seconds. */
const LAST = 6.5;
/** The sun has one on its own, about this often. */
const PAUSE = 7;

/** A cloud of gas that the sun throws out. One part flies away as a bubble, and one part rains down again. */
const shader = {
  vertexShader: /* glsl */ `
    attribute vec4 seed;
    uniform vec2 screen;
    uniform vec3 sunPlace;
    uniform vec4 burst;
    uniform float age, ratio, strength;
    varying vec3 tint;
    varying float light;
    void main() {
      vec2 away = normalize(burst.xy), side = vec2(-away.y, away.x);
      float s = age / ${LAST.toFixed(1)};
      float power = burst.z;
      vec2 at;
      if (seed.w < 0.62) {
        // The bubble gets wider while it flies. Its front is the brightest part.
        float angle = (seed.x - 0.5) * 4.4;
        float bubble = (0.06 + 0.85 * s * power) * (0.55 + 0.5 * sqrt(seed.y));
        float gone = 0.9 * power * (1.0 - exp(-2.6 * s)) + 0.5 * s * power;
        at = burst.xy + away * (gone + cos(angle) * bubble * 0.8) + side * sin(angle) * bubble;
        // Some gas is still tied to the ground.
        if (seed.w < 0.2) at = mix(burst.xy + side * (seed.y - 0.5) * 0.16, at, pow(seed.z, 0.7));
        light = (0.3 + 0.7 * seed.z) * (0.05 + 0.95 * smoothstep(0.0, 0.26, s)) * pow(1.0 - s, 1.3);
      } else {
        // Coronal rain: up, and down again along the field.
        float start = seed.z * 0.28, t = clamp((s - start) / 0.62, 0.0, 1.0);
        float tall = (0.16 + 0.5 * seed.x) * power;
        at = burst.xy + away * tall * 4.0 * t * (1.0 - t) + side * (seed.y - 0.5) * (0.12 + 0.95 * t) * power;
        light = 0.75 * step(0.001, t) * step(t, 0.999) * (1.0 - 0.6 * t);
      }
      tint = mix(vec3(1.0, 0.86, 0.6), vec3(1.0, 0.27, 0.08), smoothstep(0.02, 0.55, s + 0.2 * seed.y));
      light *= strength * step(0.0, age) * step(age, ${LAST.toFixed(1)});
      vec2 spot = (sunPlace.xy + at * vec2(1.0, -1.0) * sunPlace.z) / screen;
      gl_Position = vec4(spot.x * 2.0 - 1.0, 1.0 - spot.y * 2.0, 0.0, 1.0);
      gl_PointSize = ratio * (1.2 + 2.6 * seed.y * seed.y + 1.6 * (1.0 - s)) * clamp(sunPlace.z / 95.0, 0.6, 1.4);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 tint;
    varying float light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      gl_FragColor = vec4(tint, light * max(0.0, exp(-dot(at, at) * 3.0) - 0.04));
    }
  `,
};

/** Flares and clouds of gas. Two can happen at the same time. "flares" is what the surface of the sun has to know. */
export function createEruptions(screen: IUniform<Vector2>, flares: Vector4[]) {
  const sunPlace = { value: new Vector3() };
  const slots = flares.map((flare) => {
    const uniforms = {
      screen,
      sunPlace,
      burst: { value: new Vector4(1, 0, 1, 0) },
      age: { value: 99 },
      ratio: { value: 1 },
      strength: { value: 1 },
    };
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
    geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: COUNT * 4 }, Math.random), 4));
    const points = new Points(geometry, new ShaderMaterial({ ...shader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
    points.frustumCulled = false;
    points.renderOrder = 4;
    return { points, uniforms, flare, start: -99 };
  });
  let now = 0;
  let next = 2.2;

  /** "angle" is the side of the sun where it happens. Without it, chance decides. */
  function erupt(angle = Math.random() * Math.PI * 2, power = 0.75 + 0.55 * Math.random()) {
    const slot = slots[slots[0].start <= slots[1].start ? 0 : 1];
    // Never cut one off in the middle, and never two flashes right after each other.
    if (now - slot.start < LAST || slots.some(({ start }) => now - start < 0.7)) return;
    const far = 0.86 + 0.1 * Math.random();
    slot.start = now;
    slot.uniforms.burst.value.set(Math.cos(angle) * far, Math.sin(angle) * far, power, 0);
    slot.flare.set(Math.cos(angle) * far, Math.sin(angle) * far, 0, angle + 0.6);
    next = now + PAUSE + Math.random() * 5;
  }

  return {
    points: slots.map(({ points }) => points),
    erupt,
    update(time: number, ratio: number, sun: Vector3, strength: number) {
      now = time;
      if (time > next) erupt();
      sunPlace.value.copy(sun);
      for (const { points, uniforms, flare, start } of slots) {
        const age = time - start;
        uniforms.age.value = age;
        uniforms.ratio.value = ratio;
        uniforms.strength.value = strength;
        points.visible = age < LAST && strength > 0.01;
        // A flare gets bright softly, and fades slowly. A hard flash can be dangerous for some people.
        flare.z = Math.min(1, age / 0.45) * Math.exp(-Math.max(0, age - 0.45) * 1.1);
      }
    },
  };
}
