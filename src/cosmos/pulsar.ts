import { createSheet } from "@/space/sheet";

/** A small star that turns fast. Its light leaves in two beams, like from a lighthouse. */
const fragmentShader = /* glsl */ `
  uniform float time;

  float beam(vec2 at, vec3 way) {
    float tall = length(way.xy);
    vec2 ahead = way.xy / max(tall, 0.001);
    float along = dot(at, ahead), beside = dot(at, vec2(-ahead.y, ahead.x));
    float reach = max(0.12, tall);
    float wide = 0.008 + 0.085 * max(along, 0.0) * (1.4 - 0.4 * reach);
    float light = exp(-pow(beside / wide, 2.0)) * smoothstep(0.0, 0.03, along) * exp(-along * 3.1 / reach);
    // A beam that points at us is brighter.
    return light * (0.55 + 0.45 * way.z);
  }

  void main() {
    float far = length(spot);
    // It turns around an axis that leans, and the beams lean once more.
    vec3 axis = normalize(vec3(0.42, 0.86, 0.3)), side = normalize(cross(axis, vec3(0.0, 0.0, 1.0))), ahead = cross(side, axis);
    float angle = time * 1.5;
    vec3 way = normalize(axis * 0.62 + (side * cos(angle) + ahead * sin(angle)) * 0.78);

    // The lines of its magnetic field, as thin loops.
    vec2 up = normalize(axis.xy);
    float high = dot(spot, up), wide = dot(spot, vec2(up.y, -up.x));
    float loop = far * far * far / max(wide * wide, 0.0004);
    float lines = 0.0;
    for (int i = 0; i < 4; i++) {
      float size = 0.13 + 0.11 * float(i);
      lines += exp(-pow((loop - size) / (0.006 + 0.012 * size), 2.0)) * (0.75 - 0.15 * float(i));
    }
    lines *= 0.55 + 0.45 * sin(high * 60.0 - time * 5.0);

    float fade = 1.0 - smoothstep(0.75, 1.0, far);
    vec3 light = vec3(0.45, 0.78, 1.0) * (beam(spot, way) + beam(spot, -way)) * 1.15;
    light += vec3(0.32, 0.6, 1.0) * lines * 0.28;
    light += vec3(0.6, 0.85, 1.0) * (0.55 * exp(-far * 11.0) + 0.12 * exp(-far * 4.0));
    light += vec3(1.0) * exp(-far * far * 1500.0) * 1.6;
    gl_FragColor = vec4(1.0 - exp(-light * fade * 1.4), 0.0);
  }
`;

export function createPulsar() {
  const uniforms = { time: { value: 0 } };
  const sheet = createSheet(fragmentShader, uniforms, -6);
  return { sheet, update: (time: number) => void (uniforms.time.value = time) };
}
