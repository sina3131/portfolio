import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, CustomBlending, CylinderGeometry, DoubleSide, Group, type IUniform, Matrix3, Mesh, OneFactor, OneMinusSrcAlphaFactor, PlaneGeometry, Points, ShaderMaterial, SphereGeometry, Vector3 } from "three";
import { createGlobe } from "@/universe/globe";
import { NOISE } from "./paint";

/** What a company looks like in the sky. About 1.2 in radius, in the middle of its own space. */
export type Body = {
  root: Group;
  isReady: () => boolean;
  /** How far down it reaches, so that its name stands just below. */
  below: number;
  /** "call" goes from 0 to 1 while somebody points at it. */
  update: (time: number, call: number, camera: Vector3) => void;
};
export type BodyName = "egg" | "storm" | "faces";
type Settings = { sun: { value: Vector3 }; isSmall: boolean; isWeak: boolean; onReady: () => void };

const placeShader = "varying vec3 spot; void main() { spot = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }";

/**
 * Eggsplain is an Egg Nebula, and that is a real thing: CRL 2688 in the Swan. An old star sits in
 * the middle, hidden by its own dust, and throws off one shell after another. Two beams get out and
 * light the shells from inside. Something precious that stays inside: private AI.
 */
function createEgg({ isWeak }: Settings): Body {
  const root = new Group();
  const uniforms = { time: { value: 0 }, call: { value: 0 }, eye: { value: new Vector3() }, turn: { value: 0 } };
  const material = new ShaderMaterial({
    vertexShader: placeShader,
    fragmentShader: /* glsl */ `
      ${NOISE}
      uniform float time, call, turn;
      uniform vec3 eye;
      varying vec3 spot;
      const int STEPS = ${isWeak ? 22 : 34};
      float soft(vec3 p) { return 0.55 * noise(p) + 0.3 * noise(p * 2.13 + 5.0) + 0.15 * noise(p * 4.4 + 9.0); }
      float ring(float far, float at, float wide) { float d = (far - at) / wide; return exp(-d * d); }
      void main() {
        vec3 to = normalize(spot - eye);
        float b = dot(eye, to), d = b * b - dot(eye, eye) + 2.56;
        if (d < 0.0) discard;
        d = sqrt(d);
        float start = max(0.0, -b - d), gap = (-b + d - start) / float(STEPS);
        // Every pixel starts a little further on, so that no steps show.
        float walk = start + gap * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
        mat2 spin = mat2(cos(turn), -sin(turn), sin(turn), cos(turn));
        vec3 light = vec3(0.0);
        float through = 1.0;
        for (int i = 0; i < STEPS; i++) {
          vec3 at = eye + to * walk;
          walk += gap;
          at.xz = spin * at.xz;
          // An egg is wider below the middle.
          vec3 egg = vec3(at.x, at.y * 0.8, at.z) * 1.17 / (0.94 - 0.14 * at.y);
          float far = length(egg);
          if (far > 1.5) continue;
          float gas = soft(at * 3.1 + vec3(0.0, time * 0.02, 0.0));
          float thin = 1.0 - abs(2.0 * noise(at * 6.5 + 4.0 * gas) - 1.0);
          thin *= thin * thin;
          float uneven = far + 0.13 * (gas - 0.5);
          float shell = ring(uneven, 0.98, 0.045) * (0.45 + 1.7 * thin) + 0.55 * ring(uneven, 0.77, 0.035) * (0.3 + thin) + 0.3 * ring(uneven, 1.16, 0.03) + 0.13 * ring(uneven, 1.32, 0.03);
          float axis = abs(at.y) / max(0.001, length(at));
          float beam = smoothstep(0.86, 0.99, axis + 0.05 * (gas - 0.5));
          float waist = exp(-pow(at.y * 5.5, 2.0)) * smoothstep(0.62, 0.2, far) * smoothstep(0.42, 0.6, gas + 0.1);
          float power = 1.0 / (0.12 + far * far);
          vec3 tint = mix(vec3(1.0, 0.62, 0.27), vec3(0.2, 0.5, 0.95), smoothstep(0.5, 1.08, far));
          light += through * gap * tint * shell * (1.5 + 3.2 * beam + 0.9 * call) * power;
          light += through * gap * vec3(1.0, 0.82, 0.58) * beam * (0.16 + 0.5 * gas) * power * smoothstep(1.35, 0.5, far) * (0.75 + 0.6 * call);
          light += through * gap * vec3(1.0, 0.55, 0.2) * 0.05 * exp(-far * 3.0) * power;
          through *= exp(-gap * (7.0 * waist + 0.35 * shell));
        }
        // The star itself.
        float near = length(cross(eye, to));
        float beat = 1.0 + 0.12 * sin(time * 1.3) + 0.5 * call;
        light += through * vec3(1.0, 0.78, 0.46) * beat * (22.0 * exp(-near * near * 900.0) + 0.9 * exp(-near * 13.0));
        gl_FragColor = vec4(light, 1.0 - through);
      }
    `,
    uniforms,
    side: BackSide,
    transparent: true,
    depthWrite: false,
    blending: CustomBlending,
    blendSrc: OneFactor,
    blendDst: OneMinusSrcAlphaFactor,
  });
  const box = new Mesh(new SphereGeometry(1.62, 32, 20), material);
  root.add(box);
  root.rotation.z = -0.24;
  const toOwn = new Vector3();
  return {
    root,
    isReady: () => true,
    below: 1.4,
    update(time, call, camera) {
      uniforms.time.value = time;
      uniforms.call.value = call;
      uniforms.turn.value = time * 0.07;
      root.updateWorldMatrix(true, false);
      uniforms.eye.value.copy(root.worldToLocal(toOwn.copy(camera)));
    },
  };
}

/**
 * Substorm is a planet with a real substorm: when the magnetic field of a planet lets go of the
 * energy that it has collected, the northern lights flare up and run around the pole.
 */
function createStorm({ sun, isSmall, onReady }: Settings): Body {
  const root = new Group();
  const lean = new Group();
  const globe = createGlobe("neptune", sun, { isSmall, onReady, sides: 96 });
  globe.root.scale.setScalar(0.98);
  lean.add(globe.root);
  lean.rotation.set(0.82, 0, -0.34);
  root.add(lean);

  const uniforms = { time: { value: 0 }, call: { value: 0 } };
  const flare = /* glsl */ `
    uniform float time, call;
    varying vec2 at;
    /** A substorm starts at one place, gets bright at once, and runs both ways around the pole. */
    float storm(float around) {
      float round_ = fract(time / 11.0), age = round_ * 11.0;
      float gap = abs(fract(around - 0.2 - 0.37 * floor(time / 11.0) + 0.5) - 0.5);
      float front = min(0.5, 0.03 + 0.085 * age);
      return smoothstep(front + 0.05, front - 0.05, gap) * exp(-age * 0.42) * smoothstep(0.0, 0.35, age) + 0.6 * call;
    }
  `;
  // The light hangs in curtains. Two of them, and a soft shine on the clouds below.
  const curtains = [
    { angle: 0.4, high: 0.2, seed: 0, strength: 1 },
    { angle: 0.52, high: 0.13, seed: 31, strength: 0.5 },
  ].map(({ angle, high, seed, strength }) => {
    const curtain = new Mesh(
      new CylinderGeometry(1, 1, 1, 220, 1, true),
      new ShaderMaterial({
        vertexShader: /* glsl */ `
          uniform float time;
          varying vec2 at;
          void main() {
            at = uv;
            float around = uv.x * 6.2831853;
            float wave = 0.022 * sin(around * 5.0 + time * 0.21 + ${seed.toFixed(1)}) + 0.012 * sin(around * 13.0 - time * 0.34) + 0.006 * sin(around * 31.0 + time * 0.5);
            float angle = ${angle.toFixed(2)} + wave + 0.05 * cos(around);
            float far = 0.985 + uv.y * ${high.toFixed(2)} * (0.75 + 0.35 * sin(around * 7.0 + time * 0.4));
            vec3 place = vec3(sin(angle) * sin(around), cos(angle), sin(angle) * cos(around)) * far;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(place, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          ${NOISE}
          ${flare}
          void main() {
            float around = at.x * 6.2831853;
            vec3 on = vec3(sin(around), cos(around), 0.0);
            float rays = noise(on * 46.0 + vec3(0.0, 0.0, time * 0.7 + ${seed.toFixed(1)})) * noise(on * 17.0 - vec3(0.0, 0.0, time * 0.4));
            float folds = smoothstep(0.25, 0.75, noise(on * 4.0 + vec3(0.0, 0.0, time * 0.13)));
            float storming = storm(at.x);
            float up = at.y, fades = smoothstep(0.0, 0.07, up) * exp(-up * (4.6 - 2.0 * storming));
            // Oxygen shines green, and red when it is high up. Nitrogen makes the violet edge.
            vec3 tint = mix(vec3(0.1, 1.0, 0.42), vec3(0.42, 0.22, 1.0), smoothstep(0.12, 0.55, up));
            tint = mix(tint, vec3(0.9, 0.16, 0.36), smoothstep(0.5, 1.0, up) * 0.6);
            gl_FragColor = vec4(tint * fades * (0.12 + 3.0 * rays) * (0.2 + 0.8 * folds + 0.6 * storming) * (1.1 + 3.2 * storming) * ${strength.toFixed(1)} * 1.5, 1.0);
          }
        `,
        uniforms,
        side: DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    curtain.frustumCulled = false;
    curtain.renderOrder = 3;
    return curtain;
  });
  const shine = new Mesh(
    new SphereGeometry(0.992, 96, 24, 0, Math.PI * 2, 0, 1),
    new ShaderMaterial({
      vertexShader: "varying vec2 at; varying float down; void main() { at = uv; down = acos(clamp(normalize(position).y, -1.0, 1.0)); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        ${flare}
        varying float down;
        void main() {
          float gap = (down - 0.42) / 0.13;
          gl_FragColor = vec4(vec3(0.05, 0.6, 0.28) * exp(-gap * gap) * (0.1 + 0.55 * storm(fract(at.x + 0.25))), 1.0);
        }
      `,
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  shine.renderOrder = 2;
  lean.add(...curtains, shine);
  return {
    root,
    isReady: globe.isReady,
    below: 1.16,
    update(time, call) {
      uniforms.time.value = time + 1.2;
      uniforms.call.value = call;
      globe.update(time, time * 0.05);
    },
  };
}

type StarLook = { size: number; cool: string; hot: string; edge: string; light: number; /** The side where another star pulls: -1, 1, or 0 for a star that is alone. */ toOther: number };

/** A star that is close enough to see its gas move. */
export function createSmallStar({ size, cool, hot, edge, light, toOther }: StarLook, uniforms: Record<"time" | "call", { value: number }>) {
  const own: Record<string, IUniform> = { ...uniforms, cool: { value: new Color(cool) }, hot: { value: new Color(hot) }, edge: { value: new Color(edge) }, power: { value: light }, toOther: { value: toOther }, toWorld: { value: new Matrix3() } };
  const star = new Mesh(
    new SphereGeometry(1, 72, 48),
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        uniform float toOther;
        varying vec3 way, spot;
        void main() {
          way = position;
          // The other star pulls, so there is a tip on the side that faces it.
          float pull = max(0.0, position.x * toOther);
          vec3 place = position;
          place.x += toOther * 0.3 * pow(pull, 6.0);
          place.yz *= 1.0 - 0.12 * pow(pull, 3.0);
          spot = (modelMatrix * vec4(place, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(spot, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${NOISE}
        uniform vec3 cool, hot, edge;
        uniform float time, call, power, toOther;
        uniform mat3 toWorld;
        varying vec3 way, spot;
        void main() {
          vec3 w = normalize(way), us = normalize(cameraPosition - spot);
          float face = max(0.0, dot(normalize(toWorld * w), us));
          float swirl = cloud(w * 3.0 + vec3(0.0, time * 0.05, time * 0.03));
          float cells = 0.6 * cloud(w * 26.0 + 4.0 * swirl + vec3(time * 0.12)) + 0.4 * cloud(w * 9.0 + 2.0 * swirl);
          float threads = 1.0 - abs(2.0 * noise(w * 7.0 + 4.0 * swirl - vec3(0.0, time * 0.06, 0.0)) - 1.0);
          float heat = 0.34 + 1.05 * (cells - 0.4) + 0.42 * (swirl - 0.4) + 0.34 * pow(threads, 6.0) + 0.45 * pow(max(0.0, w.x * toOther), 5.0) + 0.15 * call;
          vec3 light = mix(cool, hot, smoothstep(0.1, 0.95, heat)) * (0.35 + 2.2 * heat * heat);
          light *= 0.4 + 0.6 * pow(face, 0.5);
          light += edge * 1.3 * pow(1.0 - face, 3.0);
          gl_FragColor = vec4(light * power, 1.0);
        }
      `,
      uniforms: own,
    }),
  );
  star.scale.setScalar(size);
  star.onBeforeRender = () => (own.toWorld.value as Matrix3).setFromMatrix4(star.matrixWorld).multiplyScalar(1 / star.getWorldScale(new Vector3()).x);
  const glow = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      vertexShader: "varying vec2 at; void main() { at = position.xy * 3.4; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        ${NOISE}
        uniform vec3 edge;
        uniform float time, call;
        varying vec2 at;
        void main() {
          float far = length(at), up = max(0.0, far - 1.0);
          vec2 way = at / max(far, 0.001);
          float streams = 0.45 + 1.1 * cloud(vec3(way * 3.0, up * 0.5 - time * 0.06 + ${(size * 90).toFixed(1)}));
          float light = (0.95 * exp(-up * 8.0) + 0.3 * exp(-up * 2.7) * streams) * smoothstep(3.4, 2.0, far) * (1.0 + 0.6 * call);
          gl_FragColor = vec4(edge * light * smoothstep(0.86, 1.0, far), 1.0);
        }
      `,
      uniforms: own,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  glow.scale.setScalar(size * 3.4);
  glow.renderOrder = 2;
  const root = new Group();
  root.add(star, glow);
  return { root, face: (camera: Vector3) => glow.lookAt(camera) };
}

/** Where the two stars stand, and how big they are. The gap between them is where the talking happens. */
const PAIR = [
  { x: -0.72, size: 0.43, cool: "#c23a08", hot: "#ffb35c", edge: "#ff7a2a", light: 2.6 },
  { x: 0.74, size: 0.36, cool: "#2f63d6", hot: "#cfe2ff", edge: "#5f9bff", light: 2.4 },
];

/**
 * Face2face is a pair of stars so close that they pull each other out of shape, and always show each
 * other the same face. Gas flows from one to the other, and back: one conversation at a time.
 */
function createFaces({ isSmall }: Settings): Body {
  const root = new Group();
  const uniforms = { time: { value: 0 }, call: { value: 0 }, eye: { value: new Vector3() } };
  const pair = PAIR.map(({ x, ...look }) => {
    const star = createSmallStar({ ...look, toOther: -Math.sign(x) }, uniforms);
    star.root.position.x = x;
    root.add(star.root);
    return star;
  });

  // Gas on its way from one star to the other. Half of it goes there, and half of it comes back.
  const count = isSmall ? 2600 : 5200;
  const seeds = new Float32Array(count * 4).map(() => Math.random());
  const gas = new BufferGeometry();
  gas.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  gas.setAttribute("seed", new BufferAttribute(seeds, 4));
  const stream = new Points(
    gas,
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float time, call;
        varying vec3 light;
        void main() {
          float side = seed.x < 0.5 ? 1.0 : -1.0;
          float share = fract(seed.y + time * (0.045 + 0.02 * seed.z) * (1.0 + 0.6 * call));
          float along = side > 0.0 ? share : 1.0 - share;
          float bow = sin(along * 3.14159265);
          float wide = 0.012 + 0.075 * bow * bow;
          float a = seed.w * 6.2831853 + side * share * 5.0, r = sqrt(seed.z) * wide;
          vec3 place = vec3(mix(-0.32, 0.41, along), side * bow * 0.17 + cos(a) * r, sin(a) * r + side * 0.06 * bow);
          vec4 seen = modelViewMatrix * vec4(place, 1.0);
          gl_Position = projectionMatrix * seen;
          gl_PointSize = clamp(projectionMatrix[1][1] * 16.0 * (0.6 + seed.w) / -seen.z, 1.2, 7.0);
          vec3 tint = mix(vec3(1.0, 0.45, 0.14), vec3(0.35, 0.6, 1.0), smoothstep(0.1, 0.9, along));
          // What is said lately shines most.
          float word = pow(0.5 + 0.5 * sin(share * 26.0 - time * 1.1 * side), 6.0);
          light = tint * (0.16 + 0.7 * word) * (0.5 + seed.w) * smoothstep(0.0, 0.08, share) * smoothstep(1.0, 0.92, share) * (1.0 + call);
        }
      `,
      fragmentShader: "varying vec3 light; void main() { vec2 at = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(light * exp(-dot(at, at) * 3.0), 1.0); }",
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  stream.frustumCulled = false;
  stream.renderOrder = 3;
  root.add(stream);
  root.rotation.set(0.2, 0, 0.16);
  return {
    root,
    isReady: () => true,
    below: 0.82,
    update(time, call, camera) {
      uniforms.time.value = time;
      uniforms.call.value = call;
      // They turn around each other, but never so far that one hides the other.
      root.rotation.y = 0.55 * Math.sin(time * 0.13);
      for (const star of pair) star.face(camera);
    },
  };
}

const makers = { egg: createEgg, storm: createStorm, faces: createFaces };
export const createBody = (name: BodyName, settings: Settings): Body => makers[name](settings);
