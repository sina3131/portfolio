import { createSheet } from "./sheet";

/** How long the dance takes, and how long everything takes until it starts again. In seconds. */
export const MERGE_TIME = 22;
const ROUND_TIME = 32;
/** How fast the waves travel, in sheets per second. */
const WAVE_SPEED = 0.17;

/**
 * Two neutron stars lose energy to gravitational waves, so they come closer and turn faster, until
 * they become one. The rules are the real ones: the gap shrinks like the fourth root of the time
 * that is left, and the angle follows from Kepler's third law.
 */
export const gapAt = (time: number) => Math.max(0, 1 - time / MERGE_TIME) ** 0.25;

const fragmentShader = /* glsl */ `
  uniform float time;
  const float MERGE = ${MERGE_TIME.toFixed(1)};

  float left(float t) { return clamp(1.0 - t / MERGE, 0.0, 1.0); }
  float angleAt(float t) { return -34.0 * pow(left(t), 0.625); }

  void main() {
    // We see the dance from the side, so circles look like ovals.
    vec2 at = vec2(spot.x, spot.y / 0.52);
    float far = length(at), around = atan(at.y, at.x);
    vec3 light = vec3(0.0);

    // What we see far out left the stars earlier. That turns the waves into a spiral with two arms.
    float then = time - far / ${WAVE_SPEED.toFixed(2)};
    if (then < MERGE) {
      float strong = min(1.0, 0.24 / pow(max(0.02, left(then)), 0.25));
      float wave = 0.5 + 0.5 * cos(2.0 * (around - angleAt(max(then, -9.0))));
      // Waves that are closer together than two pixels would only flicker.
      float width = fwidth(2.0 * angleAt(max(then, -9.0)));
      wave = mix(pow(wave, 5.0), 0.25, smoothstep(0.7, 2.2, width));
      light += mix(vec3(0.5, 0.8, 1.0), vec3(0.4, 0.55, 1.0), far) * wave * strong * 0.62 * smoothstep(0.1, 0.22, far);
    }

    float gap = 0.24 * pow(left(time), 0.25);
    if (time < MERGE) {
      float angle = angleAt(time);
      for (int i = 0; i < 2; i++) {
        float side = i == 0 ? 1.0 : -1.0;
        vec2 star = side * gap * vec2(cos(angle), 0.52 * sin(angle));
        float d = length(spot - star);
        light += mix(vec3(0.5, 0.72, 1.0), vec3(1.0), smoothstep(0.03, 0.012, d)) * (smoothstep(0.028, 0.018, d) + 0.3 * exp(-d * 24.0));
      }
    } else {
      // The kilonova: a soft light, and a shell that is blue first and red later. This is where gold is made.
      float age = time - MERGE, d = length(spot);
      float bright = smoothstep(0.0, 0.6, age) * exp(-max(0.0, age - 0.6) * 0.42);
      float shell = (d - 0.075 * age) / (0.03 + 0.018 * age);
      vec3 tint = mix(vec3(0.6, 0.75, 1.0), vec3(1.0, 0.42, 0.22), smoothstep(0.5, 5.0, age));
      light += tint * bright * (0.9 * exp(-shell * shell) + 0.9 * exp(-d * 11.0));
      // Two thin jets shoot out along the axis.
      light += vec3(0.7, 0.85, 1.0) * bright * 0.8 * exp(-abs(spot.x) * (70.0 - 30.0 * abs(spot.y))) * smoothstep(0.3 * age, 0.1 * age, abs(spot.y));
    }
    float fade = smoothstep(0.0, 2.0, time) * smoothstep(${ROUND_TIME.toFixed(1)}, ${(ROUND_TIME - 2).toFixed(1)}, time);
    // Our film wants real amounts of light.
    light = pow(light, vec3(1.9)) * 1.6;
    gl_FragColor = vec4(light * fade * (1.0 - smoothstep(0.55, 1.0, length(vec2(spot.x, spot.y / 0.75)))), 0.0);
  }
`;

export function createNeutronStars(order: number) {
  const uniforms = { time: { value: 0 } };
  return {
    sheet: createSheet(fragmentShader, uniforms, order),
    update: (time: number) => void (uniforms.time.value = (time + 6) % ROUND_TIME),
  };
}
