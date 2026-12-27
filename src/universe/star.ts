import { type IUniform, Matrix3, Matrix4, RepeatWrapping, type Vector2, Vector4, type WebGLRenderer } from "three";
import { NOISE, paintInParts } from "@/space/paint";
import { BALL, createScreenSheet } from "@/space/sheet";

/** The sheet reaches this many star radii from the middle, so that there is room for the corona. */
export const STAR_REACH = 4.2;
/** One turn at the equator, in seconds. The real sun needs 25 days, and 35 days at the poles. */
const TURN_TIME = 90;
/** The axis of the sun leans 7.25 degrees. We lean it a little more, so that people can see it. */
const LEAN = -0.2;

/** Maps of the gas: red has the small cells, green has big clouds, blue has long threads, and alpha has fine grain. */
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
    return smoothstep(0.0, 0.5, second - first);
  }
  float strands(vec3 at) {
    float sum = 0.0, part = 0.6;
    for (int i = 0; i < 4; i++) {
      float one = 1.0 - abs(2.0 * noise(at) - 1.0);
      sum += part * pow(one, 4.0);
      at = at * 2.1 + 5.1;
      part *= 0.55;
    }
    return sum;
  }
  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    vec3 swirl = vec3(cloud(way * 4.0), cloud(way * 4.0 + 4.0), cloud(way * 4.0 + 9.0)) - 0.48;
    vec3 bent = way + 0.42 * swirl;
    vec3 fine = way + 0.05 * vec3(cloud(way * 14.0), cloud(way * 14.0 + 4.0), cloud(way * 14.0 + 9.0));
    gl_FragColor = vec4(cells(fine * 46.0), cloud(bent * 6.0 + 1.5 * cloud(bent * 5.0)), strands(bent * 5.5), 0.5 * cells(fine * 21.0) + 0.5 * cloud(fine * 60.0));
  }
`;

/** Pairs of sunspots: latitude, longitude, size. They live in two belts, never at the poles. */
const SPOTS = [
  [0.32, 0.15, 0.05], [0.24, 0.33, 0.024], [-0.3, 1.7, 0.044], [-0.2, 1.83, 0.02], [0.4, 2.9, 0.046], [0.31, 3.04, 0.022],
  [-0.42, 3.9, 0.055], [-0.33, 4.08, 0.026], [0.22, 5.0, 0.045], [0.14, 5.15, 0.02],
];

const fragmentShader = /* glsl */ `
  ${BALL}
  uniform sampler2D gas;
  uniform float time, shine, strength, call;
  /** Two flares: where on the sheet, how strong, and an angle by chance. */
  uniform vec4 flares[2];
  /** How old the cloud of gas from each flare is, from 0 to 1. Outside of that there is none. */
  uniform vec2 ages;

  /** The equator turns faster than the poles. */
  float speedAt(float height) { float h = height * height; return 1.0 - 0.17 * h - 0.17 * h * h; }

  vec4 look(vec2 uv) {
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + 0.5);
    dy.x -= floor(dy.x + 0.5);
    return textureGrad(gas, uv, dx, dy);
  }
  vec4 gasAt(vec3 way, float clock) {
    vec2 uv = onMap(way);
    uv.x -= clock * (speedAt(way.y) - 1.0) / ${TURN_TIME.toFixed(1)};
    return look(uv);
  }
  float around(float value) { return value - floor(value + 0.5); }

  /** Real amounts of light, from dark red over orange to a white that is much brighter than the screen. */
  vec3 heat(float t) {
    t = max(0.0, t);
    vec3 cool = vec3(0.3, 0.028, 0.003), warm = vec3(1.35, 0.3, 0.032), hot = vec3(4.6, 2.0, 0.52), white = vec3(16.0, 11.5, 6.6);
    vec3 light = mix(cool * 0.25, cool, smoothstep(0.0, 0.2, t));
    light = mix(light, warm, smoothstep(0.14, 0.48, t));
    light = mix(light, hot, smoothstep(0.42, 0.86, t));
    return mix(light, white, smoothstep(0.82, 1.7, t));
  }

  /** Gas streams in the sky around the star. The strands follow the field lines, away from the star. */
  float stream(float turned, float up, float often, float speed) {
    return textureLod(gas, vec2(turned * often, 0.5 + 0.11 * log(1.0 + up * 2.2) - speed * time), 0.0).g;
  }

  void main() {
    vec2 at = spot * ${STAR_REACH.toFixed(1)};
    float far = length(at);
    vec3 light = vec3(0.0);
    float cover = 0.0;

    if (far < 1.0) {
      vec3 seen = bulge(at), way = spin * seen;
      // Gas bubbles live a short time. Two sets take turns, so that the uneven turning never winds them up.
      float round = time / 14.0, one = fract(round), two = fract(round + 0.5);
      vec4 big = gasAt(way, 0.0);
      vec3 pushed = way + 0.03 * (vec3(big.g, big.b, big.a) - 0.4);
      vec4 cells = mix(gasAt(normalize(pushed), one * 14.0), gasAt(normalize(pushed.zxy * vec3(1.0, 1.0, -1.0)), two * 14.0), abs(2.0 * one - 1.0));

      float hot = 0.47 + 0.24 * (cells.r - 0.6) + 0.26 * (cells.a - 0.5) + 0.75 * (cells.g - 0.46) + 0.8 * (big.g - 0.47);
      float magnet = 0.0, umbra = 0.0, penumbra = 0.0;
      ${SPOTS.map(([latitude, longitude, size]) => `{
        float turned = ${longitude.toFixed(3)} + time * ${((Math.PI * 2) / TURN_TIME).toFixed(5)} * (speedAt(${Math.sin(latitude).toFixed(4)}) - 1.0);
        vec3 middle = vec3(${Math.cos(latitude).toFixed(4)} * sin(turned), ${Math.sin(latitude).toFixed(4)}, ${Math.cos(latitude).toFixed(4)} * cos(turned));
        float gap = distance(way, middle) / ${size.toFixed(3)} + 1.5 * (big.g - 0.5) + 0.9 * (cells.g - 0.5);
        umbra = max(umbra, 1.0 - smoothstep(0.42, 0.6, gap));
        penumbra = max(penumbra, 1.0 - smoothstep(0.85, 1.15, gap));
        magnet += exp(-gap * gap * 0.12);
      }`).join("\n      ")}
      magnet = min(1.3, magnet);
      // Bright arches of gas stand around the spots, and dark threads of cooler gas hang everywhere else.
      hot += magnet * (0.0 + 1.05 * cells.b * cells.b + 0.5 * big.b);
      hot -= 0.52 * smoothstep(0.42, 0.9, big.b) * (1.0 - min(1.0, magnet * 1.4)) * (0.6 + 0.4 * cells.a);
      hot = mix(hot, 0.3 + 0.3 * cells.a, penumbra * 0.75);
      hot = mix(hot, 0.1, umbra * 0.95);
      hot += 0.09 * shine + 0.08 * call;
      for (int i = 0; i < 2; i++) {
        vec2 from = at - flares[i].xy;
        float gap = length(from);
        // The two bright ribbons that a flare leaves on the ground.
        vec2 turnedAt = mat2(cos(flares[i].w), -sin(flares[i].w), sin(flares[i].w), cos(flares[i].w)) * from;
        float ribbons = exp(-pow((abs(turnedAt.y + 0.05 * (cells.g - 0.5) + 0.03 * sin(turnedAt.x * 24.0)) - 0.035) * 60.0, 2.0)) * exp(-pow(turnedAt.x * 6.5, 2.0));
        hot += flares[i].z * (0.55 * exp(-gap * gap * 30.0) + 1.5 * ribbons);
      }
      light = heat(hot);
      // In this light we see the thin gas above the surface, and at the edge we look through more of it.
      float edge = 1.0 - seen.z;
      light *= 1.0 - 0.45 * edge;
      light += vec3(2.7, 0.62, 0.09) * (0.45 * pow(edge, 2.4) + 1.5 * pow(edge, 9.0)) * (0.7 + 0.6 * cells.g);
      cover = edgeOf(far);
      light *= cover;
    }

    if (cover < 1.0) {
      float up = max(0.0, far - 1.0), angle = atan(at.y, at.x), turned = angle / 6.2831853;
      // The corona: thin gas that flows away in long streamers. The hotter it is, the whiter it shines.
      float wide = stream(turned, up, 1.0, 0.0035), fine = stream(turned + 0.05 * wide, up, 3.0, 0.009), hair = stream(turned + 0.02 * fine, up, 9.0, 0.014);
      float beam = smoothstep(0.3, 0.68, wide) * (0.45 + 1.1 * fine) * (0.6 + 0.8 * hair);
      float near = exp(-up * 7.5), middle = exp(-up * 2.5), long_ = exp(-up * 1.15);
      float push = 0.75 + 0.6 * shine + 0.7 * call;
      vec3 outside = vec3(3.2, 1.05, 0.25) * near * (0.35 + 0.9 * beam) + vec3(0.95, 0.31, 0.075) * middle * (0.08 + 0.62 * beam) * push;
      outside += vec3(0.17, 0.08, 0.05) * long_ * (0.1 + 0.9 * beam * beam) * push;
      // Grass of fire at the edge: thousands of small jets.
      float jets = textureLod(gas, vec2(turned * 6.0, 0.4 + 0.012 * time), 0.0).r;
      outside += vec3(4.4, 0.95, 0.16) * exp(-up * (120.0 - 74.0 * jets));

      // Arches of gas that hang in the magnetic field. New ones grow when the old ones are gone.
      for (int i = 0; i < 5; i++) {
        float life = time / (19.0 + 3.0 * float(i)) + 0.23 * float(i), age = fract(life);
        float chance = fract(sin(floor(life) * 91.7 + float(i) * 37.3) * 4375.5);
        float gap = around(turned - chance) * 6.2831853;
        float grown = sin(age * 3.1415927), broad = 0.07 + 0.1 * fract(chance * 17.0), tall = (0.12 + 0.26 * fract(chance * 31.0)) * (0.3 + 0.7 * grown);
        vec2 arch = vec2(gap / broad + 0.35 * (fract(chance * 53.0) - 0.5) * up / tall, up / tall);
        float round_ = length(arch);
        if (round_ > 1.7) continue;
        float bend = atan(arch.y, arch.x);
        vec2 on = vec2(chance + bend * 0.035, 0.5 + round_ * 0.045);
        float gasOn = textureLod(gas, on + vec2(0.006 * time, 0.0), 0.0).g, thin = textureLod(gas, on * vec2(2.0, 3.0) - vec2(0.01 * time, 0.0), 0.0).b;
        float line = round_ - 1.0 + 0.5 * (gasOn - 0.5);
        // One bundle, made of many thin strands.
        float strands = 0.25 + 1.9 * pow(0.5 + 0.5 * sin(line * 46.0 + 9.0 * gasOn), 3.0) + 1.1 * thin;
        float glow = exp(-line * line * 34.0) * strands + 0.07 * smoothstep(0.1, -0.5, line);
        outside += vec3(3.4, 0.72, 0.13) * glow * grown * smoothstep(0.3, 0.6, gasOn + 0.1);
      }

      for (int i = 0; i < 2; i++) {
        float age = i == 0 ? ages.x : ages.y;
        vec2 from = at - flares[i].xy;
        outside += vec3(5.0, 2.6, 1.1) * flares[i].z * (0.5 * exp(-length(from) * 5.0) + 0.09 * exp(-length(from) * 1.3));
        if (age <= 0.0 || age >= 1.0) continue;
        // An eruption: a bubble of gas flies away. Its front is thin and bright, and the cool gas inside is a twisted rope.
        vec2 away = normalize(flares[i].xy), side = vec2(-away.y, away.x);
        float gone = 1.0 - pow(1.0 - age, 1.8), size = 0.1 + 1.05 * gone, lift = 0.05 + 1.5 * gone;
        vec2 near_ = vec2(dot(from, side), dot(from, away) - lift);
        float bend = atan(near_.x, near_.y);
        vec2 on = vec2(flares[i].w, 0.5) + near_ * 0.13 / (0.55 + gone);
        float rough = textureLod(gas, on, 0.0).g - 0.48, thin = textureLod(gas, on * 1.7 + 0.02 * rough, 0.0).b, grain = textureLod(gas, on * 3.0, 0.0).g;
        float ring = length(near_ * vec2(1.0, near_.y > 0.0 ? 1.12 : 0.62)) / size - 1.0 + 0.62 * rough;
        float front = exp(-ring * ring * 60.0) * (0.35 + 1.3 * thin) * smoothstep(-0.9, 0.35, near_.y / size);
        float rope = exp(-pow((length(near_ * vec2(1.0, near_.y > 0.0 ? 1.4 : 0.5)) / size - 0.5 + 0.9 * rough) * 5.2, 2.0)) * (0.2 + 2.2 * thin * grain + 0.6 * pow(0.5 + 0.5 * sin(rough * 60.0 + bend * 3.0), 4.0));
        float inside = 0.16 * smoothstep(0.1, -0.6, ring) * (0.3 + 1.6 * grain * grain);
        float fades = smoothstep(0.0, 0.06, age) * pow(1.0 - age, 1.5);
        outside += (vec3(1.5, 0.62, 0.26) * front + mix(vec3(5.4, 1.5, 0.3), vec3(1.6, 0.3, 0.07), gone) * rope + vec3(0.9, 0.24, 0.07) * inside) * fades;
      }
      // Whoever points at the star sees a thin ring answer.
      outside += vec3(1.9, 1.25, 0.6) * call * (exp(-pow((far - 1.34) * 95.0, 2.0)) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(angle + time * 0.7), 3.0)));
      light += outside * (1.0 - cover) * (1.0 - smoothstep(2.6, ${STAR_REACH.toFixed(1)}, far));
    }
    gl_FragColor = vec4(light, cover) * strength;
  }
`;

/** Our star. It turns, its gas boils, it has spots, arches and flares, and sometimes it throws out a cloud of gas. */
export function createStar(renderer: WebGLRenderer, screen: IUniform<Vector2>, { isSmall = false, order = 3 } = {}) {
  const width = isSmall ? 1024 : 2048;
  const gas = paintInParts(renderer, { width, height: width / 2, fragmentShader: gasPainter, options: { wrapT: RepeatWrapping, generateMipmaps: false } }, isSmall ? 1 : 12);
  const uniforms = {
    gas: { value: gas.target.texture },
    spin: { value: new Matrix3() },
    sun: { value: null },
    time: { value: 0 },
    shine: { value: 0.5 },
    strength: { value: 1 },
    /** How much the visitor points at it, from 0 to 1. */
    call: { value: 0 },
    flares: { value: [new Vector4(9, 9, 0, 0), new Vector4(9, 9, 0, 0)] },
    ages: { value: { x: -1, y: -1 } },
  };
  const { sheet, place } = createScreenSheet(fragmentShader, uniforms, screen, order);
  let isPainted = false;
  const eruptions = createEruptions(uniforms.flares.value, uniforms.ages.value);
  return {
    sheet,
    place,
    uniforms,
    erupt: eruptions.erupt,
    isReady: () => isPainted,
    finish() {
      while (!isPainted) isPainted = gas.paintPart();
    },
    update(time: number, shine: number, strength: number) {
      if (!isPainted) isPainted = gas.paintPart();
      sheet.visible = isPainted && strength > 0;
      setSpin(uniforms.spin.value, LEAN, (time / TURN_TIME) * Math.PI * 2);
      uniforms.time.value = time;
      uniforms.shine.value = shine;
      uniforms.strength.value = strength;
      eruptions.update(time);
    },
    dispose: () => gas.target.dispose(),
  };
}
export type Star = ReturnType<typeof createStar>;

/** How long an eruption lasts, in seconds, and how often there is one. */
const LAST = 9;
const PAUSE = 8;

/** Decides when and where the star has a flare. Two can happen at the same time. */
function createEruptions(flares: Vector4[], ages: { x: number; y: number }) {
  const starts = [-99, -99];
  let now = 0;
  let next = 2.2;

  /** "angle" is the side of the star where it happens. Without it, chance decides. */
  function erupt(angle = Math.random() * Math.PI * 2) {
    const i = starts[0] <= starts[1] ? 0 : 1;
    // Never cut one off in the middle, and never two flashes right after each other.
    if (now - starts[i] < LAST || starts.some((start) => now - start < 0.7)) return;
    const far = 0.9 + 0.08 * Math.random();
    starts[i] = now;
    flares[i].set(Math.cos(angle) * far, Math.sin(angle) * far, 0, angle + 0.6);
    next = now + PAUSE + Math.random() * 5;
  }

  return {
    erupt,
    update(time: number) {
      now = time;
      if (time > next) erupt();
      starts.forEach((start, i) => {
        const age = time - start;
        // A flare gets bright softly, and fades slowly. A hard flash can be dangerous for some people.
        flares[i].z = Math.min(1, age / 0.6) * Math.exp(-Math.max(0, age - 0.6) * 0.9);
        ages[i ? "y" : "x"] = age / LAST;
      });
    },
  };
}

/** From how we see a ball to its own map: it leans, and it has turned this far. */
function setSpin(spin: Matrix3, lean: number, turned: number) {
  const own = new Matrix4().makeRotationZ(lean).multiply(new Matrix4().makeRotationY(turned));
  return spin.setFromMatrix4(own.transpose());
}
