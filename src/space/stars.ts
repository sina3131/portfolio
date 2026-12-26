import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  type IUniform,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type WebGLRenderer,
} from "three";
import { NOISE, paintOnce } from "./paint";

/** One star: where it is, how many pixels wide, its colour, and if it has a cross of light. */
export type Star = { place: Vector3; size: number; tint: Color; hasCross?: boolean };

/** Real stars are not all white. Hot ones are blue, cool ones are golden. Green keeps them in our world. */
const TINTS = ["#ffffff", "#ffffff", "#d9ffe9", "#b6f5cd", "#cfe4ff", "#a9cbff", "#ffe9c4"].map((tint) => new Color(tint));
const pickTint = () => TINTS[Math.floor(Math.random() * TINTS.length)];

/** The Milky Way is a flat disc that we see from the inside, so it is a band around the whole sky. */
const BAND = new Vector3(0.6, 0.73, -0.32).normalize();
export const FAR = 60;

const starShader = {
  vertexShader: /* glsl */ `
    attribute float size;
    attribute float seed;
    attribute float cross;
    attribute vec3 tint;
    uniform float time, ratio;
    varying vec3 starTint;
    varying float shine;
    varying float hasCross;

    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      // Every star twinkles at its own speed. Most only a little, some a lot.
      float restless = 0.18 + 0.55 * pow(fract(seed * 7.3), 3.0);
      shine = 1.0 - restless * (0.5 + 0.5 * sin(time * (0.7 + 3.5 * fract(seed * 13.7)) + seed * 90.0));
      starTint = tint;
      hasCross = cross;
      gl_PointSize = max(1.5, size * ratio * (hasCross > 0.5 ? 0.75 + 0.25 * shine : 1.0));
    }
  `,
  fragmentShader: /* glsl */ `
    uniform float strength;
    varying vec3 starTint;
    varying float shine;
    varying float hasCross;

    void main() {
      vec2 spot = gl_PointCoord * 2.0 - 1.0;
      float far = dot(spot, spot);
      float light = exp(-far * 3.2);
      if (hasCross > 0.5) {
        // A small core, a soft glow, and four thin rays, like in a photo from a telescope.
        vec2 side = abs(spot);
        float rays = exp(-side.x * 38.0 - side.y * 4.2) + exp(-side.y * 38.0 - side.x * 4.2);
        light = exp(-far * 90.0) + 0.16 * exp(-far * 9.0) + 0.75 * rays * (1.0 - smoothstep(0.6, 1.0, max(side.x, side.y)));
      }
      gl_FragColor = vec4(mix(starTint, vec3(1.0), light * 0.5 * max(starTint.r, max(starTint.g, starTint.b))), light * shine * strength);
      #include <colorspace_fragment>
    }
  `,
};

function randomWay() {
  const up = Math.random() * 2 - 1;
  const angle = Math.random() * Math.PI * 2;
  const flat = Math.sqrt(1 - up * up);
  return new Vector3(Math.cos(angle) * flat, up, Math.sin(angle) * flat);
}

/** Many small stars, few big ones, and most of them in the band of the Milky Way. */
export function createStars(): Star[] {
  const stars: Star[] = [];
  for (let i = 0; i < 8600; i++) {
    const way = randomWay();
    if (i % 5 < 3) {
      // Pulls the star towards the band. The middle of the band is the most crowded.
      const height = way.dot(BAND);
      way.addScaledVector(BAND, height * Math.abs(height) * 0.32 - height).normalize();
    }
    const luck = Math.random();
    stars.push({ place: way.multiplyScalar(FAR), size: 1.9 + 5.5 * luck ** 9 + 1.3 * Math.random(), tint: pickTint() });
  }
  for (let i = 0; i < 90; i++) {
    stars.push({ place: randomWay().multiplyScalar(FAR), size: 18 + 42 * Math.random() ** 3, tint: pickTint(), hasCross: true });
  }
  return stars;
}

/** Turns lists of stars into something three.js can show. All lists twinkle on the same clock. */
export function createStarPainter() {
  const uniforms = { time: { value: 0 }, ratio: { value: 1 }, strength: { value: 1 } };
  const material = new ShaderMaterial({ ...starShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });

  function toPoints(stars: Star[], order: number) {
    const geometry = new BufferGeometry();
    const fill = (name: string, width: number, read: (star: Star) => number[]) =>
      geometry.setAttribute(name, new BufferAttribute(Float32Array.from(stars.flatMap(read)), width));
    fill("position", 3, ({ place }) => place.toArray());
    fill("tint", 3, ({ tint }) => tint.toArray());
    fill("size", 1, ({ size }) => [size]);
    fill("cross", 1, ({ hasCross }) => [hasCross ? 1 : 0]);
    fill("seed", 1, () => [Math.random()]);
    const points = new Points(geometry, material);
    points.frustumCulled = false;
    points.renderOrder = order;
    return points;
  }

  return { uniforms, toPoints };
}

/** The clouds, as one picture of the whole sky. */
const cloudPainter = /* glsl */ `
  uniform vec3 band;

${NOISE}

  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    // Clouds that bend other clouds look like gas.
    vec3 bent = way * 2.2 + 1.6 * vec3(cloud(way * 1.7), cloud(way * 1.7 + 5.2), cloud(way * 1.7 + 9.4));
    float gas = smoothstep(0.47, 0.8, cloud(bent));
    // Thin bright threads inside the gas.
    float thread = pow(1.0 - abs(2.0 * cloud(bent * 1.9 + 3.0) - 1.0), 9.0);
    float across = dot(way, band) + 0.13 * (cloud(way * 2.6) - 0.5);
    float river = exp(-across * across * 48.0);
    // Dark dust hides the middle of the Milky Way.
    float dust = smoothstep(0.45, 0.62, cloud(way * 5.5 + bent)) * exp(-across * across * 300.0);
    float grain = cloud(way * 9.0 + bent * 1.5);

    vec3 green = vec3(0.04, 0.44, 0.3), blue = vec3(0.07, 0.26, 0.62), violet = vec3(0.4, 0.16, 0.56), warm = vec3(0.72, 0.6, 0.44);
    vec3 colour = mix(green, blue, smoothstep(0.42, 0.56, cloud(way * 1.5 + 20.0)));
    colour = mix(colour, violet, smoothstep(0.52, 0.66, cloud(way * 1.8 + 40.0)));
    vec3 sum = colour * gas * (0.3 + 0.75 * thread) * (0.55 + 0.7 * river);
    sum += mix(colour, warm, 0.5) * river * (0.04 + 1.5 * grain * grain) * (1.0 - 0.88 * dust);
    gl_FragColor = vec4(sum * 0.66, 1.0);
  }
`;

/** Coloured gas behind everything. Its picture is painted once. */
export function createClouds(renderer: WebGLRenderer, strength: IUniform<number>, isWeak = false) {
  // A phone gets a smaller picture. The clouds are soft, so nobody can see it.
  const width = isWeak ? 512 : window.innerWidth < 768 ? 1024 : 1536;
  const picture = paintOnce(renderer, { width, height: width / 2, fragmentShader: cloudPainter, uniforms: { band: { value: BAND } } });
  const dome = new Mesh(
    new SphereGeometry(70, 48, 24),
    new ShaderMaterial({
      vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D clouds;
        uniform float strength;
        varying vec3 way;
        void main() {
          vec3 w = normalize(way);
          vec2 spot = vec2(atan(w.x, w.z) / 6.2831853 + 0.5, asin(w.y) / 3.1415927 + 0.5);
          vec3 colour = texture2D(clouds, spot).rgb * strength;
          // A little noise hides the steps between dark colours.
          colour += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 160.0;
          float most = max(0.0001, max(colour.r, max(colour.g, colour.b)));
          gl_FragColor = vec4(colour / most, most);
        }
      `,
      uniforms: { clouds: { value: picture.texture }, strength },
      side: BackSide,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      blending: AdditiveBlending,
    }),
  );
  dome.renderOrder = -9;
  return { dome, picture, dispose: () => picture.dispose() };
}
