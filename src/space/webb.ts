import { createSheet } from "./sheet";

/** The James Webb Space Telescope: 18 mirrors covered with gold, in front of a sunshield with five layers. */
const fragmentShader = /* glsl */ `
  uniform float time;

  /** How far a place is from the edge of a hexagon with a flat top. Inside is negative. */
  float hexagon(vec2 p, float size) {
    p = abs(p);
    return max(p.y, dot(p, vec2(0.8660254, 0.5))) - size;
  }
  float line(vec2 p, vec2 a, vec2 b) {
    vec2 way = b - a;
    return length(p - a - way * clamp(dot(p - a, way) / dot(way, way), 0.0, 1.0));
  }
  /** The shield is a long kite. */
  float kite(vec2 p, vec2 size) {
    p = abs(p);
    float blunt = max(p.x - size.x * 0.93, p.y - size.y * 0.9);
    return max(dot(p, normalize(1.0 / size)) - 1.0 / length(1.0 / size), blunt);
  }

  void main() {
    // It turns slowly from side to side, and hangs a little askew.
    float swing = 0.5 * sin(time * 0.17), lean = 0.22 + 0.05 * sin(time * 0.11);
    vec2 at = mat2(cos(lean), -sin(lean), sin(lean), cos(lean)) * spot;
    float soft = fwidth(at.x) * 1.2;
    vec4 sum = vec4(0.0);

    // The sunshield, below and behind the mirror. The last layer is the coldest.
    for (int i = 0; i < 5; i++) {
      float layer = float(i);
      vec2 p = at - vec2(-0.12 * swing, -0.47 + 0.035 * layer);
      float edge = kite(p, vec2(0.93 - 0.035 * layer, 0.3 - 0.012 * layer));
      float fold = 0.5 + 0.5 * sin(p.x * 9.0 + p.y * 14.0 + layer * 1.7 + swing * 4.0);
      vec3 foil = mix(vec3(0.34, 0.28, 0.42), vec3(0.8, 0.7, 0.78), 0.18 * layer + 0.3 * fold * fold);
      foil *= 0.55 + 0.45 * smoothstep(0.0, -0.05, edge);
      sum = mix(sum, vec4(foil * 0.85, 1.0), 1.0 - smoothstep(-soft, soft, edge));
    }

    // The mirror. When it turns away, it looks narrower.
    vec2 m = (at - vec2(0.0, 0.2)) / vec2(cos(swing), 1.0);
    float stand = min(line(at, vec2(-0.1, -0.38), vec2(-0.05, 0.0)), line(at, vec2(0.1, -0.38), vec2(0.05, 0.0)));
    sum = mix(sum, vec4(0.2, 0.22, 0.25, 1.0), 1.0 - smoothstep(0.02, 0.02 + soft, stand));
    const float STEP = 0.236;
    if (length(m) < 0.62) for (int q = -2; q <= 2; q++) for (int r = -2; r <= 2; r++) {
      int ring = max(max(abs(q), abs(r)), abs(q + r));
      // The place in the middle is empty: there the light goes through to the cameras.
      if (ring == 0 || ring > 2) continue;
      vec2 middle = STEP * vec2(0.8660254 * float(q), float(r) + 0.5 * float(q));
      vec2 p = m - middle;
      float edge = hexagon(p, STEP * 0.5 - 0.009);
      float inside = 1.0 - smoothstep(-soft, soft, edge);
      if (inside <= 0.0) continue;
      // A curved mirror shows a bright band that wanders when it turns.
      float shine = dot(m, vec2(0.7, 0.72)) - 1.5 * swing + 0.12 * sin(float(q * 3 + r * 5));
      float glint = exp(-shine * shine * 9.0);
      vec3 gold = mix(vec3(0.5, 0.29, 0.06), vec3(1.0, 0.74, 0.27), 0.35 + 0.4 * glint + 1.2 * (p.y + p.x));
      gold += vec3(1.0, 0.92, 0.7) * (0.55 * glint * glint + 0.25 * smoothstep(-0.014, 0.0, edge));
      sum = mix(sum, vec4(gold, 1.0), inside);
    }
    // The small second mirror hangs in front, on three thin arms.
    vec2 front = vec2(0.34 * sin(swing), 0.2);
    float arms = min(line(at, front, vec2(0.0, 0.76)), min(line(at, front, vec2(-0.4 * cos(swing), -0.1)), line(at, front, vec2(0.4 * cos(swing), -0.1))));
    sum = mix(sum, vec4(0.09, 0.1, 0.12, 1.0), 1.0 - smoothstep(0.007, 0.007 + soft, arms));
    float second = length(at - front);
    sum = mix(sum, vec4(mix(vec3(0.16), vec3(0.42), smoothstep(0.06, 0.0, second)), 1.0), 1.0 - smoothstep(0.058, 0.058 + soft, second));

    // Its photos are known for stars with six long rays. This is one glint of them on the mirror.
    vec2 star = at - vec2(0.33 * cos(swing), 0.46);
    float flare = pow(0.5 + 0.5 * sin(time * 0.55), 6.0);
    float rays = 0.0;
    for (int i = 0; i < 3; i++) {
      float angle = 0.5236 + 1.0471976 * float(i);
      vec2 p = vec2(dot(star, vec2(cos(angle), sin(angle))), dot(star, vec2(-sin(angle), cos(angle))));
      rays += exp(-abs(p.y) * 95.0 - abs(p.x) * 11.0);
    }
    sum.rgb += vec3(1.0, 0.9, 0.7) * flare * (0.8 * rays + 0.7 * exp(-dot(star, star) * 900.0));
    gl_FragColor = sum;
  }
`;

export function createWebb(order: number) {
  const uniforms = { time: { value: 0 } };
  return {
    sheet: createSheet(fragmentShader, uniforms, order),
    update: (time: number) => void (uniforms.time.value = time),
  };
}
