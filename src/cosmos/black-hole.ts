import { FloatType, HalfFloatType, NearestFilter, type Texture, type WebGLRenderer } from "three";
import { NOISE, paintOnce } from "@/space/paint";
import { createSheet } from "./sheet";

/** Lengths are in sizes of the hole itself. The sheet reaches this far from the middle. */
export const REACH = 13;

/**
 * Follows one ray of light for every pixel. Close to the hole the ray bends, so we see the disc
 * behind the hole above and below it. Nothing here depends on time, so it is done only once.
 */
const followLight = (answer: "disc" | "sky") => /* glsl */ `
  void main() {
    vec3 place = vec3((spot * 2.0 - 1.0) * ${REACH.toFixed(1)}, 30.0), speed = vec3(0.0, 0.0, -1.0);
    vec3 turned = cross(place, speed);
    float bend = -1.5 * dot(turned, turned);
    // The disc is flat, and we see it almost from the side.
    vec3 up = normalize(vec3(0.0, 1.0, 0.17)), back = cross(vec3(1.0, 0.0, 0.0), up);
    vec4 hits = vec4(99.0);
    float count = 0.0, isCaught = 0.0;

    for (int i = 0; i < 260; i++) {
      float far = length(place);
      if (far < 1.0) { isCaught = 1.0; break; }
      if (far > 34.0) break;
      float step = 0.055 * far;
      vec3 before = place;
      speed += 0.5 * step * bend * place / pow(far, 5.0);
      place += step * speed;
      speed += 0.5 * step * bend * place / pow(length(place), 5.0);

      float from = dot(before, up), to = dot(place, up);
      if (from * to < 0.0) {
        vec3 hit = mix(before, place, from / (from - to));
        vec2 onDisc = vec2(hit.x, dot(hit, back));
        if (count < 0.5) hits.xy = onDisc;
        else if (count < 1.5) hits.zw = onDisc;
        count += 1.0;
      }
    }
    gl_FragColor = ${answer === "disc" ? "hits" : "vec4(normalize(speed), isCaught)"};
  }
`;

/** Hot gas that is pulled into long threads: around the hole from left to right, outwards from low to high. */
const gasPainter = /* glsl */ `
  ${NOISE}
  void main() {
    float angle = spot.x * 6.2831853;
    vec3 at = vec3(cos(angle) * 1.6, sin(angle) * 1.6, spot.y * 17.0);
    float threads = cloud(at + 1.4 * cloud(at * 0.7));
    float fine = cloud(vec3(at.xy * 2.4, spot.y * 60.0));
    gl_FragColor = vec4(smoothstep(0.26, 0.74, threads * 0.7 + fine * 0.3), fine, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D discs, discsExact, bent, gas, clouds;
  uniform float time;
  uniform mat4 modelMatrix;

  /** The gas close to the hole goes around faster. */
  float threads(vec2 at, float far, float clock) {
    float around = atan(at.y, at.x) / 6.2831853;
    return texture2D(gas, vec2(around - 0.09 * clock * pow(3.0 / far, 1.5), far / 12.0)).r;
  }

  vec4 disc(vec2 at) {
    float far = length(at);
    if (far < 2.2 || far > 11.5) return vec4(0.0);
    // The speeds would wind up the threads forever. So two pictures take turns, and each one starts again unseen.
    float round = time / 9.0;
    float one = fract(round), two = fract(round + 0.5);
    float gasHere = mix(threads(at, far, one * 9.0), threads(at.yx * vec2(1.0, -1.0), far, two * 9.0), abs(2.0 * one - 1.0));
    float thick = smoothstep(2.4, 3.1, far) * pow(1.0 - smoothstep(3.0, 11.5, far), 1.35);
    // The side that comes towards us is brighter.
    float towards = -at.x / far;
    float beam = pow(1.0 + 0.5 * towards * sqrt(3.0 / far), 2.6);
    float heat = pow(3.0 / far, 1.25);
    vec3 colour = mix(vec3(0.95, 0.4, 0.16), vec3(1.0, 0.9, 0.74), clamp(heat * 1.05 + 0.18 * towards, 0.0, 1.0));
    float light = thick * beam * (0.18 + 1.5 * gasHere) * (0.45 + 1.5 * heat);
    return vec4(colour * light, clamp(thick * (0.25 + gasHere) * 1.3, 0.0, 0.96));
  }

  /** Small stars for the sky around the hole, so that it can bend them. */
  float stars(vec3 way) {
    vec3 at = way * 58.0, cell = floor(at);
    vec3 luck = fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
    vec3 gap = at - cell - (0.25 + 0.5 * luck);
    return step(0.72, luck.x) * exp(-dot(gap, gap) * 90.0) * (0.3 + luck.y);
  }

  void main() {
    vec2 uv = spot * 0.5 + 0.5;
    float far = length(spot);
    vec4 hits = texture2D(discs, uv), exact = texture2D(discsExact, uv);
    // Between a hit and a miss there is nothing to mix.
    if (distance(hits.xy, exact.xy) > 1.2) hits.xy = exact.xy;
    bool isTorn = distance(hits.zw, exact.zw) > 0.6;
    vec4 front = disc(hits.xy), behind = isTorn ? vec4(0.0) : disc(hits.zw);
    vec4 gasSeen = front + (1.0 - front.a) * behind;

    vec4 ray = texture2D(bent, uv);
    mat3 toWorld = mat3(normalize(modelMatrix[0].xyz), normalize(modelMatrix[1].xyz), normalize(modelMatrix[2].xyz));
    vec3 seen = normalize(normalize(way) + toWorld * (ray.xyz + vec3(0.0, 0.0, 1.0)));
    vec3 sky = texture2D(clouds, vec2(atan(seen.x, seen.z) / 6.2831853 + 0.5, asin(clamp(seen.y, -1.0, 1.0)) / 3.1415927 + 0.5)).rgb;
    sky = GROUND + sky + vec3(0.85, 1.0, 0.93) * stars(seen);
    sky *= 1.0 - smoothstep(0.35, 0.9, ray.a);

    // Far away from the hole we see the real sky again.
    float cover = 1.0 - smoothstep(0.42, 0.72, far);
    vec3 light = gasSeen.rgb + (1.0 - gasSeen.a) * cover * sky;
    // Light that went around the hole more than once becomes one thin ring. It is too thin for the pictures.
    light += (1.0 - gasSeen.a) * vec3(1.0, 0.86, 0.68) * 0.9 * exp(-pow((far * REACH - 2.66) * 13.0, 2.0)) * (1.0 - 0.45 * spot.x / max(far, 0.01));
    light += vec3(1.0, 0.62, 0.34) * 0.11 * exp(-far * 5.5) * (1.0 - smoothstep(0.7, 1.0, far)) * (1.0 - smoothstep(0.35, 0.9, ray.a));
    gl_FragColor = vec4(1.0 - exp(-light * 1.25), max(gasSeen.a, cover));
  }
`;

/** A black hole with a glowing disc. "clouds" is the picture of the sky that it bends. */
export function createBlackHole(renderer: WebGLRenderer, clouds: Texture, ground: string) {
  const size = window.innerWidth < 768 ? 384 : 640;
  const canMix = renderer.extensions.has("OES_texture_float_linear") && renderer.extensions.has("EXT_color_buffer_float");
  const options = { type: canMix ? FloatType : HalfFloatType };
  const discs = paintOnce(renderer, { width: size, height: size, fragmentShader: followLight("disc"), options });
  const discsExact = paintOnce(renderer, { width: size, height: size, fragmentShader: followLight("disc"), options: { ...options, minFilter: NearestFilter, magFilter: NearestFilter } });
  const bent = paintOnce(renderer, { width: size, height: size, fragmentShader: followLight("sky"), options });
  const gas = paintOnce(renderer, { width: 1024, height: 256, fragmentShader: gasPainter });
  const pictures = { discs, discsExact, bent, gas };

  const uniforms = {
    time: { value: 0 },
    clouds: { value: clouds },
    ...Object.fromEntries(Object.entries(pictures).map(([name, picture]) => [name, { value: picture.texture }])),
  };
  const [red, green, blue] = [1, 3, 5].map((i) => (parseInt(ground.slice(i, i + 2), 16) / 255).toFixed(4));
  const sheet = createSheet(fragmentShader.replace("REACH", REACH.toFixed(1)).replace("GROUND", `vec3(${red}, ${green}, ${blue})`), uniforms, -6);
  return {
    sheet,
    update: (time: number) => void (uniforms.time.value = time),
    dispose: () => Object.values(pictures).forEach((picture) => picture.dispose()),
  };
}
