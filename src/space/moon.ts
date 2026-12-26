import { type IUniform, LinearMipmapLinearFilter, Matrix3, Matrix4, Vector3, Vector4, type WebGLRenderer } from "three";
import { moonAt } from "./astronomy";
import { NOISE, paintInParts } from "./paint";
import { BALL, createSheet } from "./sheet";

/** The dark seas, at their real places: latitude, longitude and radius in degrees. */
const SEAS = [
  [33, -16, 18], [28, 18, 10.5], [8.5, 31, 12], [2, 25, 8], [17, 59, 7.6], [-8, 51, 10.5], [-15, 35, 6], [-21, -17, 11],
  [-24, -39, 6.6], [-10, -23, 7], [13, 4, 4.5], [7, -31, 9], [20, -57, 14], [5, -52, 14], [38, -55, 11], [-8, -47, 9],
  [57, -25, 6], [58, -8, 5], [57, 9, 5], [55, 25, 5], [13, 87, 5], [-2, 86, 6],
  // The far side has almost none.
  [27, 147, 4.5], [-20, 129, 3.5], [-34, 163, 5],
];

/** Famous craters: latitude, longitude, radius (a little too big, so that we can see them), and how bright their rays are. */
const CRATERS = [
  [-43.3, -11.4, 2.3, 1], [9.6, -20.1, 2.2, 0.75], [8.1, -38, 1.3, 0.6], [23.7, -47.4, 1.4, 0.65], [51.6, -9.4, 2.2, -0.5],
  [-8.9, 61, 2.5, 0.15], [16.1, 46.8, 1, 0.45], [-58.4, -14.4, 4.2, 0], [-9.2, -1.8, 2.8, 0], [-13.4, -2.8, 2.1, 0], [-11.4, 26.4, 1.9, 0.1],
  [-17.6, -39.9, 2, 0], [-5.2, -68.6, 3.4, -0.35], [-29.9, 60.8, 3, 0.1], [46.7, 44.4, 1.7, 0], [-21.6, 124.7, 2, 0.5], [36, 103, 1.2, 0.8],
];

const toWay = (latitude: number, longitude: number) => {
  const [up, around] = [(latitude * Math.PI) / 180, (longitude * Math.PI) / 180];
  return new Vector3(Math.cos(up) * Math.sin(around), Math.sin(up), Math.cos(up) * Math.cos(around));
};
/** A place and a size on the ball, for the shader. */
const toSpot = (latitude: number, longitude: number, size: number) => new Vector4(...toWay(latitude, longitude).toArray(), (size * Math.PI) / 180);

/** A map of the whole moon. Red is how bright the ground is, green is how high it is, and blue is how old. */
const mapPainter = /* glsl */ `
  ${NOISE}
  // Lists and loops, because a program that spells everything out takes a second to start.
  uniform vec4 seas[${SEAS.length}], craters[${CRATERS.length}];
  uniform float rays[${CRATERS.length}];

  vec3 luck(vec3 cell) {
    return fract(sin(vec3(dot(cell, vec3(127.1, 311.7, 74.7)), dot(cell, vec3(269.5, 183.3, 246.1)), dot(cell, vec3(113.5, 271.9, 124.6)))) * 43758.5453);
  }

  /** A bowl with a raised edge. "x" is 1 at the edge. */
  float crater(float x) {
    float edge = (x - 1.0) * (x < 1.0 ? 4.5 : 2.6);
    return x > 2.6 ? 0.0 : min(0.0, x * x - 1.0) * 0.75 + 0.5 * exp(-edge * edge);
  }

  /** Thousands of craters by chance. Many small ones, few big ones. */
  vec2 field(vec3 way, float many, float share) {
    vec3 at = way * many, cell = floor(at);
    vec2 sum = vec2(0.0);
    for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
      vec3 here = cell + vec3(x, y, z), chance = luck(here);
      if (chance.x > share) continue;
      vec3 middle = here + 0.2 + 0.6 * chance.yzx;
      float size = 0.16 + 0.34 * chance.y * chance.y;
      float far = distance(at, middle) / size;
      sum.x += crater(far) * size;
      // A few are young, and still have bright dust around them.
      sum.y += step(chance.z, 0.09) * exp(-far * far * 0.5);
    }
    return sum / vec2(many, 1.0);
  }

  float sea(vec3 way, vec3 middle, float size) {
    return smoothstep(-0.075, 0.06, size - distance(way, middle));
  }

  /** A named crater with rays: x is the light, y is the height. */
  vec2 named(vec3 way, vec3 middle, float size, float shining) {
    float far = distance(way, middle);
    vec3 side = normalize(cross(middle, vec3(0.13, 1.0, 0.07))), up = cross(side, middle);
    float angle = atan(dot(way - middle, up), dot(way - middle, side));
    vec3 around = vec3(cos(angle), sin(angle), far * 0.35);
    float streak = pow(noise(vec3(around.xy * 7.0, far * 1.2 + size * 90.0)), 2.6) * 1.9 + 0.35 * noise(vec3(around.xy * 22.0, 4.0));
    float shine = shining > 0.0 ? shining * (0.55 * exp(-pow(far / size * 0.6, 2.0)) + streak * exp(-far * 2.1) * smoothstep(size * 0.8, size * 2.5, far) * 0.42) : shining * smoothstep(size, size * 0.8, far);
    // A small mountain in the middle, like in all big craters.
    return vec2(shine, (crater(far / size) + 0.4 * exp(-pow(far / size * 6.0, 2.0))) * size * 0.8);
  }

  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    float rough = cloud(way * 5.0), fine = cloud(way * 19.0 + 4.0);
    vec3 bent = normalize(way + 0.24 * (vec3(cloud(way * 4.5), cloud(way * 4.5 + 7.0), cloud(way * 4.5 + 13.0)) - 0.48)
      + 0.05 * (vec3(noise(way * 26.0), noise(way * 26.0 + 5.0), noise(way * 26.0 + 9.0)) - 0.5));

    float dry = 1.0;
    for (int i = 0; i < ${SEAS.length}; i++) dry *= 1.0 - sea(bent, seas[i].xyz, seas[i].w);
    float dark = 1.0 - dry;

    vec2 sizes[4];
    for (int i = 0; i < 4; i++) sizes[i] = field(way, i == 0 ? 5.0 : i == 1 ? 11.0 : i == 2 ? 25.0 : 52.0, i == 0 ? 0.42 : 0.45 + 0.05 * float(i));
    vec2 big = sizes[0], middle = sizes[1], small = sizes[2], tiny = sizes[3];
    // Lava filled the old craters in the seas, so the seas are smooth.
    float old = 1.0 - 0.86 * dark;
    float height = old * (big.x + middle.x + 0.05 * rough) + (0.35 + 0.65 * old) * (small.x + tiny.x) - 0.006 * dark + 0.012 * fine;

    float light = mix(0.74 + 0.3 * (rough - 0.5), 0.4 + 0.42 * (rough - 0.5), dark);
    light += 0.12 * (fine - 0.5) + 0.1 * (small.y + tiny.y) + 0.8 * old * (big.x + middle.x);
    vec2 one;
    for (int i = 0; i < ${CRATERS.length}; i++) {
      one = named(way, craters[i].xyz, craters[i].w, rays[i]);
      light += one.x * 0.55;
      height += one.y;
    }
    gl_FragColor = vec4(clamp(light, 0.08, 1.0), clamp(0.5 + height * 3.0, 0.0, 1.0), dark, 1.0);
  }
`;

const WIDTH = 1024;

/** Paints the ball of the moon. The light comes from "sun", and the dark side still gets some light from the Earth. */
export const MOON = /* glsl */ `
  ${BALL}
  uniform sampler2D map;
  uniform float detail;

  vec4 paintMoon(vec2 at, float relief) {
    float far = length(at);
    if (far > 1.0) return vec4(0.0);
    vec3 seen = bulge(at), way = spin * seen;
    vec2 uv = onMap(way);
    vec4 here = textureLod(map, uv, detail);
    // The slope of the ground, from the heights next to it.
    vec2 gap = vec2(1.0, 2.0) * exp2(detail) / ${WIDTH.toFixed(1)};
    float level = max(0.12, sqrt(1.0 - way.y * way.y));
    float east = (textureLod(map, uv + vec2(gap.x, 0.0), detail).g - textureLod(map, uv - vec2(gap.x, 0.0), detail).g) / (gap.x * 12.566 * level);
    float north = (textureLod(map, uv + vec2(0.0, gap.y), detail).g - textureLod(map, uv - vec2(0.0, gap.y), detail).g) / (gap.y * 6.283);
    vec3 toEast = normalize(vec3(way.z, 0.0, -way.x)), toNorth = cross(way, toEast);
    vec3 facing = normalize(way - relief * (toEast * east + toNorth * north)) * spin;

    // Moon dust throws light straight back. That is why a full moon looks flat, and not like a ball.
    float fall = dot(facing, sun), day = smoothstep(-0.03, 0.06, dot(seen, sun)) * max(0.0, fall);
    float light = 2.0 * day / (day + max(0.12, seen.z) + 0.08);
    vec3 ground = here.r * mix(vec3(1.0, 0.975, 0.93), vec3(0.9, 0.95, 1.0), here.b);
    vec3 colour = pow(ground, vec3(1.25)) * light * 1.08 + ground * vec3(0.03, 0.045, 0.06);
    float cover = edgeOf(far);
    return vec4(colour * cover, cover);
  }
`;

const fragmentShader = /* glsl */ `
  ${MOON}
  void main() {
    float far = length(spot) * 1.5;
    vec4 moon = paintMoon(spot * 1.5, 0.24);
    // Soft light around the bright side.
    float side = 0.5 + 0.5 * dot(spot / max(0.001, length(spot)), sun.xy) + max(0.0, sun.z) * 0.5;
    vec3 halo = vec3(0.5, 0.62, 0.66) * 0.3 * lit * side * exp(-max(0.0, far - 1.0) * 6.5) * (1.0 - smoothstep(1.2, 1.5, far));
    gl_FragColor = vec4(moon.rgb + halo * (1.0 - moon.a), moon.a);
  }
`;

/** How to read the map for a moon that is this many pixels wide, so that small craters don't flicker. */
export const findDetail = (radius: number) => Math.max(0, Math.log2(WIDTH / (Math.PI * 2 * Math.max(1, radius))));

/** From how we see a ball to its own map: it leans, and it has turned this far. */
export function setSpin(spin: Matrix3, lean: number, turned: number) {
  const own = new Matrix4().makeRotationZ(lean).multiply(new Matrix4().makeRotationY(turned));
  return spin.setFromMatrix4(own.transpose());
}

/** How long one turn takes. The real moon needs 27.3 days. */
const TURN_TIME = 150;

/** The moon, with the light that it really has today. Half the width of the sheet is 1.5 moons. */
export function createMoon(renderer: WebGLRenderer, order: number) {
  const lists = {
    seas: { value: SEAS.map(([latitude, longitude, size]) => toSpot(latitude, longitude, size * 1.05)) },
    craters: { value: CRATERS.map(([latitude, longitude, size]) => toSpot(latitude, longitude, size)) },
    rays: { value: CRATERS.map((crater) => crater[3]) },
  };
  const picture = { width: WIDTH, height: WIDTH / 2, fragmentShader: mapPainter, uniforms: lists, options: { generateMipmaps: true, minFilter: LinearMipmapLinearFilter } };
  const { target: map, paintPart } = paintInParts(renderer, picture, 16);
  let isPainted = false;
  const { angle, lit } = moonAt(new Date());
  const sunWay = (angle * Math.PI) / 180;
  const uniforms: Record<string, IUniform> = {
    map: { value: map.texture },
    detail: { value: 0 },
    spin: { value: new Matrix3() },
    lit: { value: lit },
    // In Sweden, a growing moon is lit from the right.
    sun: { value: new Vector3(Math.sin(sunWay), 0.12 * Math.sin(sunWay), -Math.cos(sunWay)).normalize() },
  };
  const sheet = createSheet(`uniform float lit;\n${fragmentShader}`, uniforms, order);
  return {
    sheet,
    map,
    isReady: () => isPainted,
    /** "radius" is how big the moon is on the screen, in real pixels. */
    update(time: number, radius: number) {
      if (!isPainted) isPainted = paintPart();
      // It starts with the side that we know, and turns slowly to the side that nobody saw before 1959.
      setSpin(uniforms.spin.value, 0.12, 0.12 + (time / TURN_TIME) * Math.PI * 2);
      uniforms.detail.value = findDetail(radius);
    },
    dispose: () => map.dispose(),
  };
}
