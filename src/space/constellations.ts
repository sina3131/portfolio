import { CanvasTexture, Color, Group, Sprite, SpriteMaterial, Vector3 } from "three";
import { FAR, type Star } from "./stars";

type Constellation = {
  name: string;
  /** The real stars: right ascension in hours, declination in degrees, magnitude (low is bright), and colour. */
  stars: [ascension: number, declination: number, magnitude: number, tint?: string][];
  /** Which stars a line connects. */
  lines: [number, number][];
};

const [BLUE, GOLD, RED] = ["#a9cbff", "#ffd9a0", "#ffab73"];

/** Places from the Hipparcos star catalogue, rounded. */
export const constellations = {
  orion: {
    name: "Orion",
    stars: [
      [5.919, 7.407, 0.5, RED], // Betelgeuse
      [5.419, 6.35, 1.64, BLUE], // Bellatrix
      [5.533, -0.299, 2.23, BLUE], // Mintaka
      [5.604, -1.202, 1.69, BLUE], // Alnilam
      [5.679, -1.943, 1.77, BLUE], // Alnitak
      [5.796, -9.67, 2.09, BLUE], // Saiph
      [5.242, -8.202, 0.13, BLUE], // Rigel
      [5.585, 9.934, 3.33, BLUE], // Meissa
    ],
    lines: [[7, 0], [7, 1], [0, 1], [0, 4], [1, 2], [2, 3], [3, 4], [4, 5], [2, 6], [5, 6]],
  },
  bigDipper: {
    name: "The Big Dipper",
    stars: [
      [11.062, 61.751, 1.79, GOLD], // Dubhe
      [11.031, 56.382, 2.37], // Merak
      [11.897, 53.695, 2.44], // Phecda
      [12.257, 57.033, 3.31], // Megrez
      [12.9, 55.96, 1.77], // Alioth
      [13.399, 54.925, 2.27], // Mizar
      [13.792, 49.313, 1.86, BLUE], // Alkaid
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 0], [3, 4], [4, 5], [5, 6]],
  },
  cassiopeia: {
    name: "Cassiopeia",
    stars: [
      [1.907, 63.67, 3.37, BLUE], // Segin
      [1.43, 60.235, 2.68], // Ruchbah
      [0.945, 60.717, 2.47, BLUE], // Navi
      [0.675, 56.537, 2.23, GOLD], // Schedar
      [0.153, 59.15, 2.27], // Caph
    ],
    lines: [[0, 1], [1, 2], [2, 3], [3, 4]],
  },
  cygnus: {
    name: "Cygnus",
    stars: [
      [20.69, 45.28, 1.25], // Deneb
      [20.37, 40.257, 2.2, GOLD], // Sadr
      [19.512, 27.96, 3.08, GOLD], // Albireo
      [20.77, 33.97, 2.46, GOLD], // Aljanah
      [19.749, 45.131, 2.87, BLUE], // Fawaris
    ],
    lines: [[0, 1], [1, 2], [3, 1], [1, 4]],
  },
} satisfies Record<string, Constellation>;

/**
 * Puts the stars on a flat map, as we see them from the ground: north is up, and east is left.
 * The numbers are how far they are from the middle, as angles.
 */
export function flatten({ stars }: Constellation) {
  const ways = stars.map(([ascension, declination]) => {
    const [around, up] = [(ascension * Math.PI) / 12, (declination * Math.PI) / 180];
    return new Vector3(Math.cos(up) * Math.cos(around), Math.cos(up) * Math.sin(around), Math.sin(up));
  });
  const middle = ways.reduce((sum, way) => sum.add(way), new Vector3()).normalize();
  const east = new Vector3(0, 0, 1).cross(middle).normalize();
  const north = middle.clone().cross(east);
  return ways.map((way) => ({ x: -way.dot(east) / way.dot(middle), y: way.dot(north) / way.dot(middle) }));
}

/** The stars, the dotted lines between them and the name. "size" 1 is the real size on the sky. */
export function createConstellation(constellation: Constellation, way: Vector3, size: number, lean: number, font: string) {
  const right = way.clone().cross(new Vector3(0, 1, 0)).normalize();
  const up = right.clone().cross(way);
  const flat = flatten(constellation);
  const [cos, sin] = [Math.cos(lean) * size * FAR, Math.sin(lean) * size * FAR];
  const place = (x: number, y: number) =>
    way.clone().multiplyScalar(FAR).addScaledVector(right, x * cos - y * sin).addScaledVector(up, x * sin + y * cos);

  const stars: Star[] = constellation.stars.map(([, , magnitude, tint = "#ffffff"], i) => ({
    place: place(flat[i].x, flat[i].y),
    // Two and a half magnitudes are ten times more light. On a screen, a softer rule looks better.
    size: 74 * 0.8 ** magnitude,
    tint: new Color(tint),
    hasCross: true,
  }));
  const thread = new Color("#7fe0a0").multiplyScalar(0.8);
  for (const [from, to] of constellation.lines) {
    const [a, b] = [flat[from], flat[to]];
    const length = Math.hypot(b.x - a.x, b.y - a.y) * size;
    const steps = Math.round(length / 0.0062);
    // A small gap at both ends, so that the stars stand free.
    for (let i = 3; i <= steps - 3; i++) {
      const share = i / steps;
      stars.push({ place: place(a.x + (b.x - a.x) * share, a.y + (b.y - a.y) * share), size: 3.2, tint: thread });
    }
  }

  const sheet = document.createElement("canvas");
  const pen = sheet.getContext("2d")!;
  pen.font = `400 30px ${font}`;
  sheet.width = Math.ceil(pen.measureText(constellation.name).width) + 8;
  sheet.height = 40;
  pen.font = `400 30px ${font}`;
  pen.fillStyle = "#b9f3cb";
  pen.fillText(constellation.name, 4, 29);
  const name = new Sprite(new SpriteMaterial({ map: new CanvasTexture(sheet), transparent: true, opacity: 0.62, depthWrite: false, depthTest: false }));
  name.scale.set((sheet.width / 40) * 1.15, 1.15, 1);
  name.renderOrder = -7;
  const lowest = Math.min(...stars.map((star) => star.place.clone().sub(way.clone().multiplyScalar(FAR)).dot(up)));
  name.position.copy(way).multiplyScalar(FAR).addScaledVector(up, lowest - 1.7);
  const group = new Group();
  group.add(name);
  return { stars, group };
}
