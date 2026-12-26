import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  type IUniform,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  PlaneGeometry,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector4,
} from "three";

/** Chance that gives the same result every time, so that the ship looks the same on every visit. */
export function createLuck(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

function draw(size: number, paint: (pen: CanvasRenderingContext2D, size: number, luck: () => number) => void, isColour = false) {
  const sheet = document.createElement("canvas");
  sheet.width = sheet.height = size;
  paint(sheet.getContext("2d")!, size, createLuck(size + 7));
  const texture = new CanvasTexture(sheet);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  if (isColour) texture.colorSpace = SRGBColorSpace;
  return texture;
}

const grey = (light: number, alpha = 1) => `rgba(${light}, ${light}, ${light}, ${alpha})`;

/** Plates of different sizes: x, y, width and height, as parts of the sheet. */
const PLATES = [
  [0, 0, 0.5, 0.25], [0.5, 0, 0.25, 0.25], [0.75, 0, 0.25, 0.5], [0, 0.25, 0.25, 0.5], [0.25, 0.25, 0.5, 0.25], [0.25, 0.5, 0.25, 0.25],
  [0.5, 0.5, 0.5, 0.25], [0, 0.75, 0.375, 0.25], [0.375, 0.75, 0.25, 0.25], [0.625, 0.75, 0.375, 0.25],
];

/** The colour of the hull: plates with a little different white, dirt that follows the seams, and small service text. */
const plateColours = () =>
  draw(512, (pen, size, luck) => {
    pen.fillStyle = grey(236);
    pen.fillRect(0, 0, size, size);
    for (const [x, y, wide, tall] of PLATES) {
      pen.fillStyle = grey(218 + luck() * 37);
      pen.fillRect(x * size, y * size, wide * size, tall * size);
      const dirt = pen.createLinearGradient(0, y * size, 0, (y + tall) * size);
      dirt.addColorStop(0, "rgba(70, 74, 70, 0.22)");
      dirt.addColorStop(0.12, "rgba(70, 74, 70, 0)");
      pen.fillStyle = dirt;
      pen.fillRect(x * size, y * size, wide * size, tall * size);
      if (luck() > 0.45) {
        pen.fillStyle = "rgba(40, 46, 44, 0.75)";
        pen.font = "500 9px monospace";
        pen.fillText(["NO STEP", "VENT 3", "PANEL " + Math.floor(luck() * 90), "LIFT HERE", "O2", "GND"][Math.floor(luck() * 6)], x * size + 12, (y + tall) * size - 12);
      }
    }
    for (let i = 0; i < 160; i++) {
      pen.fillStyle = grey(120, 0.05 + luck() * 0.07);
      pen.fillRect(luck() * size, luck() * size, 1 + luck() * 2, luck() * 40);
    }
  }, true);

/** The seams between the plates and their rivets, as height. */
const plateHeights = () =>
  draw(512, (pen, size) => {
    pen.fillStyle = grey(200);
    pen.fillRect(0, 0, size, size);
    for (const [x, y, wide, tall] of PLATES) {
      pen.strokeStyle = grey(40);
      pen.lineWidth = 3;
      pen.strokeRect(x * size, y * size, wide * size, tall * size);
      pen.fillStyle = grey(255);
      for (let i = 14; i < wide * size - 6; i += 22) for (const edge of [9, tall * size - 9]) dot(pen, x * size + i, y * size + edge, 2);
      for (let i = 24; i < tall * size - 12; i += 22) for (const edge of [9, wide * size - 9]) dot(pen, x * size + edge, y * size + i, 2);
    }
  });

function dot(pen: CanvasRenderingContext2D, x: number, y: number, radius: number) {
  pen.beginPath();
  pen.arc(x, y, radius, 0, 7);
  pen.fill();
}

/** Foil that somebody has wrapped by hand: hundreds of flat folds. */
const folds = () =>
  draw(512, (pen, size, luck) => {
    pen.fillStyle = grey(128);
    pen.fillRect(0, 0, size, size);
    for (let i = 0; i < 520; i++) {
      const [x, y, far] = [luck() * size, luck() * size, 14 + luck() * 60];
      const shade = pen.createLinearGradient(x, y, x + (luck() - 0.5) * far * 2, y + (luck() - 0.5) * far * 2);
      shade.addColorStop(0, grey(60 + luck() * 190, 0.75));
      shade.addColorStop(1, grey(60 + luck() * 190, 0));
      pen.fillStyle = shade;
      // Every fold is there more than once, so that the sheet has no edge.
      for (const right of [-size, 0, size]) {
        for (const down of [-size, 0, size]) {
          if (Math.abs(x + right - size / 2) > size || Math.abs(y + down - size / 2) > size) continue;
          pen.save();
          pen.translate(right, down);
          pen.beginPath();
          const corners = 3 + Math.floor((i * 7) % 3);
          for (let j = 0; j < corners; j++) pen.lineTo(x + Math.cos((j / corners) * 6.28 + i) * far, y + Math.sin((j / corners) * 6.28 + i) * far * 0.7);
          pen.fill();
          pen.restore();
        }
      }
    }
  });

/** Woven cloth with a grid of seams. */
const weave = () =>
  draw(256, (pen, size, luck) => {
    pen.fillStyle = grey(150);
    pen.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += 4) {
      for (let y = 0; y < size; y += 4) {
        pen.fillStyle = grey((x / 4 + y / 4) % 2 ? 135 + luck() * 30 : 165 + luck() * 40);
        pen.fillRect(x, y, 4, 4);
      }
    }
    for (let i = 0; i < 26; i++) {
      const [x, y] = [luck() * size, luck() * size];
      const crease = pen.createRadialGradient(x, y, 0, x, y, 34);
      crease.addColorStop(0, grey(luck() > 0.5 ? 235 : 60, 0.35));
      crease.addColorStop(1, grey(128, 0));
      pen.fillStyle = crease;
      pen.fillRect(0, 0, size, size);
    }
  });

/** Solar cells: dark blue squares with cut corners, between thin silver wires. */
const cells = () =>
  draw(512, (pen, size, luck) => {
    pen.fillStyle = "#b9c4cc";
    pen.fillRect(0, 0, size, size);
    const step = size / 4;
    for (let x = 0; x < 4; x++) {
      for (let y = 0; y < 4; y++) {
        const shade = pen.createLinearGradient(x * step, y * step, (x + 1) * step, (y + 1) * step);
        const blue = 60 + luck() * 26;
        shade.addColorStop(0, `rgb(10, 20, ${blue})`);
        shade.addColorStop(1, `rgb(22, 44, ${blue + 42})`);
        pen.fillStyle = shade;
        const [a, b, c] = [4, step - 4, 18];
        pen.beginPath();
        for (const [i, j] of [[a + c, a], [b - c, a], [b, a + c], [b, b - c], [b - c, b], [a + c, b], [a, b - c], [a, a + c]]) pen.lineTo(x * step + i, y * step + j);
        pen.fill();
        pen.fillStyle = "rgba(190, 205, 220, 0.55)";
        for (let i = 1; i < 12; i++) pen.fillRect(x * step + 5, y * step + (i * step) / 12, step - 10, 0.8);
        for (const i of [0.33, 0.66]) pen.fillRect(x * step + i * step, y * step + 4, 2.4, step - 8);
      }
    }
  }, true);

/** A word or a picture on a see-through sheet. */
export function createSign(wide: number, tall: number, paint: (pen: CanvasRenderingContext2D, wide: number, tall: number) => void) {
  const sheet = document.createElement("canvas");
  sheet.width = wide;
  sheet.height = tall;
  paint(sheet.getContext("2d")!, wide, tall);
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  return new MeshStandardMaterial({ map: texture, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 });
}

/** Green light that shows a plan or the inside. */
export const PLAN = "#7fe0a0";

const plan = {
  vertexShader: /* glsl */ `
    uniform vec4 cut;
    varying float side;
    varying vec3 toUs, away;
    void main() {
      vec4 world = modelMatrix * vec4(position, 1.0);
      side = dot(world.xyz, cut.xyz) + cut.w;
      #ifdef IS_LINE
        away = toUs = vec3(0.0);
      #else
        away = normalize(mat3(modelMatrix) * normal);
        toUs = normalize(cameraPosition - world.xyz);
      #endif
      gl_Position = projectionMatrix * viewMatrix * world;
    }
  `,
  fragmentShader: /* glsl */ `
    uniform vec3 colour;
    uniform float ghost, glow;
    varying float side;
    varying vec3 toUs, away;
    void main() {
      float shown = max(ghost, step(0.0, side));
      if (shown < 0.01) discard;
      #ifdef IS_LINE
        float light = 0.42;
      #else
        float edge = 1.0 - abs(dot(normalize(away), normalize(toUs)));
        float light = 0.022 + 0.34 * edge * edge * edge;
      #endif
      // The cut itself is a bright line that runs over the ship.
      light += 0.8 * exp(-abs(side) * 14.0) * step(0.0, side);
      gl_FragColor = vec4(colour, light * shown * glow);
    }
  `,
};

/** All materials of one 3D world. They share the cut that opens the hull. */
export function createPaints() {
  /** Everything on the far side of this plane turns into glass: its direction, and how far away it is. */
  const cut: IUniform<Vector4> = { value: new Vector4(1, 0, 0, -999) };
  const made: { dispose: () => void }[] = [];
  const keep = <Thing extends { dispose: () => void }>(thing: Thing) => {
    made.push(thing);
    return thing;
  };

  /** Lets the hull end at the cut, with a glowing edge. */
  function open<Kind extends Material>(material: Kind): Kind {
    material.onBeforeCompile = (shader) => {
      shader.uniforms.cut = cut;
      shader.vertexShader = `uniform vec4 cut;\nvarying float cutSide;\n${shader.vertexShader}`.replace(
        "#include <project_vertex>",
        "#include <project_vertex>\ncutSide = dot((modelMatrix * vec4(transformed, 1.0)).xyz, cut.xyz) + cut.w;",
      );
      shader.fragmentShader = `varying float cutSide;\n${shader.fragmentShader}`
        .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\nif (cutSide > 0.0) discard;")
        .replace("#include <opaque_fragment>", "#include <opaque_fragment>\ngl_FragColor.rgb += vec3(0.35, 1.0, 0.55) * exp(cutSide * 16.0) * 1.5;");
    };
    material.customProgramCacheKey = () => "open";
    return material;
  }

  const [plates, heights, foil, cloth, solar] = [plateColours(), plateHeights(), folds(), weave(), cells()].map(keep);
  cloth.repeat.set(5, 5);
  const hull = (settings: MeshStandardMaterialParameters) => open(keep(new MeshStandardMaterial(settings)));
  const plated = { map: plates, bumpMap: heights, bumpScale: 1.2 };
  const light = (colour: string, strength: number) => keep(new MeshStandardMaterial({ color: "#000", emissive: colour, emissiveIntensity: strength }));

  const paints = {
    white: hull({ ...plated, color: "#e9eeeb", roughness: 0.52, metalness: 0.08 }),
    grey: hull({ ...plated, color: "#8d9794", roughness: 0.5, metalness: 0.35 }),
    dark: hull({ ...plated, color: "#2b3335", roughness: 0.55, metalness: 0.4 }),
    green: hull({ ...plated, color: "#1f7a52", roughness: 0.45, metalness: 0.1 }),
    steel: hull({ color: "#c3cbcd", roughness: 0.28, metalness: 0.95 }),
    black: hull({ color: "#0d1112", roughness: 0.6, metalness: 0.2 }),
    gold: hull({ color: "#e8a93c", roughness: 0.3, metalness: 1, bumpMap: foil, bumpScale: 2.6 }),
    silver: hull({ color: "#dfe6e8", roughness: 0.3, metalness: 1, bumpMap: foil, bumpScale: 2.2 }),
    copper: open(keep(new MeshStandardMaterial({ color: "#a8623a", roughness: 0.34, metalness: 1, side: DoubleSide }))),
    solar: open(keep(new MeshPhysicalMaterial({ map: solar, roughness: 0.24, metalness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 }))),
    glass: open(keep(new MeshPhysicalMaterial({ color: "#071016", roughness: 0.06, metalness: 0.6, clearcoat: 1 }))),
    yellow: hull({ color: "#d99a1c", roughness: 0.5, metalness: 0.1 }),
    // These are inside, so the cut does not touch them.
    warm: light("#ffb45e", 1.5),
    mint: light("#5dffa0", 1.5),
    red: light("#ff2338", 2),
    bright: light("#f4fbff", 4),
    wire: light("#2f9d68", 0.9),
    room: keep(new MeshStandardMaterial({ color: "#cfd8d2", roughness: 0.8 })),
    rack: keep(new MeshStandardMaterial({ color: "#1a2322", roughness: 0.5, metalness: 0.5 })),
  };

  /** Clothes: every person has a colour of their own. */
  const suit = (colour: string) => keep(new MeshStandardMaterial({ color: colour, roughness: 0.86, bumpMap: cloth, bumpScale: 1.1 }));
  const visor = keep(new MeshPhysicalMaterial({ color: "#f0b145", roughness: 0.07, metalness: 1, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2 }));

  /** Lines and glass of light: what is only planned, or what the cut has opened. */
  function createPlan() {
    const ghost = { value: 0 };
    const glow = { value: 1 };
    const uniforms = { cut, ghost, glow, colour: { value: new Color(PLAN) } };
    const settings = { ...plan, uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: DoubleSide };
    return {
      ghost,
      glow,
      colour: uniforms.colour.value,
      faces: keep(new ShaderMaterial(settings)),
      lines: keep(new ShaderMaterial({ ...settings, defines: { IS_LINE: "" } })),
    };
  }

  /** A word made of light, this tall. The hull does not hide it when it is open. */
  function createWord(text: string, tall: number) {
    const sheet = document.createElement("canvas");
    const pen = sheet.getContext("2d")!;
    const font = "600 44px 'Geist', Arial, sans-serif";
    pen.font = font;
    sheet.width = Math.ceil(pen.measureText(text).width) + 16;
    sheet.height = 56;
    pen.font = font;
    pen.fillStyle = "#e6fff0";
    pen.textBaseline = "middle";
    pen.fillText(text, 8, 30);
    const picture = keep(new CanvasTexture(sheet));
    picture.colorSpace = SRGBColorSpace;
    const word = new Mesh(new PlaneGeometry((sheet.width / 56) * tall, tall), keep(new MeshBasicMaterial({ map: picture, transparent: true, toneMapped: false })));
    word.renderOrder = 14;
    return word;
  }

  return { ...paints, createWord, visor, suit, sign: (...sign: Parameters<typeof createSign>) => open(keep(createSign(...sign))), createPlan, cut, dispose: () => made.forEach((one) => one.dispose()) };
}

export type Paints = ReturnType<typeof createPaints>;
