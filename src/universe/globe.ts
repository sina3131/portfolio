import { AdditiveBlending, BackSide, Color, Group, Mesh, NormalBlending, RingGeometry, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { loadMaps } from "./maps";

/** The place on the ball, and where the camera and the sun are, all as the ball itself sees them. */
const vertexShader = /* glsl */ `
  varying vec3 way, spot;
  void main() {
    way = position;
    vec4 world = modelMatrix * vec4(position, 1.0);
    spot = world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const HELPERS = /* glsl */ `
  uniform vec3 sun;
  uniform mat4 modelMatrix;
  varying vec3 way, spot;
  const float PI = 3.14159265;

  vec2 onMap(vec3 w) { return vec2(atan(w.x, w.z) / (2.0 * PI) + 0.5, asin(clamp(w.y, -1.0, 1.0)) / PI + 0.5); }
  /** Where the map meets itself, the graphics card would pick a much too small picture. */
  vec4 read(sampler2D map, vec2 uv) {
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + 0.5);
    dy.x -= floor(dy.x + 0.5);
    return textureGrad(map, uv, dx, dy);
  }
  float hash(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise(vec3 p) {
    vec3 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
  }
  float rough(vec3 p) { return 0.5 * noise(p) + 0.25 * noise(p * 2.1 + 3.0) + 0.125 * noise(p * 4.3 + 7.0) + 0.0625 * noise(p * 8.9 + 1.0); }
`;

/** A ball of rock without air. The slopes come from the map itself, and small stones from chance. */
const rockShader = /* glsl */ `
  ${HELPERS}
  uniform sampler2D map;
  uniform vec3 tint;
  uniform float relief, dusty, width, earthshine;
  float heightAt(vec2 uv) { vec3 c = read(map, uv).rgb; return dot(c, vec3(0.35, 0.45, 0.2)); }
  void main() {
    vec3 w = normalize(way), outward = normalize(mat3(modelMatrix) * w), us = normalize(cameraPosition - spot);
    vec2 uv = onMap(w), gap = vec2(1.0, 2.0) / width;
    vec3 ground = read(map, uv).rgb;
    ground = mix(ground, vec3(dot(ground, vec3(0.3, 0.6, 0.1))), 1.0 - dusty > 0.5 ? 0.3 : 0.0) * tint;
    vec3 east = normalize(vec3(w.z, 0.0001, -w.x)), north = cross(w, east);
    float level = max(0.2, sqrt(1.0 - w.y * w.y));
    float toEast = (heightAt(uv + vec2(gap.x, 0.0)) - heightAt(uv - vec2(gap.x, 0.0))) / level;
    float toNorth = heightAt(uv + vec2(0.0, gap.y)) - heightAt(uv - vec2(0.0, gap.y));
    // Grains that the map is too coarse for. They fade out where they would only flicker.
    float seen = length(fwidth(w)), close = smoothstep(0.012, 0.002, seen);
    float fine = 0.0;
    vec3 grain = vec3(0.0);
    if (close > 0.01) {
      vec3 at = w * 90.0;
      fine = rough(at);
      grain = vec3(rough(at + vec3(0.35, 0.0, 0.0)), rough(at + vec3(0.0, 0.35, 0.0)), rough(at + vec3(0.0, 0.0, 0.35))) - fine;
    }
    vec3 slope = normalize(w - relief * (east * toEast + north * toNorth) - grain * 0.75 * close);
    slope = normalize(mat3(modelMatrix) * slope);
    float high = dot(outward, sun);
    float falls = max(0.0, dot(slope, sun)) * smoothstep(-0.03, 0.07, high);
    // Moon dust throws light straight back, so a full moon looks flat. Bare rock does not.
    float back = 2.0 * falls / (falls + max(0.1, dot(slope, us)) + 0.06);
    float light = mix(falls, back * 0.62, dusty);
    ground *= 0.86 + 0.3 * fine * close + 0.14 * (1.0 - close);
    vec3 colour = ground * (light * 4.2 * vec3(1.0, 0.965, 0.91) + earthshine * vec3(0.35, 0.55, 1.0) * (0.35 + 0.65 * max(0.0, dot(slope, us))));
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const marsAir = /* glsl */ `
  float edge = 1.0 - max(0.0, dot(outward, us));
  colour += vec3(0.9, 0.5, 0.3) * pow(edge, 3.2) * 1.1 * smoothstep(-0.12, 0.5, high);
  // On Mars, the light around the sunset is blue.
  colour += vec3(0.2, 0.4, 0.85) * smoothstep(-0.12, 0.0, high) * smoothstep(0.12, 0.0, high) * (0.01 + 0.5 * pow(edge, 3.0));
`;

const earthShader = /* glsl */ `
  ${HELPERS}
  uniform sampler2D map, clouds, night, water;
  uniform float time;
  void main() {
    vec3 w = normalize(way), outward = normalize(mat3(modelMatrix) * w), us = normalize(cameraPosition - spot);
    vec2 uv = onMap(w);
    float drift = time * 0.0004;
    vec3 ground = read(map, uv).rgb;
    float sea = read(water, uv).r;
    float cover = read(clouds, uv + vec2(drift, 0.0)).r;
    // Small puffs that the map is too coarse for.
    float puffs = rough(w * 70.0 + vec3(time * 0.004));
    cover = clamp(cover * (0.62 + 0.8 * puffs), 0.0, 1.0);
    float high = dot(outward, sun);
    vec3 east = normalize(vec3(w.z, 0.0001, -w.x)), north = cross(w, east);
    vec3 own = normalize(transpose(mat3(modelMatrix)) * sun);
    vec2 away = vec2(dot(own, east), dot(own, north));
    // Clouds stand some kilometres above the ground, so their shadow falls beside them.
    float shadow = read(clouds, uv + vec2(drift, 0.0) + away * vec2(0.0016, 0.0032)).r;
    // Light on a cloud that faces the sun, and shade on its other side.
    float thick = read(clouds, uv + vec2(drift, 0.0) - away * vec2(0.0009, 0.0018)).r - read(clouds, uv + vec2(drift, 0.0) + away * vec2(0.0009, 0.0018)).r;

    ground = mix(ground * vec3(1.05, 1.0, 0.92), vec3(0.006, 0.028, 0.075) + ground * 0.55, sea);
    float falls = max(0.0, high), day = smoothstep(-0.12, 0.12, high);
    // Through more air, more of the blue is gone. That is what makes evenings red.
    vec3 through = exp(-vec3(0.05, 0.12, 0.28) / (max(0.0, high) + 0.09));
    vec3 light = through * (falls + 0.02) * 5.4 * day + vec3(0.05, 0.09, 0.17) * day;
    vec3 colour = ground * light * (1.0 - 0.72 * shadow * (1.0 - cover));

    // The sea is a mirror with waves on it.
    vec3 half_ = normalize(sun + us);
    float facing = max(0.0, dot(half_, outward));
    float fresnel = 0.02 + 0.98 * pow(1.0 - max(0.0, dot(half_, us)), 5.0);
    float mirror = 0.7 * pow(facing, 60.0) + 2.4 * pow(facing, 480.0);
    colour += through * vec3(1.0, 0.93, 0.8) * mirror * (0.35 + 6.0 * fresnel) * sea * (1.0 - cover) * day * 3.0;

    vec3 white = vec3(0.93, 0.95, 0.98) * (light * (0.92 + 1.1 * thick));
    colour = mix(colour, white * 0.86, smoothstep(0.02, 0.95, cover));
    vec3 lamps = read(night, uv).rgb;
    colour += lamps * lamps * vec3(1.0, 0.62, 0.27) * 5.5 * (1.0 - 0.85 * cover) * smoothstep(0.02, -0.16, high);
    colour += mix(ground, vec3(0.5), cover * 0.6) * vec3(0.004, 0.007, 0.013);
    // The blue air between us and the ground is thickest at the edge.
    float edge = 1.0 - max(0.0, dot(outward, us));
    vec3 air = vec3(0.13, 0.33, 0.92) * (0.05 + 1.25 * pow(edge, 2.6)) * smoothstep(-0.16, 0.45, high);
    air += vec3(1.0, 0.33, 0.08) * pow(edge, 1.7) * smoothstep(-0.16, -0.01, high) * smoothstep(0.17, 0.0, high) * 0.13;
    colour = colour * (1.0 - 0.55 * pow(edge, 3.0)) + air * 1.5;
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const gasShader = /* glsl */ `
  ${HELPERS}
  uniform sampler2D map;
  uniform vec3 tint, ringWay;
  uniform float time, flow, hasRings, pale;
  void main() {
    vec3 w = normalize(way), outward = normalize(mat3(modelMatrix) * w), us = normalize(cameraPosition - spot);
    vec2 uv = onMap(w);
    // Neighbouring belts blow in opposite directions. Two copies take turns, so that nothing is ever torn apart.
    float wind = sin(w.y * 22.0) * 0.006 * flow, round_ = time / 40.0, one = fract(round_), two = fract(round_ + 0.5);
    float swirl = (rough(w * vec3(14.0, 40.0, 14.0) + time * 0.02) - 0.47) * 0.006 * flow;
    vec3 a = read(map, uv + vec2(wind * (one - 0.5) * 4.0 + swirl, swirl)).rgb, b = read(map, uv + vec2(wind * (two - 0.5) * 4.0 + swirl, swirl)).rgb;
    vec3 gas = mix(a, b, abs(2.0 * one - 1.0)) * tint;
    gas = mix(gas, vec3(0.12, 0.3, 0.62) * (0.55 + 1.6 * dot(gas, vec3(0.3, 0.5, 0.2))), pale);
    float high = dot(outward, sun), falls = max(0.0, high);
    float light = falls * 3.6 * smoothstep(-0.05, 0.25, high);
    if (hasRings > 0.5) {
      // The shadow of the rings on the clouds.
      float along = -dot(outward, ringWay) / dot(sun, ringWay);
      float far = length(outward + sun * along);
      if (along > 0.0) light *= 1.0 - 0.72 * smoothstep(1.24, 1.3, far) * smoothstep(2.28, 2.22, far) * (1.0 - 0.8 * smoothstep(1.93, 1.95, far) * smoothstep(2.04, 2.02, far));
    }
    float face = max(0.0, dot(outward, us));
    vec3 colour = gas * light * (0.5 + 0.5 * pow(face, 0.45));
    colour += gas * vec3(0.3, 0.45, 0.8) * pow(1.0 - face, 3.0) * smoothstep(-0.2, 0.6, high) * 0.8 + gas * 0.006;
    gl_FragColor = vec4(colour, 1.0);
  }
`;

/**
 * The air around a planet. For every pixel, light is followed through the air: how much of it is
 * there, how much of the sun reaches it, and which colours were lost on the way.
 */
const airShader = /* glsl */ `
  uniform vec3 sun, scatter;
  uniform float strength, thick, top;
  uniform vec3 middle;
  uniform float size;
  varying vec3 spot;
  vec2 hit(vec3 from, vec3 to, float radius) {
    float b = dot(from, to), c = dot(from, from) - radius * radius, d = b * b - c;
    if (d < 0.0) return vec2(1.0, -1.0);
    d = sqrt(d);
    return vec2(-b - d, -b + d);
  }
  void main() {
    vec3 from = (cameraPosition - middle) / size, to = normalize(spot - cameraPosition);
    vec2 air = hit(from, to, top), ground = hit(from, to, 1.0);
    if (air.y < 0.0) discard;
    float start = max(0.0, air.x), end = ground.x > 0.0 && ground.y > ground.x ? min(air.y, ground.x) : air.y;
    float step_ = (end - start) / 12.0, passed = 0.0;
    vec3 sum = vec3(0.0);
    for (int i = 0; i < 12; i++) {
      vec3 at = from + to * (start + (float(i) + 0.5) * step_);
      float up = length(at) - 1.0, dense = exp(-max(0.0, up) / thick) * step_;
      passed += dense;
      float high = dot(normalize(at), sun);
      // The planet hides the sun behind the horizon, a little later for air that is high up.
      float lit = smoothstep(-0.16 - 1.4 * sqrt(max(0.0, up)) * 0.6, 0.06, high);
      float through = thick * exp(-max(0.0, up) / thick) / (max(0.0, high) + 0.13 * exp(-3.0 * abs(high)) + 0.02);
      sum += dense * lit * exp(-scatter * (passed + through));
    }
    float angle = dot(to, sun);
    float phase = 0.75 * (1.0 + angle * angle) + 1.1 * pow(max(0.0, angle), 12.0);
    vec3 light = sum * scatter * phase * strength;
    gl_FragColor = vec4(light, 1.0);
  }
`;

export type GlobeName = "earth" | "moon" | "mars" | "jupiter" | "saturn" | "neptune";

/** Radius of the ball is 1. The sun is a direction in the world, and all globes in one world can share it. */
export function createGlobe(name: GlobeName, sun: { value: Vector3 }, { isSmall, onReady, sides = 128 }: { isSmall?: boolean; onReady?: () => void; sides?: number } = {}) {
  const root = new Group();
  const time = { value: 0 };
  const isGas = name === "jupiter" || name === "saturn" || name === "neptune";
  const loaded = name === "earth" ? loadMaps(["earth", "earth-clouds", "earth-night", "earth-water"], onReady, isSmall) : loadMaps([name], onReady, isSmall);
  const maps = loaded.maps as Record<string, import("three").Texture>;
  const own = {
    earth: () => ({ fragmentShader: earthShader, uniforms: { map: { value: maps.earth }, clouds: { value: maps["earth-clouds"] }, night: { value: maps["earth-night"] }, water: { value: maps["earth-water"] } } }),
    moon: () => ({ fragmentShader: rockShader, uniforms: rock("#ffffff", 3.4, 1, 0.012) }),
    mars: () => ({
      fragmentShader: rockShader.replace("gl_FragColor = vec4(colour", `${marsAir}\n    gl_FragColor = vec4(colour`),
      uniforms: rock("#c9a590", 1.7, 0.25, 0.002),
    }),
    jupiter: () => ({ fragmentShader: gasShader, uniforms: gas("#fff4e6", 1) }),
    saturn: () => ({ fragmentShader: gasShader, uniforms: gas("#ffe9c6", 0.5) }),
    neptune: () => ({ fragmentShader: gasShader, uniforms: gas("#ffffff", 1, 0.55) }),
  };
  function rock(tint: string, relief: number, dusty: number, earthshine: number) {
    return { map: { value: maps[name] }, tint: { value: new Color(tint) }, relief: { value: relief }, dusty: { value: dusty }, earthshine: { value: earthshine }, width: { value: isSmall ? 1024 : 2048 } };
  }
  const ringWay = { value: new Vector3(0, 1, 0) };
  function gas(tint: string, flow: number, pale = 0) {
    return { pale: { value: pale }, map: { value: maps[name] }, tint: { value: new Color(tint) }, flow: { value: flow }, hasRings: { value: name === "saturn" ? 1 : 0 }, ringWay };
  }
  const { fragmentShader, uniforms } = own[name]();
  const ball = new Mesh(new SphereGeometry(1, sides, sides / 2), new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...uniforms, sun, time } }));
  if (isGas) ball.scale.y = name === "neptune" ? 0.983 : name === "jupiter" ? 0.935 : 0.902;
  root.add(ball);

  const middle = { value: new Vector3() };
  const size = { value: 1 };
  const airLook = { earth: [0.016, 1.07, 3.4], mars: [0.01, 1.04, 0.9], neptune: [0.012, 1.05, 1.5] }[name as "earth"] as [number, number, number] | undefined;
  if (airLook) {
    const [thick, top, strength] = airLook;
    const scatter = name === "earth" ? new Vector3(3.2, 7.6, 18.5) : name === "mars" ? new Vector3(9, 6, 4.4) : new Vector3(2, 6, 15);
    const air = new Mesh(
      new SphereGeometry(top, 96, 64),
      new ShaderMaterial({
        vertexShader,
        fragmentShader: airShader,
        uniforms: { sun, middle, size, scatter: { value: scatter }, thick: { value: thick }, top: { value: top }, strength: { value: strength } },
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    air.renderOrder = 1;
    root.add(air);
  }
  if (name === "saturn") root.add(createRings(sun, middle, size));

  return {
    root,
    ball,
    isReady: loaded.isReady,
    /** Call it after the globe has moved. "turned" is how far it has turned around its axis, as an angle. */
    update(now: number, turned: number) {
      time.value = now;
      ball.rotation.y = turned;
      root.updateWorldMatrix(true, false);
      middle.value.setFromMatrixPosition(root.matrixWorld);
      size.value = root.getWorldScale(new Vector3()).x;
      ringWay.value.set(0, 1, 0).transformDirection(root.matrixWorld);
    },
    dispose: loaded.dispose,
  };
}
export type Globe = ReturnType<typeof createGlobe>;

/** The rings of Saturn: ice, in thousands of thin circles. They have the real gaps, and the planet throws its shadow on them. */
function createRings(sun: { value: Vector3 }, middle: { value: Vector3 }, size: { value: number }) {
  const shape = new RingGeometry(1.24, 2.29, 180, 1);
  shape.rotateX(-Math.PI / 2);
  const rings = new Mesh(
    shape,
    new ShaderMaterial({
      vertexShader,
      fragmentShader: /* glsl */ `
        uniform vec3 sun, middle;
        uniform float size;
        varying vec3 way, spot;
        float line(float x) { return fract(sin(floor(x) * 78.233) * 43758.5453); }
        float grooves(float x) { float f = fract(x); return mix(line(x), line(x + 1.0), f * f * (3.0 - 2.0 * f)); }
        void main() {
          float far = length(way);
          float ice = 0.5 * grooves(far * 46.0) + 0.3 * grooves(far * 150.0) + 0.2 * grooves(far * 420.0);
          // The C ring is thin, the B ring is thick, then comes the gap of Cassini, and the A ring with the small gap of Encke.
          float thick = mix(0.12, 0.92, smoothstep(1.5, 1.54, far)) * mix(1.0, 0.02, smoothstep(1.945, 1.955, far) * smoothstep(2.03, 2.02, far));
          thick *= mix(1.0, 0.68, smoothstep(2.02, 2.03, far)) * (1.0 - 0.95 * smoothstep(2.208, 2.21, far) * smoothstep(2.218, 2.216, far));
          thick *= smoothstep(1.24, 1.27, far) * smoothstep(2.28, 2.27, far) * (0.5 + 0.75 * ice);
          vec3 at = (spot - middle) / size, us = normalize(cameraPosition - spot);
          float along = dot(at, sun);
          float shade = along < 0.0 ? smoothstep(0.93, 1.0, length(at - sun * along)) : 1.0;
          float glow = 0.55 + 0.45 * max(0.0, dot(us, sun)) + 0.8 * pow(max(0.0, -dot(us, sun)), 6.0);
          vec3 tint = mix(vec3(0.62, 0.5, 0.38), vec3(0.96, 0.86, 0.72), ice);
          gl_FragColor = vec4(tint * (2.1 * shade * glow + 0.01), clamp(thick, 0.0, 1.0));
        }
      `,
      uniforms: { sun, middle, size },
      side: 2,
      transparent: true,
      depthWrite: false,
      blending: NormalBlending,
    }),
  );
  rings.renderOrder = 2;
  return rings;
}
