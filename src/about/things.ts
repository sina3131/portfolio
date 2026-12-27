import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, Color, EllipseCurve, Group, Line, Mesh, PlaneGeometry, Points, ShaderMaterial, Sprite, SpriteMaterial, Vector3 } from "three";
import type { Paints } from "@/ship/paint";
import { createLander, createRelay } from "@/ship/rocket";
import { createSmallStar } from "@/space/bodies";
import { createGlobe, type GlobeName } from "@/universe/globe";

export type ThingName = "landing" | "birth" | "relay" | "family" | "languages";
/** One thing that moves around Alisina, about 1 in radius. */
export type Thing = {
  root: Group;
  isReady: () => boolean;
  update: (time: number, call: number, camera: Vector3, pixel: number) => void;
};
type Settings = { sun: { value: Vector3 }; paints: Paints; isSmall: boolean; onReady: () => void };

/** A thin circle that shows where something goes around. */
function createCircle(wide: number, strength: number) {
  const circle = new Line(
    new BufferGeometry().setFromPoints(new EllipseCurve(0, 0, wide, wide).getPoints(160)).rotateX(Math.PI / 2),
    new ShaderMaterial({
      vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `void main() { gl_FragColor = vec4(vec3(0.34, 0.6, 1.0) * ${strength.toFixed(2)}, 1.0); }`,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  return circle;
}

/** Grains of light. The shader says where each one is, from four numbers that chance has picked. */
function createGrains(count: number, move: string, uniforms: Record<string, { value: unknown }>) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("seed", new BufferAttribute(new Float32Array(count * 4).map(() => Math.random()), 4));
  const grains = new Points(
    geometry,
    new ShaderMaterial({
      vertexShader: /* glsl */ `
        attribute vec4 seed;
        uniform float time, call, pixel;
        varying vec3 light;
        void main() {
          vec3 place; float wide;
          ${move}
          vec4 seen = modelViewMatrix * vec4(place, 1.0);
          gl_Position = projectionMatrix * seen;
          float size = wide * length(modelViewMatrix[0].xyz) * pixel / -seen.z;
          gl_PointSize = clamp(size, 1.4, 60.0);
          light *= min(1.0, size / 1.4);
        }
      `,
      fragmentShader: "varying vec3 light; void main() { vec2 at = gl_PointCoord * 2.0 - 1.0; gl_FragColor = vec4(light * exp(-dot(at, at) * 3.6), 1.0); }",
      uniforms: uniforms as Record<string, { value: number }>,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );
  grains.frustumCulled = false;
  grains.renderOrder = 3;
  return grains;
}

const makers: Record<ThingName, (settings: Settings) => Thing> = {
  /** A moon, and a small lander that has just arrived. */
  landing({ sun, paints, isSmall, onReady }) {
    const root = new Group();
    const moon = createGlobe("moon", sun, { isSmall, onReady, sides: 128 });
    moon.root.scale.setScalar(0.86);
    moon.root.position.y = -0.16;
    const lander = createLander(paints);
    lander.scale.setScalar(0.13);
    const stand = new Group();
    stand.rotation.set(0.42, 0, -0.16);
    lander.position.y = 0.857;
    stand.position.y = -0.16;
    stand.add(lander);
    root.add(moon.root, stand);
    return {
      root,
      isReady: moon.isReady,
      update: (time) => moon.update(time, 0.4 + 0.02 * Math.sin(time * 0.1)),
    };
  },

  /** Dust that falls in towards a young planet, and becomes a part of it. */
  birth({ sun, isSmall, onReady }) {
    const root = new Group();
    const uniforms = { time: { value: 0 }, call: { value: 0 }, pixel: { value: 900 } };
    const planet = createGlobe("jupiter", sun, { isSmall: true, onReady, sides: 64 });
    planet.root.scale.setScalar(0.3);
    const dust = createGrains(
      isSmall ? 6000 : 15000,
      /* glsl */ `
        // Every grain comes from the edge, and gets faster the closer it is. That is Kepler's rule.
        float age = fract(seed.x + time * 0.012 * (1.0 + call));
        float far = mix(1.12, 0.36, pow(age, 0.8));
        float turned = seed.y * 6.2831853 + 2.6 / pow(far, 1.5) + time * 0.16 / pow(far, 1.5);
        // Where the grains meet, they gather in rings with gaps between them.
        float gap = smoothstep(0.012, 0.045, abs(far - 0.63)) * smoothstep(0.008, 0.03, abs(far - 0.86));
        float wave = 0.5 + 0.5 * cos(2.0 * turned - 9.0 * log(far));
        place = vec3(cos(turned) * far, (seed.z - 0.5) * 0.05 * far * far, sin(turned) * far);
        float big = pow(seed.w, 14.0);
        wide = 0.011 * (0.5 + seed.w + 2.0 * big);
        light = mix(vec3(1.0, 0.56, 0.22), vec3(0.36, 0.52, 0.95), smoothstep(0.42, 1.05, far)) * (0.1 + 0.55 * wave * wave + 1.4 * big) * gap;
        light *= smoothstep(0.0, 0.08, age) * smoothstep(1.0, 0.95, age) * (1.0 + 0.8 * call) * (1.0 + 1.2 * smoothstep(0.55, 0.36, far));
      `,
      uniforms,
    );
    const tilt = new Group();
    tilt.rotation.set(0.46, 0, -0.28);
    tilt.add(planet.root, dust);
    root.add(tilt);
    return {
      root,
      isReady: planet.isReady,
      update(time, call, _camera, pixel) {
        Object.assign(uniforms.time, { value: time });
        uniforms.call.value = call;
        uniforms.pixel.value = pixel;
        planet.update(time, time * 0.12);
      },
    };
  },

  /** Two worlds, and a relay between them that passes on what they say. */
  relay({ sun, paints, isSmall, onReady }) {
    const root = new Group();
    const uniforms = { time: { value: 0 }, call: { value: 0 }, pixel: { value: 900 } };
    const [warm, cold] = (["mars", "neptune"] as GlobeName[]).map((name) => createGlobe(name, sun, { isSmall, onReady, sides: 80 }));
    warm.root.scale.setScalar(0.38);
    warm.root.position.set(-0.68, -0.3, 0.1);
    cold.root.scale.setScalar(0.32);
    cold.root.position.set(0.72, 0.36, -0.15);
    const relay = createRelay(paints);
    relay.scale.setScalar(0.075);
    relay.position.set(0.03, 0.02, 0.24);
    const words = createGrains(
      1400,
      /* glsl */ `
        // Half of the words go one way, and half of them the other way. All of them pass the relay.
        float side = seed.x < 0.5 ? 1.0 : -1.0;
        float share = fract(floor(seed.y * 9.0) / 9.0 + time * 0.07 * (1.0 + call) + (seed.z - 0.5) * 0.045);
        float along = side > 0.0 ? share : 1.0 - share;
        vec3 from = vec3(-0.42, -0.2, 0.2), middle = vec3(0.03, 0.05, 0.26), to = vec3(0.47, 0.26, 0.02);
        place = along < 0.5 ? mix(from, middle, along * 2.0) : mix(middle, to, along * 2.0 - 1.0);
        float bow = sin(fract(along * 2.0) * 3.14159265) * 0.07 * side;
        place += vec3(-0.35 * bow, bow, 0.0) + (vec3(seed.w, fract(seed.w * 7.3), fract(seed.w * 13.7)) - 0.5) * 0.018;
        wide = 0.014;
        light = mix(vec3(1.0, 0.55, 0.25), vec3(0.35, 0.68, 1.0), side > 0.0 ? 0.0 : 1.0) * 0.85 * smoothstep(0.0, 0.06, share) * smoothstep(1.0, 0.94, share) * (1.0 + call);
      `,
      uniforms,
    );
    root.add(warm.root, cold.root, relay, words);
    return {
      root,
      isReady: () => warm.isReady() && cold.isReady(),
      update(time, call, _camera, pixel) {
        uniforms.time.value = time;
        uniforms.call.value = call;
        uniforms.pixel.value = pixel;
        warm.update(time, 0.6 + time * 0.05);
        cold.update(time, time * 0.07);
        relay.rotation.set(0.3 + 0.08 * Math.sin(time * 0.4), -0.5 + 0.1 * Math.sin(time * 0.3), 0.42);
      },
    };
  },

  /** One star, and three planets that keep time together. */
  family({ sun, onReady }) {
    const root = new Group();
    const uniforms = { time: { value: 0 }, call: { value: 0 } };
    const star = createSmallStar({ size: 0.24, cool: "#d2560c", hot: "#ffd08a", edge: "#ff9440", light: 2.4, toOther: 0 }, uniforms);
    const tilt = new Group();
    tilt.rotation.set(0.5, 0, 0.2);
    root.add(tilt);
    tilt.add(star.root);
    const planets = (["moon", "mars", "neptune"] as GlobeName[]).map((name, i) => {
      const own = { value: sun.value.clone() };
      const globe = createGlobe(name, own, { isSmall: true, onReady, sides: 48 });
      globe.root.scale.setScalar([0.055, 0.075, 0.115][i]);
      const far = [0.45, 0.7, 1.04][i];
      tilt.add(globe.root, createCircle(far, 0.22));
      return { globe, own, far, time: [11, 22, 44][i] };
    });
    const [middle, there] = [new Vector3(), new Vector3()];
    return {
      root,
      isReady: () => planets.every(({ globe }) => globe.isReady()),
      update(time, call, camera) {
        uniforms.time.value = time;
        uniforms.call.value = call;
        star.face(camera);
        root.getWorldPosition(middle);
        planets.forEach(({ globe, own, far, time: round }, i) => {
          const angle = (time / round) * Math.PI * 2 + [2.4, 0.3, 5.2][i];
          globe.root.position.set(Math.cos(angle) * far, 0, Math.sin(angle) * far);
          globe.update(time, time * 0.2);
          // Here the light comes from their own star, and a little of it from our side, so that no planet is black.
          globe.root.getWorldPosition(there);
          own.value.copy(middle).sub(there).normalize().addScaledVector(there.sub(camera).normalize(), -1.1).normalize();
        });
      },
    };
  },

  /** Three stars, each with a language. The names are written the way that people write them there. */
  languages() {
    const root = new Group();
    const stars = [
      { at: [-0.62, 0.42, 0], name: "Svenska", tint: "#bcd6ff", size: 1 },
      { at: [0.7, 0.3, -0.1], name: "فارسی", tint: "#ffd9a4", size: 1 },
      { at: [0.08, -0.55, 0.1], name: "English", tint: "#ffffff", size: 0.74 },
    ].map(({ at, name, tint, size }, i) => {
      const uniforms = { tint: { value: new Color(tint) }, time: { value: 0 }, call: { value: 0 } };
      const star = new Mesh(
        new PlaneGeometry(2, 2),
        new ShaderMaterial({
          vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
          fragmentShader: /* glsl */ `
            uniform vec3 tint;
            uniform float time, call;
            varying vec2 at;
            void main() {
              float far = length(at);
              vec2 side = abs(at);
              float quiver = 1.0 + 0.08 * sin(time * 1.7 + ${(i * 2.1).toFixed(1)}) + 0.5 * call;
              float light = 26.0 * exp(-far * far * 2200.0) + 0.5 * exp(-far * 17.0) + 0.05 * exp(-far * 4.0);
              // A telescope draws a cross on every bright star.
              light += 0.75 * (exp(-side.x * 170.0 - side.y * 5.0) + exp(-side.y * 170.0 - side.x * 5.0));
              gl_FragColor = vec4(mix(tint, vec3(1.0), exp(-far * 60.0)) * light * quiver * smoothstep(1.0, 0.6, far), 1.0);
            }
          `,
          uniforms,
          transparent: true,
          depthWrite: false,
          blending: AdditiveBlending,
        }),
      );
      star.position.set(at[0], at[1], at[2]);
      star.scale.setScalar(0.7 * size);
      star.renderOrder = 3;
      const word = createWord(name);
      word.position.set(at[0], at[1] - 0.2, at[2]);
      root.add(star, word);
      return { star, uniforms };
    });
    const threads = new Line(
      new BufferGeometry().setFromPoints([0, 1, 2, 0].map((i) => stars[i].star.position)),
      new ShaderMaterial({
        vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: "void main() { gl_FragColor = vec4(vec3(0.4, 0.62, 1.0) * 0.32, 1.0); }",
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    );
    root.add(threads);
    return {
      root,
      isReady: () => true,
      update(time, call, camera) {
        for (const { star, uniforms } of stars) {
          uniforms.time.value = time;
          uniforms.call.value = call;
          star.lookAt(camera);
        }
      },
    };
  },
};

/** A word that always faces us. */
function createWord(text: string) {
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d")!;
  const font = "500 52px 'Geist', 'Segoe UI', Tahoma, Arial, sans-serif";
  pen.font = font;
  sheet.width = Math.ceil(pen.measureText(text).width) + 24;
  sheet.height = 84;
  pen.font = font;
  pen.fillStyle = "#e6eefb";
  pen.textBaseline = "middle";
  pen.fillText(text, 12, 42);
  const word = new Sprite(new SpriteMaterial({ map: new CanvasTexture(sheet), transparent: true, opacity: 0.85, depthWrite: false }));
  word.scale.set((sheet.width / 84) * 0.17, 0.17, 1);
  word.renderOrder = 4;
  return word;
}

export const createThing = (name: ThingName, settings: Settings) => makers[name](settings);
