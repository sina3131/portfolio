import type { WebGLRenderer } from "three";
import { NOISE, paintOnce } from "@/space/paint";
import { createSheet } from "@/space/sheet";

/** What is left of a star: shells of gas that fly away from a small white core. */
const gasPainter = /* glsl */ `
  ${NOISE}
  void main() {
    vec2 at = spot * 2.0 - 1.0;
    float far = length(at);
    vec2 way = at / max(far, 0.001);
    float rough = cloud(vec3(at * 2.6, 3.0)), fine = cloud(vec3(at * 7.0 + rough * 2.0, 8.0));
    // Threads that point away from the middle.
    float rays = cloud(vec3(way * 7.0, far * 1.1)) * 0.6 + cloud(vec3(way * 19.0, far * 2.0)) * 0.4;
    float edge = far + 0.2 * (rough - 0.5) + 0.09 * (rays - 0.5);
    float inner = exp(-pow((edge - 0.34) * 11.0, 2.0)), shell = exp(-pow((edge - 0.55) * 9.5, 2.0));
    float veil = smoothstep(0.98, 0.55, edge) * smoothstep(0.42, 0.62, edge) * smoothstep(0.36, 0.7, rays);
    float thread = pow(1.0 - abs(2.0 * fine - 1.0), 7.0);

    vec3 light = vec3(0.1, 0.62, 0.72) * inner * (0.35 + 1.1 * fine);
    light += mix(vec3(0.95, 0.66, 0.3), vec3(0.85, 0.3, 0.62), smoothstep(0.46, 0.68, edge)) * shell * (0.16 + 0.75 * fine + 0.9 * thread);
    light += vec3(0.56, 0.26, 0.8) * veil * (0.18 + 0.7 * thread);
    light += vec3(0.08, 0.36, 0.42) * smoothstep(0.42, 0.0, edge) * (0.25 + 0.5 * rough);
    gl_FragColor = vec4(light * (1.0 - smoothstep(0.86, 1.0, far)), 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D gas;
  uniform float time;

  vec3 layer(float turn, float size) {
    vec2 at = mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * spot / size;
    return texture2D(gas, clamp(at, -1.0, 1.0) * 0.5 + 0.5).rgb;
  }

  void main() {
    float far = length(spot);
    // Two copies that move apart very slowly give it depth.
    vec3 light = layer(time * 0.012, 0.97) * 0.75 + layer(2.2 - time * 0.008, 0.88 + 0.03 * sin(time * 0.3)) * 0.4;
    light += vec3(0.7, 0.95, 1.0) * (0.35 * exp(-far * 16.0) + 1.5 * exp(-far * far * 2600.0));
    gl_FragColor = vec4(1.0 - exp(-light), 0.0);
  }
`;

export function createExplodedStar(renderer: WebGLRenderer) {
  const picture = paintOnce(renderer, { width: 640, height: 640, fragmentShader: gasPainter });
  const uniforms = { time: { value: 0 }, gas: { value: picture.texture } };
  const sheet = createSheet(fragmentShader, uniforms, -7);
  return { sheet, update: (time: number) => void (uniforms.time.value = time), dispose: () => picture.dispose() };
}
