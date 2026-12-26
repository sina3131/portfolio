import { type IUniform, Matrix3, Vector3, type WebGLRenderer } from "three";
import { setSpin } from "./moon";
import { NOISE, paintInParts } from "./paint";
import { BALL, createSheet } from "./sheet";

/** The sheet reaches this many Jupiters from the middle, so that there is room for the moons. */
export const JUPITER_REACH = 4;
const VIEW = 0.16;

/** The belts and zones, the storms between them, and the Great Red Spot at 22 degrees south. */
const mapPainter = /* glsl */ `
  ${NOISE}
  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    // The spot is an oval, and the wind goes around it.
    vec2 at = vec2(around - 0.5, up + 0.384) / vec2(0.27, 0.14);
    float far = length(at);
    float inside = exp(-far * far * 0.9);
    float swirl = cloud(way * vec3(6.0, 15.0, 6.0) + 1.6 * cloud(way * 7.0) + inside * 2.0);
    float fine = cloud(way * vec3(11.0, 60.0, 11.0) + 3.0 * swirl);
    float bent = up + 0.05 * (swirl - 0.5) + 0.05 * inside * sign(at.y);
    float belts = 0.5 + 0.5 * sin(bent * 15.0 + 0.7) * cos(bent * 5.0);
    vec3 zone = vec3(0.95, 0.89, 0.78), belt = vec3(0.66, 0.42, 0.27), pole = vec3(0.55, 0.52, 0.5);
    vec3 colour = mix(belt, zone, smoothstep(0.25, 0.72, belts + 0.5 * (swirl - 0.5)));
    colour = mix(colour, pole, smoothstep(0.75, 1.25, abs(up)));
    colour *= 0.78 + 0.45 * fine;
    float rings = 0.5 + 0.5 * sin(far * 13.0 + 5.0 * swirl);
    colour = mix(colour, vec3(0.97, 0.9, 0.8), smoothstep(1.5, 1.05, far) * 0.75);
    colour = mix(colour, mix(vec3(0.72, 0.25, 0.13), vec3(0.86, 0.42, 0.24), rings), smoothstep(1.05, 0.86, far));
    gl_FragColor = vec4(colour, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  ${BALL}
  uniform sampler2D map;
  /** Where the four moons are, in Jupiters. z is towards us. */
  uniform vec3 moons[4];

  void main() {
    vec2 at = spot * ${JUPITER_REACH.toFixed(1)};
    vec4 sum = vec4(0.0);
    // Jupiter turns so fast that it is 6 percent wider than it is tall.
    vec2 ball = at * vec2(1.0, 1.069);
    float far = length(ball);
    if (far < 1.0) {
      vec3 seen = bulge(ball);
      float day = smoothstep(-0.08, 0.8, dot(seen, sun));
      // A moon between the sun and Jupiter throws a round shadow on the clouds.
      for (int i = 0; i < 4; i++) {
        vec3 gap = moons[i] - seen;
        float along = dot(gap, sun);
        if (along > 0.0) day *= 1.0 - 0.9 * smoothstep(0.075, 0.05, length(gap - sun * along));
      }
      vec3 colour = texture2D(map, onMap(spin * seen)).rgb * (0.03 + 1.12 * day);
      colour *= 0.55 + 0.45 * pow(seen.z, 0.5);
      sum = vec4(colour, 1.0) * edgeOf(far);
    }
    for (int i = 0; i < 4; i++) {
      // Io is yellow from sulphur, Europa is white ice, Ganymede and Callisto are grey and brown.
      vec3 tint = i == 0 ? vec3(1.0, 0.85, 0.42) : i == 1 ? vec3(0.95, 0.94, 0.9) : i == 2 ? vec3(0.74, 0.69, 0.62) : vec3(0.52, 0.46, 0.4);
      float size = i == 0 ? 0.07 : i == 1 ? 0.062 : i == 2 ? 0.094 : 0.088;
      vec2 near = (at - moons[i].xy) / size;
      float gap = length(near);
      if (gap > 1.0 || (moons[i].z < 0.0 && far < 1.0)) continue;
      float day = smoothstep(-0.1, 0.8, dot(bulge(near), sun));
      sum = mix(sum, vec4(tint * (0.05 + 1.1 * day), 1.0), edgeOf(gap));
    }
    gl_FragColor = sum;
  }
`;

/**
 * The real rhythm: when Ganymede has gone around once, Europa has gone around twice, and Io four times.
 * Callisto does not take part. "far" is from the middle of Jupiter. In reality they are much further out.
 */
const MOONS = [
  { far: 1.5, time: 11 },
  { far: 2, time: 22 },
  { far: 2.7, time: 44 },
  { far: 3.6, time: 44 * (16.689 / 7.155) },
];

/** Where a moon is, in Jupiters. We look at the orbits from a little above. */
export function placeMoon(number: number, time: number, to = new Vector3()) {
  const { far, time: round } = MOONS[number];
  // They never stand in one line all three, and that keeps the orbits stable.
  const angle = (time / round) * Math.PI * 2 + [Math.PI, 0, 0, 2][number];
  const depth = Math.sin(angle) * far;
  return to.set(Math.cos(angle) * far, -depth * Math.sin(VIEW), depth * Math.cos(VIEW));
}

export function createJupiter(renderer: WebGLRenderer, order: number) {
  const { target: map, paintPart } = paintInParts(renderer, { width: 768, height: 384, fragmentShader: mapPainter }, 8);
  let isPainted = false;
  const uniforms = {
    map: { value: map.texture },
    spin: { value: new Matrix3() },
    sun: { value: new Vector3(-0.62, 0.3, 0.72).normalize() },
    moons: { value: MOONS.map((_, i) => placeMoon(i, 0)) },
  } satisfies Record<string, IUniform>;
  const sheet = createSheet(fragmentShader, uniforms, order);
  return {
    sheet,
    isReady: () => isPainted,
    update(time: number) {
      if (!isPainted) isPainted = paintPart();
      // Its day has only ten hours, so it turns the fastest of all planets.
      setSpin(uniforms.spin.value, 0.054, -0.5 + time * 0.16);
      uniforms.moons.value.forEach((place, i) => placeMoon(i, time, place));
    },
    dispose: () => map.dispose(),
  };
}
