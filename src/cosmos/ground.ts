import { AdditiveBlending, BufferAttribute, BufferGeometry, Color, type IUniform, Points, ShaderMaterial, Vector3 } from "three";
import { groundAt, type Point } from "@/playground/landscape";
import { STAGE } from "@/playground/stage";

const EDGE = 1.5;
/** The net has this many threads in each direction, and a light for every step on a thread. */
const THREADS = 43;
const STEPS = 250;
const DUST = 5200;

const shader = {
  vertexShader: /* glsl */ `
    ${STAGE}
    attribute float shade, lit, seed;
    uniform float time, ratio, shine, strength;
    uniform vec2 lowest;
    uniform vec3 waves;
    uniform vec3 low, high, hot;
    varying vec3 tint;
    varying float light;

    void main() {
      vec3 place = position;
      float far = distance(place.xy, lowest);
      // When a dot arrives, a wave runs through the net, like a wave of gravity through space.
      float wave = 0.0;
      for (int i = 0; i < 3; i++) {
        float share = waves[i];
        if (share < 0.0) continue;
        float front = 1.9 * (1.0 - (1.0 - share) * (1.0 - share));
        wave += exp(-pow((far - front) * 9.0, 2.0)) * (1.0 - share);
      }
      place.z += 0.085 * wave;
      float zoom;
      gl_Position = onStage(place, zoom);

      float edge = 1.0 - smoothstep(${(EDGE - 0.55).toFixed(2)}, ${EDGE.toFixed(2)}, length(place.xy));
      float red = clamp(lit * (0.25 + 1.15 * shine) + 0.55 * wave, 0.0, 1.0);
      // Deep places are blue, high places are green.
      tint = mix(mix(low, high, smoothstep(-0.55, 0.42, position.z)), hot, red);
      float twinkle = 0.82 + 0.18 * sin(time * (0.8 + 2.0 * fract(seed * 13.7)) + seed * 90.0);
      light = strength * edge * twinkle * (0.42 + 0.75 * shade + 0.8 * red) * (0.65 + 0.35 * seed);
      gl_PointSize = ratio * clamp(zoom * 0.0088 * (0.75 + 0.5 * shade + 0.5 * red + 1.2 * pow(seed, 14.0)), 1.9, 8.0);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 tint;
    varying float light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      float far = dot(at, at);
      gl_FragColor = vec4(mix(tint, vec3(1.0), 0.3 * exp(-far * 9.0)), light * exp(-far * 2.6));
    }
  `,
};

function placeLights(): Point[] {
  const lights: Point[] = [];
  const spread = (i: number, count: number) => ((i / (count - 1)) * 2 - 1) * EDGE;
  for (let thread = 0; thread < THREADS; thread++) {
    for (let step = 0; step < STEPS; step++) {
      const [across, along] = [spread(thread, THREADS), spread(step, STEPS)];
      lights.push({ x: across, y: along }, { x: along, y: across });
    }
  }
  for (let i = 0; i < DUST; i++) lights.push({ x: (Math.random() * 2 - 1) * EDGE, y: (Math.random() * 2 - 1) * EDGE });
  return lights.filter(({ x, y }) => Math.hypot(x, y) < EDGE);
}

/** The landscape as a net of small lights, like the pictures of how heavy things bend space. */
export function createGround(stage: Record<"box" | "screen" | "turn", IUniform>, hot: string) {
  const lights = placeLights();
  const uniforms = {
    ...stage,
    time: { value: 0 },
    ratio: { value: 1 },
    shine: { value: 0.5 },
    strength: { value: 1 },
    lowest: { value: { x: 0, y: 0 } },
    waves: { value: new Vector3(-1, -1, -1) },
    low: { value: new Color("#3f7dff").convertLinearToSRGB() },
    high: { value: new Color("#8fe8b4").convertLinearToSRGB() },
    hot: { value: new Color(hot).convertLinearToSRGB() },
  };
  const geometry = new BufferGeometry();
  const place = new BufferAttribute(new Float32Array(lights.length * 3), 3);
  const shade = new BufferAttribute(new Float32Array(lights.length), 1);
  const lit = new BufferAttribute(new Float32Array(lights.length), 1);
  geometry.setAttribute("position", place);
  geometry.setAttribute("shade", shade);
  geometry.setAttribute("lit", lit);
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from(lights, Math.random), 1));
  const points = new Points(geometry, new ShaderMaterial({ ...shader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  points.frustumCulled = false;

  return {
    points,
    uniforms,
    shape(hills: number, lowest: Point) {
      lights.forEach(({ x, y }, i) => {
        const here = groundAt(x, y, hills, lowest);
        place.setXYZ(i, x, y, here.height);
        shade.setX(i, here.shade);
        lit.setX(i, here.lit);
      });
      place.needsUpdate = shade.needsUpdate = lit.needsUpdate = true;
      uniforms.lowest.value = lowest;
    },
  };
}
