import { AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, Color, Euler, Group, HalfFloatType, type IUniform, Matrix3, Matrix4, Mesh, Points, ShaderMaterial, SphereGeometry, Vector3, type WebGLRenderer } from "three";
import { NOISE, paintInParts } from "@/space/paint";
import { isSmallScreen, loadMap } from "./maps";

/** The sky is this far away. It comes along with the camera, so nobody can get closer. */
export const FAR = 60;

/** One gas cloud: where it is, how big, and its colours from the hot middle to the cold edge. */
export type Nebula = { at: [number, number, number]; size: number; inner: string; middle: string; outer: string; seed: number; light?: number };

/**
 * The colours are the ones that real nebulas have in photos: oxygen shines blue-green, hydrogen
 * deep red, sulphur orange, and dust close to a hot star throws its blue light back.
 */
const PALETTES = {
  oxygen: { inner: "#a8e4ff", middle: "#2c86c9", outer: "#8a2f4f" },
  hydrogen: { inner: "#ffd9c2", middle: "#c4475a", outer: "#3a2a7a" },
  gold: { inner: "#fff0c9", middle: "#c98236", outer: "#23657f" },
  dust: { inner: "#cfe0ff", middle: "#4766b8", outer: "#2a2148" },
};
export const nebula = (palette: keyof typeof PALETTES, at: Nebula["at"], size: number, seed: number, light = 1): Nebula => ({ ...PALETTES[palette], at, size, seed, light });

const most = 5;

const gasPainter = /* glsl */ `
  ${NOISE}
  uniform vec4 clouds[${most}];
  uniform vec3 inner[${most}], middle[${most}], outer[${most}];
  uniform vec2 more[${most}];
  uniform int count;

  /** Clouds with thin bright threads in them, like gas that a shock wave has pushed together. */
  float threads(vec3 at) {
    float sum = 0.0, part = 0.55;
    for (int i = 0; i < 5; i++) {
      float one = 1.0 - abs(2.0 * noise(at) - 1.0);
      sum += part * one * one * one;
      at = at * 2.07 + 7.3;
      part *= 0.52;
    }
    return sum;
  }

  void main() {
    float around = (spot.x - 0.5) * 6.2831853, up = (spot.y - 0.5) * 3.1415927;
    vec3 way = vec3(cos(up) * sin(around), sin(up), cos(up) * cos(around));
    vec3 light = vec3(0.0);
    float through = 1.0;
    // A very thin veil everywhere, so that the dark is never empty.
    float veil = cloud(way * 2.4 + 1.3 * cloud(way * 2.1 + 4.0));
    light += mix(vec3(0.0035, 0.006, 0.013), vec3(0.012, 0.005, 0.012), smoothstep(0.4, 0.62, cloud(way * 1.4 + 9.0))) * smoothstep(0.3, 0.75, veil);
    for (int i = 0; i < count; i++) {
      vec3 near = (way - clouds[i].xyz) / clouds[i].w;
      float far = length(near);
      if (far > 1.9) continue;
      vec3 at = near * 1.25 + more[i].x;
      vec3 bent = vec3(cloud(at), cloud(at + 5.2), cloud(at + 9.1)) - 0.48;
      float gas = cloud(at * 1.35 + 3.4 * bent);
      float thin = threads(at * 1.5 + 2.6 * bent) * (0.72 + 0.56 * cloud(at * 9.0 + 5.0 * bent));
      // The edge is torn, and never round.
      float here = smoothstep(1.35, 0.1, far + 1.9 * (gas - 0.46) + 0.5 * bent.x);
      float thick = here * smoothstep(0.3, 0.72, gas + 0.22 * thin);
      float dust = smoothstep(0.46, 0.68, cloud(at * 1.9 + 4.2 * bent.yzx + 21.0)) * smoothstep(1.5, 0.35, far);
      float hot = exp(-dot(near + 0.5 * bent, near + 0.5 * bent) * 3.4);
      vec3 tint = mix(outer[i], middle[i], smoothstep(0.08, 0.5, here * (0.55 + 0.8 * gas)));
      tint = mix(tint, inner[i], clamp(hot * 0.95 * (0.35 + thin), 0.0, 1.0));
      vec3 own = tint * thick * (0.07 + 0.95 * thin * thin + 0.5 * hot) * (1.0 - 0.86 * dust);
      // The edges of the dust are lit by the star behind them.
      own += inner[i] * 0.32 * thick * hot * smoothstep(0.1, 0.4, dust) * smoothstep(0.75, 0.4, dust);
      float hides = clamp(0.88 * dust * here + 0.25 * thick, 0.0, 0.95);
      light = light * (1.0 - hides) + own * more[i].y * 0.5;
      through *= 1.0 - hides;
    }
    gl_FragColor = vec4(light, through);
  }
`;

const starShader = {
  vertexShader: /* glsl */ `
    attribute vec2 look;
    attribute vec3 tint;
    uniform float time, ratio, strength;
    varying vec3 light;
    varying float rays;
    void main() {
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      // Five magnitudes are a hundred times less light. The eye and the film both make that gap softer.
      float bright = pow(10.0, -0.235 * look.x);
      float quiver = 1.0 - 0.16 * (0.5 + 0.5 * sin(time * (0.6 + 1.9 * fract(look.y * 13.7)) + look.y * 90.0));
      rays = smoothstep(1.9, 0.2, look.x);
      float wide = (2.0 + 3.4 * sqrt(bright) + 34.0 * rays) * ratio;
      light = tint * bright * quiver * strength * 15.0;
      gl_PointSize = max(1.8, wide);
      // A star that is smaller than one pixel is weaker, and not smaller.
      light *= min(1.0, wide / 1.8);
    }
  `,
  fragmentShader: /* glsl */ `
    varying vec3 light;
    varying float rays;
    void main() {
      vec2 at = gl_PointCoord * 2.0 - 1.0;
      float far = dot(at, at);
      float shape = exp(-far * mix(4.5, 260.0, min(1.0, rays * 3.0)));
      if (rays > 0.0) {
        vec2 side = abs(at);
        shape += rays * (0.02 * exp(-far * 18.0) + 0.12 * (exp(-side.x * 70.0 - side.y * 5.5) + exp(-side.y * 70.0 - side.x * 5.5)) * smoothstep(1.0, 0.5, max(side.x, side.y)));
      }
      gl_FragColor = vec4(light * shape, 1.0);
    }
  `,
};

/** The colour of a star, from its measured colour index. Below zero is hot and blue, above one is cool and orange. */
export function starTint(index: number) {
  const heat = 4600 * (1 / (0.92 * index + 1.7) + 1 / (0.92 * index + 0.62));
  const t = Math.min(200, Math.max(20, heat / 100));
  const red = t <= 66 ? 255 : 329.7 * (t - 60) ** -0.1332;
  const green = t <= 66 ? 99.47 * Math.log(t) - 161.12 : 288.1 * (t - 60) ** -0.0755;
  const blue = t >= 66 ? 255 : t <= 19 ? 0 : 138.5 * Math.log(t - 10) - 305;
  const tint = new Color().setRGB(...([red, green, blue].map((one) => Math.min(1, Math.max(0, one / 255))) as [number, number, number]), "srgb");
  // The eye sees less colour in a star than there is. A little more looks right.
  return tint.lerp(new Color(1, 1, 1), 0.1);
}

type StarLook = { places: number[]; looks: number[]; tints: number[] };

function toGeometry({ places, looks, tints }: StarLook) {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  geometry.setAttribute("look", new BufferAttribute(new Float32Array(looks), 2));
  geometry.setAttribute("tint", new BufferAttribute(new Float32Array(tints), 3));
  return geometry;
}

/** Stars that are too weak for the naked eye. Nobody can check where they are, so chance decides. Most are in the Milky Way. */
function createWeakStars(count: number): StarLook {
  const [places, looks, tints] = [[], [], []] as number[][];
  for (let i = 0; i < count; i++) {
    const around = Math.random() * Math.PI * 2;
    const isInBand = i % 5 < 3;
    const up = isInBand ? Math.max(-1.4, Math.min(1.4, (Math.random() < 0.5 ? -1 : 1) * -Math.log(1 - Math.random()) * 0.16)) : Math.asin(Math.random() * 2 - 1);
    places.push(Math.cos(up) * Math.sin(around) * FAR, Math.sin(up) * FAR, Math.cos(up) * Math.cos(around) * FAR);
    looks.push(6.2 + 2.1 * Math.random() ** 0.6, Math.random());
    tints.push(...starTint(-0.1 + 1.5 * Math.random()).toArray());
  }
  return { places, looks, tints };
}

/** The 8,920 stars that people can see without a telescope, from the HYG catalogue: five small numbers for each. */
async function loadRealStars(): Promise<StarLook> {
  const answer = await fetch("/space/stars.bin");
  if (!answer.ok) throw new Error("No stars today");
  const numbers = new Int16Array(await answer.arrayBuffer());
  const [places, looks, tints] = [[], [], []] as number[][];
  for (let i = 0; i < numbers.length; i += 5) {
    places.push(...[0, 1, 2].map((j) => (numbers[i + j] / 32767) * FAR));
    looks.push(numbers[i + 3] / 100, (i * 0.618034) % 1);
    tints.push(...starTint(numbers[i + 4] / 100).toArray());
  }
  return { places, looks, tints };
}

type Settings = {
  /** Which part of the real sky we look at: how it is turned around x, y and z. */
  turn: [number, number, number];
  nebulas: Nebula[];
  /** How bright the Milky Way is. */
  milkyWay?: number;
  isWeak?: boolean;
  /** Something has arrived, so a still picture has to be drawn again. */
  onChange?: () => void;
};

/**
 * The sky around everything: the real Milky Way as the Gaia telescope measured it, the real bright
 * stars at their real places, and clouds of gas that are ours.
 */
export function createSky(renderer: WebGLRenderer, { turn, nebulas, milkyWay = 1, isWeak = false, onChange = () => {} }: Settings) {
  const root = new Group();
  const turned = new Matrix4().makeRotationFromEuler(new Euler(...turn));
  const uniforms = { time: { value: 0 }, ratio: { value: 1 }, strength: { value: 1 } };
  const starMaterial = new ShaderMaterial({ ...starShader, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending });

  let isGone = false;
  function addStars(look: StarLook) {
    const stars = new Points(toGeometry(look), starMaterial);
    stars.frustumCulled = false;
    stars.applyMatrix4(turned);
    stars.renderOrder = -90;
    root.add(stars);
  }
  addStars(createWeakStars(isWeak ? 5000 : isSmallScreen() ? 9000 : 17000));
  let hasStars = false;
  const settle = () => {
    hasStars = true;
    onChange();
  };
  loadRealStars().then((look) => !isGone && addStars(look)).catch(() => {}).finally(settle);

  const width = isWeak ? 768 : isSmallScreen() ? 1536 : 3072;
  const fill = <Kind>(read: (one: Nebula) => Kind) => Array.from({ length: most }, (_, i) => read(nebulas[i] ?? nebulas[0] ?? nebula("dust", [0, 1, 0], 0.001, 0)));
  const { target: gas, paintPart } = paintInParts(
    renderer,
    {
      width,
      height: width / 2,
      fragmentShader: gasPainter,
      uniforms: {
        clouds: { value: fill(({ at, size }) => [...new Vector3(...at).normalize().toArray(), size]).flat() },
        inner: { value: fill(({ inner }) => new Color(inner)) },
        middle: { value: fill(({ middle }) => new Color(middle)) },
        outer: { value: fill(({ outer }) => new Color(outer)) },
        more: { value: fill(({ seed, light = 1 }) => [seed, light]).flat() },
        count: { value: nebulas.length },
      },
      options: { type: HalfFloatType },
    },
    isWeak ? 2 : 24,
  );
  let isPainted = false;
  let hasMilkyWay = false;
  const band = loadMap("milky-way", () => {
    hasMilkyWay = true;
    onChange();
  });

  const domeUniforms: Record<string, IUniform> = {
    gas: { value: gas.texture },
    band: { value: band },
    toBand: { value: new Matrix3().setFromMatrix4(turned.clone().transpose()) },
    milkyWay: { value: milkyWay },
    strength: uniforms.strength,
    gasLight: { value: 0 },
  };
  const dome = new Mesh(
    new SphereGeometry(70, 48, 24),
    new ShaderMaterial({
      vertexShader: "varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: /* glsl */ `
        uniform sampler2D gas, band;
        uniform mat3 toBand;
        uniform float milkyWay, strength, gasLight;
        varying vec3 way;
        const float PI = 3.14159265;
        void main() {
          vec3 w = normalize(way), b = toBand * w;
          vec4 cloud = textureLod(gas, vec2(atan(w.x, w.z) / (2.0 * PI) + 0.5, asin(clamp(w.y, -1.0, 1.0)) / PI + 0.5), 0.0);
          vec3 river = textureLod(band, vec2(0.5 + atan(b.x, -b.z) / (2.0 * PI), asin(clamp(b.y, -1.0, 1.0)) / PI + 0.5), 0.0).rgb;
          // The picture is made for the eye. Our film needs more difference between dust and light.
          // Its colours are stronger than any eye sees them.
          river = mix(river, vec3(dot(river, vec3(0.3, 0.55, 0.15))), 0.38) * vec3(1.02, 0.96, 1.04);
          river = river * (0.5 + 0.7 * river) / (1.0 + 1.6 * max(river.r, river.b)) * milkyWay * 0.4;
          vec3 light = vec3(0.0011, 0.0016, 0.0031) + river * mix(1.0, cloud.a, gasLight) + cloud.rgb * gasLight;
          gl_FragColor = vec4(light * strength, 1.0);
        }
      `,
      uniforms: domeUniforms,
      side: BackSide,
      depthWrite: false,
      depthTest: false,
    }),
  );
  dome.renderOrder = -99;
  root.add(dome);

  return {
    root,
    uniforms,
    gas: gas.texture,
    /** The Milky Way, and how to turn a direction to find it there. */
    band: { map: band, turned: domeUniforms.toBand.value as Matrix3, strength: milkyWay },
    isReady: () => isPainted && hasStars && hasMilkyWay,
    /** Call it for every frame. The gas is painted in strips, and comes in softly when it is finished. */
    update(time: number, ratio: number, strength = 1) {
      uniforms.time.value = time;
      uniforms.ratio.value = ratio;
      uniforms.strength.value = strength;
      if (!isPainted) {
        isPainted = paintPart();
        if (isPainted) onChange();
      } else domeUniforms.gasLight.value = isWeak ? 1 : Math.min(1, domeUniforms.gasLight.value + 0.02);
    },
    /** Shows everything at once, for a picture that stands still. */
    finish() {
      while (!isPainted) isPainted = paintPart();
      domeUniforms.gasLight.value = 1;
    },
    dispose() {
      isGone = true;
      gas.dispose();
      band.dispose();
    },
  };
}
export type Sky = ReturnType<typeof createSky>;
