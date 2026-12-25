import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  NormalBlending,
  Points,
  ShaderMaterial,
} from "three";
import type { Mark } from "./forms";

/** Runs on the graphics card, once for every mark: where is it, and how big? */
const vertexShader = /* glsl */ `
  attribute float seed;
  attribute float hot;
  attribute float along;
  uniform float time, grow, gather, size, pixel, runs, lift, opened, pulse, isStar;
  uniform vec3 hand;
  varying float isHot;
  varying float light;

  void main() {
    // The red heart beats, and the beat goes out through the shape as a red wave.
    float wave = exp(-pow((length(position) - pulse * 2.1) * 4.5, 2.0)) * (1.0 - pulse);
    float beat = exp(-pow(pulse * 7.0 - 0.8, 2.0));
    vec3 place = position * grow * (1.0 + 0.16 * hot * beat + 0.07 * wave);
    // Before a shape has gathered, its marks float around it.
    float angle = seed * 61.0;
    vec3 away = vec3(cos(angle), sin(angle * 1.7), sin(angle));
    float late = clamp(gather * 1.6 - seed * 0.6, 0.0, 1.0);
    float rest = 1.0 - late * late * (3.0 - 2.0 * late);
    place += away * rest * (1.5 + 3.0 * seed);
    // Everything breathes a little.
    place += 0.014 * grow * vec3(sin(time * 0.9 + seed * 40.0), cos(time * 0.8 + seed * 57.0), sin(time + seed * 23.0));

    vec4 world = modelMatrix * vec4(place, 1.0);
    // Marks give way for the visitor's hand.
    vec3 push = world.xyz - hand;
    world.xyz += normalize(push + 0.0001) * lift * exp(-dot(push, push) * 0.9);

    vec4 seen = viewMatrix * world;
    gl_Position = projectionMatrix * seen;

    // A light runs along the line, from the first job to now.
    float run = runs * exp(-pow((fract(along - time * 0.11) - 0.5) * 34.0, 2.0));
    isHot = max(max(hot, run), wave);
    float far = -seen.z;
    light = smoothstep(0.8, 3.0, far) * (1.0 - smoothstep(16.0, 34.0, far)) * (0.55 + 0.45 * seed) * (0.35 + 0.65 * late);
    // Inside a company the red heart would be in the way.
    light *= 1.0 - hot * opened;
    // On the dark side the marks are stars, and stars twinkle.
    light *= 1.0 - isStar * (0.1 + 0.3 * opened) * (1.0 + sin(time * (0.8 + 3.0 * fract(seed * 13.7)) + seed * 90.0));
    // Many red lights on top of each other would turn white.
    light *= 1.0 - 0.5 * isStar * wave;
    gl_PointSize = clamp((1.0 + 0.75 * isStar) * size * (0.62 + 0.6 * seed + 0.45 * isHot + 0.5 * wave + 0.4 * hot * beat) * pixel / far, 1.0, mix(0.017, 0.009, opened) * pixel);
  }
`;

/** Runs for every pixel of every mark: which colour? */
const fragmentShader = /* glsl */ `
  uniform vec3 colour, hotColour;
  uniform float strength, isStar;
  varying float isHot;
  varying float light;

  void main() {
    vec3 mixed = mix(colour, hotColour, isHot);
    // A mark is a square of ink. A star is a round light, white in the middle.
    vec2 spot = gl_PointCoord * 2.0 - 1.0;
    float far = dot(spot, spot);
    float shape = mix(1.0, 1.25 * exp(-far * 4.0), isStar);
    mixed = mix(mixed, vec3(1.0), isStar * 0.55 * exp(-far * 14.0));
    gl_FragColor = vec4(mixed, shape * strength * light * (1.0 + 0.35 * isHot));
    #include <colorspace_fragment>
  }
`;

export type Colours = { mark: string; hot: string; ground: string; isDark: boolean };
export type Shape = Points<BufferGeometry, ShaderMaterial>;

type Options = { size: number; colours: Colours; /** From 0 to 1 for every mark, if a light runs along. */ along?: number[] };

export function createShape(marks: Mark[], { size, colours, along }: Options): Shape {
  const geometry = new BufferGeometry();
  const place = new Float32Array(marks.length * 3);
  const hot = new Float32Array(marks.length);
  marks.forEach(([x, y, z, isHot], i) => {
    place.set([x, y, z], i * 3);
    hot[i] = isHot ? 1 : 0;
  });
  geometry.setAttribute("position", new BufferAttribute(place, 3));
  geometry.setAttribute("hot", new BufferAttribute(hot, 1));
  geometry.setAttribute("seed", new BufferAttribute(new Float32Array(marks.map(() => Math.random())), 1));
  geometry.setAttribute("along", new BufferAttribute(along ? Float32Array.from(along) : new Float32Array(marks.length), 1));

  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    // On a dark page marks are lights, and light adds up. On a light page they are ink.
    blending: colours.isDark ? AdditiveBlending : NormalBlending,
    uniforms: {
      time: { value: 0 },
      grow: { value: 1 },
      gather: { value: 1 },
      size: { value: size },
      pixel: { value: 700 },
      runs: { value: along ? 1 : 0 },
      lift: { value: 0 },
      opened: { value: 0 },
      // From 0 to 1 during a beat. 1 is quiet.
      pulse: { value: 1 },
      isStar: { value: colours.isDark ? 1 : 0 },
      hand: { value: { x: 0, y: 0, z: 99 } },
      strength: { value: 1 },
      colour: { value: new Color(colours.mark) },
      hotColour: { value: new Color(colours.hot) },
    },
  });
  const shape = new Points(geometry, material);
  // The shader moves the marks, so three.js can't know when a shape is out of sight.
  shape.frustumCulled = false;
  return shape;
}
