import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, type IUniform, Matrix3, Points, RepeatWrapping, ShaderMaterial, type Texture, type Vector2, Vector3, type WebGLRenderer } from "three";
import { findDetail, MOON, setSpin } from "@/space/moon";
import { NOISE, paintOnce } from "@/space/paint";
import { BALL, createScreenSheet } from "@/space/sheet";

/** Rough outlines of the land, as longitude and latitude. The Earth is small here, so this is enough to recognise it. */
const LAND = [
  // North America, Greenland, South America
  [-168, 66, -156, 71, -128, 70, -110, 68, -95, 72, -82, 68, -80, 62, -94, 59, -82, 52, -79, 55, -78, 62, -65, 59, -56, 52, -66, 45, -70, 42, -76, 35, -81, 31, -80, 25, -84, 30, -97, 28, -97, 20, -88, 21, -84, 11, -78, 8, -84, 9, -95, 16, -105, 20, -113, 30, -120, 34, -124, 41, -124, 48, -135, 58, -150, 60, -165, 55],
  [-55, 60, -44, 60, -22, 70, -20, 81, -40, 83, -60, 82, -70, 77, -54, 70],
  [-78, 8, -72, 12, -61, 10, -50, 1, -35, -6, -39, -17, -48, -27, -57, -36, -65, -42, -68, -54, -75, -50, -71, -30, -71, -18, -81, -5],
  // Africa and Madagascar
  [-17, 15, -16, 24, -9, 32, -5, 36, 10, 37, 20, 31, 32, 31, 37, 21, 43, 12, 51, 12, 41, -2, 40, -15, 33, -27, 27, -34, 18, -34, 12, -17, 9, 1, 8, 5, -8, 5],
  [44, -25, 50, -15, 49, -12, 43, -18],
  // Europe and Asia
  [-9, 37, -9, 43, -2, 44, -4, 48, 4, 52, 9, 57, 6, 62, 15, 69, 28, 71, 42, 67, 60, 69, 70, 73, 100, 77, 115, 74, 140, 73, 170, 70, 180, 67, 178, 63, 163, 58, 157, 51, 155, 60, 136, 54, 140, 48, 128, 40, 126, 35, 121, 39, 122, 30, 115, 22, 108, 21, 109, 12, 105, 9, 100, 13, 104, 1, 98, 9, 94, 17, 87, 21, 80, 14, 77, 8, 72, 20, 60, 25, 56, 26, 59, 22, 52, 16, 43, 13, 35, 28, 36, 36, 27, 37, 24, 38, 19, 41, 13, 45, 18, 40, 12, 41, 4, 43, 0, 39],
  [-5, 50, 1, 51, -2, 57, -6, 58], [130, 31, 141, 36, 142, 43, 137, 37],
  // Indonesia, Australia, New Zealand
  [95, 5, 105, -6, 115, -9, 104, -3], [109, 1, 117, 6, 118, -3, 110, -3], [131, -1, 141, -3, 150, -10, 138, -8],
  [114, -22, 122, -18, 130, -12, 137, -12, 141, -17, 142, -11, 153, -26, 150, -37, 140, -38, 131, -32, 115, -34], [167, -46, 173, -35, 178, -38, 171, -44],
  // Antarctica
  [-180, -78, -150, -76, -100, -73, -60, -65, -50, -78, -10, -71, 50, -67, 110, -66, 150, -69, 180, -78, 180, -90, -180, -90],
];

function drawLand() {
  const [width, height] = [512, 256];
  const sheet = document.createElement("canvas");
  sheet.width = width;
  sheet.height = height;
  const brush = sheet.getContext("2d")!;
  brush.fillRect(0, 0, width, height);
  brush.filter = "blur(1.2px)";
  brush.fillStyle = "#fff";
  for (const outline of LAND) {
    brush.beginPath();
    for (let i = 0; i < outline.length; i += 2) brush.lineTo(((outline[i] + 180) / 360) * width, ((90 - outline[i + 1]) / 180) * height);
    brush.fill();
  }
  return new CanvasTexture(sheet);
}

/** Red is land, green is clouds, blue is how dry the land is, and alpha has the lights of the cities. */
const mapPainter = /* glsl */ `
  ${NOISE}
  uniform sampler2D land;
  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    vec2 rough = 0.012 * (vec2(cloud(way * 12.0), cloud(way * 12.0 + 5.0)) - 0.5);
    float ground = smoothstep(0.35, 0.6, texture2D(land, spot + rough).r);
    float latitude = abs(up);
    // Clouds follow the winds, so they are long from west to east.
    vec3 wind = vec3(way.x * 3.0, way.y * 7.0, way.z * 3.0);
    float clouds = smoothstep(0.5, 0.74, cloud(wind + 1.8 * cloud(way * 4.0)) + 0.1 * sin(latitude * 8.0 + 1.6));
    float dry = smoothstep(0.24, 0.14, abs(latitude - 0.4)) * smoothstep(0.35, 0.55, cloud(way * 3.0 + 2.0) + 0.1);
    float cities = ground * smoothstep(0.62, 0.8, noise(way * 95.0)) * smoothstep(0.42, 0.6, cloud(way * 6.0 + 20.0)) * step(latitude, 1.1);
    gl_FragColor = vec4(ground, clouds, dry, cities);
  }
`;

const earthShader = /* glsl */ `
  ${BALL}
  uniform sampler2D map;
  uniform float drift, strength;
  void main() {
    vec2 at = spot * 1.35;
    float far = length(at);
    vec3 air = vec3(0.3, 0.6, 1.0);
    vec4 earth = vec4(0.0);
    if (far < 1.0) {
      vec3 seen = bulge(at), way = spin * seen;
      vec2 uv = onMap(way);
      vec4 here = texture2D(map, uv);
      float clouds = texture2D(map, uv + vec2(drift, 0.0)).g;
      float fall = dot(seen, sun), day = smoothstep(-0.12, 0.35, fall) * (0.35 + 0.65 * max(0.0, fall));
      vec3 green = mix(vec3(0.1, 0.3, 0.1), vec3(0.62, 0.48, 0.28), here.b);
      vec3 ground = mix(vec3(0.02, 0.13, 0.36), green, here.r);
      ground = mix(ground, vec3(0.92, 0.96, 1.0), smoothstep(0.9, 0.96, abs(way.y) + 0.04 * here.g));
      // The sea is a mirror, so it shows the sun as a bright spot.
      float mirror = pow(max(0.0, dot(normalize(sun + vec3(0.0, 0.0, 1.0)), seen)), 60.0) * (1.0 - here.r) * (1.0 - clouds);
      vec3 colour = mix(ground, vec3(1.0), clouds * 0.85) * day * 1.5 + vec3(1.0, 0.9, 0.7) * mirror * day;
      // Moonlight, so that the night side is never completely black.
      colour += mix(ground, vec3(0.8), clouds * 0.6) * vec3(0.16, 0.2, 0.28);
      colour += vec3(1.0, 0.72, 0.36) * here.a * (1.0 - clouds) * smoothstep(0.05, -0.15, fall) * 1.3;
      colour += air * pow(1.0 - seen.z, 2.6) * (0.08 + 1.1 * smoothstep(-0.3, 0.5, fall));
      float cover = edgeOf(far);
      earth = vec4(colour * cover, cover);
    }
    // The air shines outside the ball too. When the sun is behind it, all of it lights up as a ring.
    float side = smoothstep(-0.5, 0.8, dot(at / max(0.001, far), sun.xy)) + max(0.0, -sun.z);
    vec3 ring = air * exp(-max(0.0, far - 1.0) * 17.0) * side * 0.75 * (1.0 - smoothstep(1.2, 1.35, far));
    gl_FragColor = vec4(earth.rgb + ring * (1.0 - earth.a), earth.a) * strength;
  }
`;

const moonShader = /* glsl */ `
  ${MOON}
  uniform float strength;
  void main() { gl_FragColor = paintMoon(spot * 1.1, 0.3) * strength; }
`;

/** Sizes in sun radii. In reality the Earth is 109 times smaller than the sun, and 215 radii away. Nobody would see it. */
const EARTH = { size: 0.2, orbit: 1.95, time: 46 };
/** The real moon has 27 percent of the Earth's size, and so does this one. */
const MOON_SIZE = EARTH.size * 0.273;
const MOON_ORBIT = 0.4;
const MOON_TIME = 9.5;
/** We look at the orbit from a little above. */
const VIEW = 0.27;
const PATH = 260;

const pathShader = {
  vertexShader: /* glsl */ `
    attribute float along;
    uniform vec3 sunPlace;
    uniform vec2 screen;
    uniform float ratio, strength, now;
    varying float light;
    void main() {
      vec2 at = position.xy;
      // The sun hides the part behind it.
      float isHidden = step(position.z, 0.0) * step(length(at), 1.0);
      // The path is brightest where the Earth has just been.
      light = strength * (1.0 - isHidden) * (0.13 + 0.6 * pow(1.0 - fract(now - along), 5.0));
      vec2 spot = (sunPlace.xy + at * vec2(1.0, -1.0) * sunPlace.z) / screen;
      gl_Position = vec4(spot.x * 2.0 - 1.0, 1.0 - spot.y * 2.0, 0.0, 1.0);
      gl_PointSize = 2.0 * ratio;
    }
  `,
  fragmentShader: /* glsl */ `
    varying float light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      gl_FragColor = vec4(0.65, 0.88, 1.0, light * exp(-dot(at, at) * 2.0));
    }
  `,
};

/** A place on an orbit that leans a little. x is right, y is up, and z is towards us. */
export function placeOnOrbit(share: number, radius: number, lean: number, view = VIEW) {
  const angle = share * Math.PI * 2;
  const [x, z] = [Math.cos(angle) * radius, Math.sin(angle) * radius];
  return new Vector3(x, -z * Math.sin(view) + x * Math.sin(lean), z * Math.cos(view));
}

/** The Earth goes around the sun, and the moon goes around the Earth. The sun lights them from where it really is. */
export function createEarth(renderer: WebGLRenderer, screen: IUniform<Vector2>, moonMap: Texture) {
  const land = drawLand();
  land.wrapS = RepeatWrapping;
  const map = paintOnce(renderer, { width: 512, height: 256, fragmentShader: mapPainter, uniforms: { land: { value: land } } });
  land.dispose();
  const strength = { value: 1 };
  const [earthSun, moonSun] = [new Vector3(), new Vector3()];
  const earthUniforms = { map: { value: map.texture }, spin: { value: new Matrix3() }, sun: { value: earthSun }, drift: { value: 0 }, strength };
  const moonUniforms = { map: { value: moonMap }, spin: { value: new Matrix3() }, sun: { value: moonSun }, detail: { value: 0 }, strength };
  const earth = createScreenSheet(earthShader, earthUniforms, screen, 5);
  const moon = createScreenSheet(moonShader, moonUniforms, screen, 6);

  const pathUniforms = { sunPlace: { value: new Vector3() }, screen, ratio: { value: 1 }, strength, now: { value: 0 } };
  const geometry = new BufferGeometry();
  const places = Array.from({ length: PATH }, (_, i) => placeOnOrbit(i / PATH, EARTH.orbit, 0.12));
  geometry.setAttribute("position", new BufferAttribute(Float32Array.from(places.flatMap((place) => place.toArray())), 3));
  geometry.setAttribute("along", new BufferAttribute(Float32Array.from(places, (_, i) => i / PATH), 1));
  const path = new Points(geometry, new ShaderMaterial({ ...pathShader, uniforms: pathUniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  path.frustumCulled = false;
  path.renderOrder = 2;

  return {
    things: [path, earth.sheet, moon.sheet],
    update(time: number, ratio: number, sun: Vector3, visible: number) {
      strength.value = visible;
      const share = 0.4 + time / EARTH.time;
      const place = placeOnOrbit(share, EARTH.orbit, 0.12);
      // The orbit of the moon leans 5 degrees.
      const around = placeOnOrbit(time / MOON_TIME, MOON_ORBIT, 0.12 + 0.09, 0.42);
      const moonPlace = place.clone().add(around);
      const put = (at: Vector3, sheet: typeof earth, size: number) => sheet.place.set(sun.x + at.x * sun.z, sun.y - at.y * sun.z, size * sun.z);
      put(place, earth, EARTH.size * 1.35);
      put(moonPlace, moon, MOON_SIZE * 1.1);
      earthSun.copy(place).negate().normalize();
      moonSun.copy(moonPlace).negate().normalize();
      // Who is in front of whom?
      earth.sheet.renderOrder = place.z > 0 ? 6 : 1.4;
      moon.sheet.renderOrder = earth.sheet.renderOrder + (around.z > 0 ? 0.1 : -0.1);
      // The axis of the Earth leans 23.4 degrees. The moon always shows the Earth the same side.
      setSpin(earthUniforms.spin.value, -0.41, time * 0.42);
      setSpin(moonUniforms.spin.value, 0, Math.atan2(-around.x, -around.z));
      earthUniforms.drift.value = time * 0.004;
      moonUniforms.detail.value = findDetail(MOON_SIZE * sun.z * ratio);
      pathUniforms.sunPlace.value.copy(sun);
      pathUniforms.ratio.value = ratio;
      pathUniforms.now.value = share % 1;
    },
    dispose: () => map.dispose(),
  };
}
