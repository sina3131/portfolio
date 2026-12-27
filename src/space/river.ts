import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";

const vertexShader = /* glsl */ `
  attribute float along;
  attribute float seed;
  uniform float time, pixel;
  uniform vec3 hand;
  varying vec3 light;

  void main() {
    // Every star swings a little on its way.
    vec3 place = position + 0.02 * vec3(sin(time * 0.9 + seed * 40.0), cos(time * 0.8 + seed * 57.0), sin(time + seed * 23.0));
    // They give way for the visitor's hand.
    vec3 push = place - hand;
    place += normalize(push + 0.0001) * 0.4 * exp(-dot(push, push) * 0.9);
    vec4 seen = viewMatrix * vec4(place, 1.0);
    gl_Position = projectionMatrix * seen;
    float far = -seen.z;

    // A light runs along the river, from the first job to now.
    float run = exp(-pow((fract(along - time * 0.07) - 0.5) * 26.0, 2.0));
    float kind = fract(seed * 37.3), big = pow(seed, 16.0);
    vec3 tint = mix(kind < 0.3 ? vec3(1.0, 0.72, 0.44) : vec3(0.52, 0.72, 1.0), vec3(1.0, 0.95, 0.9), 0.45);
    float wide = 0.026 * (0.5 + 0.5 * seed + 1.3 * big) * pixel / far;
    light = mix(tint, vec3(1.0, 0.74, 0.4), run) * (0.22 + 0.5 * kind + 2.2 * big) * (1.0 + 2.4 * run);
    light *= smoothstep(0.8, 3.0, far) * (1.0 - smoothstep(16.0, 34.0, far));
    light *= 0.8 + 0.2 * sin(time * (0.8 + 3.0 * kind) + seed * 90.0);
    gl_PointSize = max(1.5, wide);
    // A star that is smaller than a pixel is weaker, and not smaller.
    light *= min(1.0, wide / 1.5);
  }
`;

const fragmentShader = /* glsl */ `
  uniform float strength;
  varying vec3 light;
  void main() {
    vec2 at = gl_PointCoord * 2.0 - 1.0;
    gl_FragColor = vec4(light * strength * exp(-dot(at, at) * 4.2), 1.0);
  }
`;

/** A river of small stars. "along" says for each one how far down the river it is, from 0 to 1. */
export function createRiver(places: number[], along: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(places), 3));
  geometry.setAttribute("along", new BufferAttribute(Float32Array.from(along), 1));
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from(along, () => Math.random()), 1));
  const uniforms = { time: { value: 0 }, pixel: { value: 700 }, strength: { value: 1 }, hand: { value: { x: 0, y: 0, z: 99 } } };
  const river = new Points(geometry, new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending }));
  river.frustumCulled = false;
  return { river, uniforms };
}
