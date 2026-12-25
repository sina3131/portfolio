import { AdditiveBlending, BufferAttribute, BufferGeometry, Group, Points, ShaderMaterial } from "three";
import { NOISE } from "@/space/paint";
import { createSheet } from "@/space/sheet";

/** Where the two stars stand on the sheet. */
const GIANT = { x: -0.36, y: 0.1, size: 0.3 };
const SMALL = { x: 0.52, y: -0.14 };

const starShader = /* glsl */ `
  uniform float time;
  ${NOISE}

  void main() {
    vec2 at = (spot - vec2(${GIANT.x}, ${GIANT.y})) / ${GIANT.size};
    // The small star pulls the giant into the shape of a drop.
    at.x -= 0.16 * smoothstep(0.2, 1.3, at.x) * at.x;
    float far = length(at);
    vec3 light = vec3(0.0);
    float cover = 0.0;
    if (far < 1.0) {
      float up = sqrt(1.0 - far * far);
      vec3 ball = vec3(at.x * cos(time * 0.06) + up * sin(time * 0.06), at.y, up * cos(time * 0.06) - at.x * sin(time * 0.06));
      float boiling = 0.55 * cloud(ball * 4.0 + cloud(ball * 3.0 + time * 0.05)) + 0.45 * cloud(ball * 17.0);
      float spots = smoothstep(0.24, 0.38, cloud(ball * 2.3 + 7.0));
      vec3 hot = mix(vec3(0.78, 0.17, 0.02), vec3(1.0, 0.62, 0.22), smoothstep(0.3, 0.66, boiling));
      light = hot * (0.12 + 1.15 * up) * (0.55 + 0.45 * spots);
      cover = smoothstep(1.0, 0.97, far);
      light *= cover;
    }
    float flames = cloud(vec3(at / max(far, 0.01) * 3.0, far * 1.5 - time * 0.12));
    light += (1.0 - cover) * vec3(1.0, 0.5, 0.18) * (0.75 * exp(-(far - 1.0) * (7.0 - 5.0 * flames)) + 0.2 * exp(-(far - 1.0) * 1.7)) * step(0.97, far);

    float near = length(spot - vec2(${SMALL.x}, ${SMALL.y}));
    light += vec3(0.62, 0.84, 1.0) * (0.8 * exp(-near * 24.0) + 0.2 * exp(-near * 7.0)) + 1.6 * exp(-near * near * 2600.0);
    gl_FragColor = vec4((1.0 - exp(-light * 1.5)) * (1.0 - smoothstep(0.8, 1.0, length(spot))), cover);
  }
`;

const COUNT = 2600;

/** The gas flows from the giant to the small star, and goes around it before it falls in. */
const gasShader = {
  vertexShader: /* glsl */ `
    attribute vec3 seed;
    uniform float time, ratio;
    varying vec3 tint;
    varying float light;
    void main() {
      float way = fract(seed.x + time * 0.035);
      vec2 from = vec2(${GIANT.x + GIANT.size * 1.02}, ${GIANT.y}), to = vec2(${SMALL.x}, ${SMALL.y});
      vec2 at;
      if (way < 0.4) {
        // The bridge. It joins the ring from above.
        float s = way / 0.4;
        vec2 bend = vec2(0.22, 0.13), end = to + vec2(-0.05, 0.095);
        at = mix(mix(from, bend, s), mix(bend, end, s), s) + (seed.yz - 0.5) * mix(0.1, 0.035, s);
        light = 0.55 * smoothstep(0.0, 0.1, s);
      } else {
        float s = (way - 0.4) / 0.6;
        float far = mix(0.27, 0.02, pow(s, 0.75)) * (0.86 + 0.28 * seed.y);
        float angle = 1.9 - 3.2 * s / (0.12 + far * 1.6) - seed.z * 0.5 * s;
        at = to + vec2(cos(angle), sin(angle) * 0.38) * far;
        light = 0.35 + 0.65 * s;
      }
      tint = mix(vec3(1.0, 0.55, 0.25), vec3(0.72, 0.88, 1.0), smoothstep(0.3, 0.85, way));
      gl_Position = projectionMatrix * modelViewMatrix * vec4(at, 0.0, 1.0);
      gl_PointSize = (1.5 + 1.6 * seed.y) * ratio;
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 tint;
    varying float light;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      gl_FragColor = vec4(tint, light * exp(-dot(at, at) * 2.5) * 0.8);
    }
  `,
};

/** Two stars that go around each other. The small one steals gas from the giant. */
export function createDoubleStar() {
  const uniforms = { time: { value: 0 }, ratio: { value: 1 } };
  const group = new Group();
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(COUNT * 3), 3));
  geometry.setAttribute("seed", new BufferAttribute(Float32Array.from({ length: COUNT * 3 }, Math.random), 3));
  const gas = new Points(geometry, new ShaderMaterial({ ...gasShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
  gas.frustumCulled = false;
  gas.renderOrder = -5;
  group.add(createSheet(starShader, uniforms, -6), gas);
  return {
    group,
    update(time: number, ratio: number) {
      uniforms.time.value = time;
      uniforms.ratio.value = ratio;
    },
  };
}
