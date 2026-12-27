import { BufferAttribute, BufferGeometry, CanvasTexture, Color, Group, LineSegments, ShaderMaterial, Sprite, SpriteMaterial, Vector3 } from "three";
import { FAR } from "@/universe/sky";

type Constellation = {
  name: string;
  /** The real stars: right ascension in hours, declination in degrees and magnitude (low is bright). */
  stars: [ascension: number, declination: number, magnitude: number][];
  /** Which stars a line connects. */
  lines: [number, number][];
};

/** Places from the Hipparcos star catalogue, rounded. */
export const constellations = {
  orion: {
    name: "Orion",
    stars: [
      [5.919, 7.407, 0.5], // Betelgeuse
      [5.419, 6.35, 1.64], // Bellatrix
      [5.533, -0.299, 2.23], // Mintaka
      [5.604, -1.202, 1.69], // Alnilam
      [5.679, -1.943, 1.77], // Alnitak
      [5.796, -9.67, 2.09], // Saiph
      [5.242, -8.202, 0.13], // Rigel
      [5.585, 9.934, 3.33], // Meissa
    ],
    lines: [[7, 0], [7, 1], [0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [5, 6]],
  },
  bigDipper: {
    name: "The Big Dipper",
    stars: [
      [11.062, 61.751, 1.79], // Dubhe
      [11.031, 56.382, 2.37], // Merak
      [11.897, 53.695, 2.44], // Phecda
      [12.257, 57.033, 3.31], // Megrez
      [12.9, 55.96, 1.77], // Alioth
      [13.399, 54.925, 2.27], // Mizar
      [13.792, 49.313, 1.86], // Alkaid
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  cassiopeia: {
    name: "Cassiopeia",
    stars: [
      [1.907, 63.67, 3.37], // Segin
      [1.43, 60.235, 2.68], // Ruchbah
      [0.945, 60.717, 2.47], // Navi
      [0.675, 56.537, 2.23], // Schedar
      [0.153, 59.15, 2.27], // Caph
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  cygnus: {
    name: "Cygnus",
    stars: [
      [20.69, 45.28, 1.25], // Deneb
      [20.37, 40.257, 2.2], // Sadr
      [19.512, 27.96, 3.08], // Albireo
      [20.77, 33.97, 2.46], // Aljanah
      [19.749, 45.131, 2.87], // Fawaris
    ],
    lines: [[0, 1], [1, 2], [3, 1], [1, 4]],
  },
  taurus: {
    name: "Taurus",
    stars: [
      [4.599, 16.509, 0.87], // Aldebaran
      [5.627, 21.143, 3.0], // Zeta Tauri
      [5.438, 28.608, 1.65], // Elnath
      [4.477, 15.871, 3.4], // Theta
      [4.33, 15.628, 3.65], // Gamma
      [4.382, 17.543, 3.77], // Delta
      [4.477, 19.18, 3.53], // Ain
      [4.011, 12.49, 3.4], // Lambda
    ],
    lines: [[0, 1], [0, 3], [3, 4], [4, 5], [5, 6], [6, 2], [4, 7]],
  },
  gemini: {
    name: "Gemini",
    stars: [
      [7.577, 31.888, 1.58], // Castor
      [7.755, 28.026, 1.16], // Pollux
      [7.335, 21.982, 3.5], // Wasat
      [7.068, 20.57, 4.0], // Mekbuda
      [6.629, 16.399, 1.93], // Alhena
      [6.732, 25.131, 3.06], // Mebsuta
      [6.383, 22.514, 2.87], // Tejat
      [7.186, 30.245, 4.4], // Tau
    ],
    lines: [[0, 5], [5, 6], [0, 7], [7, 1], [1, 2], [2, 3], [3, 4]],
  },
  canisMajor: {
    name: "Canis Major",
    stars: [
      [6.752, -16.716, -1.44], // Sirius
      [6.378, -17.956, 1.98], // Mirzam
      [7.14, -26.393, 1.83], // Wezen
      [6.977, -28.972, 1.5], // Adhara
      [7.402, -29.303, 2.45], // Aludra
      [7.063, -15.633, 4.1], // Muliphein
    ],
    lines: [[0, 1], [0, 2], [2, 3], [2, 4], [0, 5]],
  },
  scorpius: {
    name: "Scorpius",
    stars: [
      [16.49, -26.432, 1.06], // Antares
      [16.091, -19.805, 2.56], // Acrab
      [16.006, -22.622, 2.29], // Dschubba
      [15.981, -26.114, 2.89], // Fang
      [16.598, -28.216, 2.82], // Paikauhale
      [16.836, -34.293, 2.29], // Larawag
      [16.864, -38.047, 3.0], // Mu
      [16.91, -42.362, 3.62], // Zeta
      [17.202, -43.239, 3.32], // Eta
      [17.622, -42.998, 1.86], // Sargas
      [17.793, -40.127, 2.99], // Iota
      [17.708, -39.03, 2.39], // Girtab
      [17.56, -37.104, 1.62], // Shaula
    ],
    lines: [[1, 2], [2, 3], [2, 0], [0, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12]],
  },
  leo: {
    name: "Leo",
    stars: [
      [10.139, 11.967, 1.36], // Regulus
      [10.122, 16.763, 3.48], // Eta Leonis
      [10.333, 19.842, 2.01], // Algieba
      [10.278, 23.417, 3.43], // Adhafera
      [9.764, 23.774, 2.97], // Epsilon Leonis
      [11.235, 20.524, 2.56], // Zosma
      [11.818, 14.572, 2.14], // Denebola
      [11.237, 15.43, 3.33], // Chertan
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 0], [7, 5]],
  },
  lyra: {
    name: "Lyra",
    stars: [
      [18.616, 38.784, 0.03], // Vega
      [18.746, 37.605, 4.3], // Zeta Lyrae
      [18.835, 33.363, 3.52], // Sheliak
      [18.982, 32.69, 3.25], // Sulafat
      [18.908, 36.899, 4.22], // Delta Lyrae
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]],
  },
  crux: {
    name: "The Southern Cross",
    stars: [
      [12.443, -63.099, 0.77], // Acrux
      [12.519, -57.113, 1.59], // Gacrux
      [12.795, -59.689, 1.25], // Mimosa
      [12.252, -58.749, 2.79], // Imai
    ],
    lines: [[0, 1], [2, 3]],
  },
  aquila: {
    name: "Aquila",
    stars: [
      [19.846, 8.868, 0.76], // Altair
      [19.771, 10.613, 2.72], // Tarazed
      [19.922, 6.407, 3.71], // Alshain
      [19.425, 3.115, 3.36], // Delta Aquilae
      [19.09, 13.863, 2.99], // Okab
      [20.188, -0.821, 3.24], // Theta Aquilae
      [19.104, -4.883, 3.43], // Lambda Aquilae
    ],
    lines: [[1, 0], [0, 2], [0, 3], [3, 4], [3, 6], [2, 5]],
  },
} satisfies Record<string, Constellation>;

/**
 * Where a star is on our own sky. The catalogue counts from the axis of the Earth, and our sky from
 * the Milky Way: its middle is straight ahead, and its north pole is up.
 */
export function placeStar([ascension, declination]: readonly number[]) {
  const [around, up] = [(ascension * Math.PI) / 12, (declination * Math.PI) / 180];
  const [x, y, z] = [Math.cos(up) * Math.cos(around), Math.cos(up) * Math.sin(around), Math.sin(up)];
  return new Vector3(-0.49411 * x + 0.44483 * y - 0.74698 * z, -0.86767 * x - 0.19808 * y + 0.45598 * z, 0.05488 * x + 0.87344 * y + 0.48384 * z);
}

/** Thin lines between the real stars, and a small name beside them. */
export function createConstellations(font: string) {
  const group = new Group();
  const places: number[] = [];
  for (const { name, stars, lines } of Object.values(constellations)) {
    const ways = stars.map(placeStar);
    for (const [from, to] of lines) {
      // A small gap at both ends, so that the stars stand free.
      const ahead = ways[to].clone().sub(ways[from]).setLength(0.011);
      for (const end of [ways[from].clone().add(ahead), ways[to].clone().sub(ahead)]) places.push(...end.multiplyScalar(FAR).toArray());
    }
    group.add(createName(name, ways, font));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(new Float32Array(places), 3));
  const threads = new LineSegments(
    geometry,
    new ShaderMaterial({
      vertexShader: "void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform vec3 tint; void main() { gl_FragColor = vec4(tint, 0.34); }",
      uniforms: { tint: { value: new Color("#7fb4e6") } },
      transparent: true,
      depthWrite: false,
      depthTest: false,
    }),
  );
  threads.frustumCulled = false;
  threads.renderOrder = -85;
  group.add(threads);
  return group;
}

function createName(text: string, ways: Vector3[], font: string) {
  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d")!;
  pen.font = `400 30px ${font}`;
  sheet.width = Math.ceil(pen.measureText(text).width) + 8;
  sheet.height = 40;
  pen.font = `400 30px ${font}`;
  pen.fillStyle = "#a9cbef";
  pen.fillText(text, 4, 29);
  const name = new Sprite(new SpriteMaterial({ map: new CanvasTexture(sheet), transparent: true, opacity: 0.42, depthWrite: false, depthTest: false }));
  name.scale.set((sheet.width / 40) * 0.95, 0.95, 1);
  name.renderOrder = -84;
  const middle = ways.reduce((sum, way) => sum.add(way), new Vector3()).normalize();
  name.position.copy(middle).multiplyScalar(FAR);
  return name;
}
