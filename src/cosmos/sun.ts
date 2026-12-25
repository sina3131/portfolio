import { type IUniform, Matrix3, MirroredRepeatWrapping, type Vector2, Vector4, type WebGLRenderer } from "three";
import { NOISE, paintOnce } from "@/space/paint";
import { BALL, createScreenSheet } from "@/space/sheet";
import { setSpin } from "@/space/moon";

/** The sheet reaches this many sun radii from the middle, so that there is room for the corona. */
export const SUN_REACH = 3.2;
/** One turn at the equator, in seconds. The real sun needs 25 days, and 35 days at the poles. */
const TURN_TIME = 48;
/** The axis of the sun leans 7.25 degrees. We lean it a little more, so that people can see it. */
const LEAN = -0.2;

/** Maps of the gas: red has the small cells, green has big clouds, and blue has long threads. */
const gasPainter = /* glsl */ `
  ${NOISE}

  vec3 luck(vec3 cell) {
    return fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  }

  /** Bubbles of hot gas, with dark lanes between them where cool gas sinks. */
  float cells(vec3 at) {
    vec3 cell = floor(at);
    float first = 9.0, second = 9.0;
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 here = cell + vec3(x, y, z);
      float far = distance(at, here + luck(here));
      if (far < first) { second = first; first = far; } else second = min(second, far);
    }
    return smoothstep(0.0, 0.42, second - first);
  }

  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    vec3 bent = way + 0.1 * vec3(cloud(way * 5.0), cloud(way * 5.0 + 4.0), cloud(way * 5.0 + 9.0));
    float threads = pow(1.0 - abs(2.0 * cloud(bent * 4.5 + 1.8 * cloud(bent * 3.0)) - 1.0), 5.0);
    gl_FragColor = vec4(cells(bent * 21.0), cloud(bent * 7.0 + cloud(bent * 4.0)), threads, 1.0);
  }
`;

/** Pairs of sunspots: latitude, longitude, size. They live in two belts, never at the poles. */
const SPOTS = [
  [0.27, 0.1, 0.095], [0.23, 0.36, 0.06], [-0.24, 1.7, 0.08], [-0.2, 1.93, 0.055], [0.38, 2.9, 0.07], [0.34, 3.12, 0.045],
  [-0.4, 3.9, 0.1], [-0.35, 4.18, 0.07], [0.2, 5.0, 0.075], [0.17, 5.22, 0.05],
];

const fragmentShader = /* glsl */ `
  ${BALL}
  uniform sampler2D gas;
  uniform float time, shine, strength;
  /** Two flares: where on the sheet, how strong, and one number by chance. */
  uniform vec4 flares[2];

  /** The equator turns faster than the poles. */
  float speedAt(float height) { float h = height * height; return 1.0 - 0.17 * h - 0.17 * h * h; }

  vec3 gasAt(vec3 way, float clock) {
    vec2 uv = onMap(way);
    uv.x -= clock * (speedAt(way.y) - 1.0) / ${TURN_TIME.toFixed(1)};
    return texture2D(gas, uv).rgb;
  }

  vec3 heat(float t) {
    // From dark red, over orange and gold, to white.
    return vec3(smoothstep(-0.12, 0.4, t), 1.36 * pow(clamp(t, 0.0, 1.0), 1.3), 1.7 * pow(clamp(t - 0.17, 0.0, 1.0), 2.1));
  }

  void main() {
    vec2 at = spot * ${SUN_REACH.toFixed(1)};
    float far = length(at);
    vec3 light = vec3(0.0);
    float cover = 0.0;

    if (far < 1.0) {
      vec3 seen = bulge(at), way = spin * seen;
      // Gas bubbles live a short time. Two sets take turns, so that the uneven turning never winds them up.
      float round = time / 11.0, one = fract(round), two = fract(round + 0.5);
      vec3 cells = mix(gasAt(way, one * 11.0), gasAt(normalize(way.zxy * vec3(1.0, 1.0, -1.0)), two * 11.0), abs(2.0 * one - 1.0));
      vec3 big = gasAt(way, 0.0);

      float hot = 0.66 + 0.2 * (cells.r - 0.6) + 0.55 * (cells.g - 0.48) + 0.4 * (big.g - 0.48);
      float magnet = 0.0, umbra = 0.0, penumbra = 0.0;
      ${SPOTS.map(([latitude, longitude, size]) => `{
        float turned = ${longitude.toFixed(3)} + time * ${((Math.PI * 2) / TURN_TIME).toFixed(5)} * (speedAt(${Math.sin(latitude).toFixed(4)}) - 1.0);
        vec3 middle = vec3(${Math.cos(latitude).toFixed(4)} * sin(turned), ${Math.sin(latitude).toFixed(4)}, ${Math.cos(latitude).toFixed(4)} * cos(turned));
        float gap = distance(way, middle) / ${size.toFixed(3)} + 0.5 * (cells.g - 0.5);
        umbra = max(umbra, 1.0 - smoothstep(0.38, 0.55, gap));
        penumbra = max(penumbra, 1.0 - smoothstep(0.8, 1.05, gap));
        magnet += exp(-gap * gap * 0.16);
      }`).join("\n      ")}
      // Magnetic fields hold the gas back in a spot, so it is cooler. Around the spots it is hotter.
      hot += magnet * (0.13 + 0.4 * big.b);
      hot -= 0.2 * smoothstep(0.55, 0.95, big.b) * (1.0 - min(1.0, magnet));
      hot = mix(hot, 0.4 + 0.2 * cells.b, penumbra * 0.8);
      hot = mix(hot, 0.1, umbra * 0.92);
      // At the edge we look into higher, cooler gas.
      float edge = 1.0 - 0.52 * (1.0 - seen.z) - 0.14 * pow(1.0 - seen.z, 3.0);
      hot = hot * edge + 0.1 * shine;
      for (int i = 0; i < 2; i++) {
        float gap = distance(at, flares[i].xy);
        // The two bright ribbons that a flare leaves on the ground.
        vec2 turnedAt = mat2(cos(flares[i].w), -sin(flares[i].w), sin(flares[i].w), cos(flares[i].w)) * (at - flares[i].xy);
        float ribbons = exp(-pow((abs(turnedAt.y + 0.04 * sin(turnedAt.x * 24.0)) - 0.035) * 60.0, 2.0)) * exp(-pow(turnedAt.x * 6.5, 2.0));
        hot += flares[i].z * (0.75 * exp(-gap * gap * 26.0) + 1.2 * ribbons);
      }
      light = heat(hot);
      cover = edgeOf(far);
      light *= cover;
    }

    if (cover < 1.0) {
      float up = max(0.0, far - 1.0), angle = atan(at.y, at.x);
      vec2 ring = vec2(angle / 6.2831853, 0.0);
      // The corona: long streamers of thin gas that flow away.
      float wide = texture2D(gas, vec2(ring.x + 0.003 * time, 0.5 + 0.07 * up - 0.006 * time)).g;
      float fine = texture2D(gas, vec2(ring.x * 3.0 - 0.002 * time, 0.35 + 0.1 * up - 0.017 * time)).b;
      float reach = 1.7 + 2.6 * smoothstep(0.62, 0.36, wide);
      float corona = exp(-up * reach) * (0.34 + 0.42 * shine) * (0.55 + 1.1 * wide) + 0.3 * fine * exp(-up * 2.8);
      vec3 outside = mix(vec3(1.0, 0.36, 0.08), vec3(1.0, 0.72, 0.34), exp(-up * 3.0)) * corona * 0.72;
      // Grass of fire at the edge: thousands of small jets.
      float jets = texture2D(gas, vec2(ring.x * 5.0, 0.4 + 0.02 * time)).r;
      outside += vec3(1.0, 0.27, 0.1) * 1.1 * exp(-up * (75.0 - 42.0 * jets));

      // Arches of gas that hang in the magnetic field. New ones grow when the old ones are gone.
      for (int i = 0; i < 4; i++) {
        float life = time / (17.0 + 3.0 * float(i)) + 0.27 * float(i), age = fract(life);
        float chance = fract(sin(floor(life) * 91.7 + float(i) * 37.3) * 4375.5);
        float gap = angle - 6.2831853 * chance;
        gap = abs(gap - 6.2831853 * floor(gap / 6.2831853 + 0.5)) * sign(sin(gap));
        float grown = sin(age * 3.1415927), wideness = 0.1 + 0.11 * fract(chance * 17.0), tall = (0.16 + 0.24 * fract(chance * 31.0)) * (0.35 + 0.65 * grown);
        vec2 arch = vec2(gap / wideness, up / tall);
        float threads = texture2D(gas, vec2(chance + arch.x * 0.05, 0.5 + arch.y * 0.05 + 0.012 * time)).g;
        float line = length(arch) - 1.0 + 0.55 * (threads - 0.5);
        float glow = exp(-line * line * 60.0) + 0.4 * exp(-pow((line + 0.28) * 9.0, 2.0)) + 0.1 * smoothstep(0.1, -0.5, line);
        outside += vec3(1.0, 0.33, 0.13) * glow * grown * 0.95 * smoothstep(0.35, 0.65, threads + 0.12);
      }
      for (int i = 0; i < 2; i++) outside += vec3(1.0, 0.75, 0.45) * flares[i].z * 0.55 * exp(-distance(at, flares[i].xy) * 4.2);
      light += outside * (1.0 - cover) * (1.0 - smoothstep(2.2, ${SUN_REACH.toFixed(1)}, far));
    }
    gl_FragColor = vec4(light, cover) * strength;
  }
`;

/** The sun. It turns, its gas boils, it has spots, and sometimes it has a flare. */
export function createSun(renderer: WebGLRenderer, screen: IUniform<Vector2>) {
  const gas = paintOnce(renderer, { width: 1024, height: 512, fragmentShader: gasPainter, options: { wrapT: MirroredRepeatWrapping } });
  const uniforms = {
    gas: { value: gas.texture },
    spin: { value: new Matrix3() },
    sun: { value: null },
    time: { value: 0 },
    shine: { value: 0.5 },
    strength: { value: 1 },
    flares: { value: [new Vector4(9, 9, 0, 0), new Vector4(9, 9, 0, 0)] },
  };
  const { sheet, place } = createScreenSheet(fragmentShader, uniforms, screen, 3);
  return {
    sheet,
    place,
    uniforms,
    update(time: number, shine: number, strength: number) {
      setSpin(uniforms.spin.value, LEAN, (time / TURN_TIME) * Math.PI * 2);
      uniforms.time.value = time;
      uniforms.shine.value = shine;
      uniforms.strength.value = strength;
    },
    dispose: () => gas.dispose(),
  };
}
