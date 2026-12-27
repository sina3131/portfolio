import type { PartName } from "./parts";
import type { Point } from "./shapes";

/** What each step of the mission adds to the ship. */
export const PARTS: { name: PartName; step: number }[] = [
  { name: "backbone", step: 1 },
  { name: "cabin", step: 1 },
  { name: "ring", step: 2 },
  { name: "brain", step: 3 },
  { name: "power", step: 3 },
  { name: "antenna", step: 4 },
  { name: "engines", step: 5 },
];
export const LAST_STEP = 6;

export type Place = "yard" | "flight" | "mars" | "alisina" | "robot" | "lost";
export type CrewName = "mira" | "vega" | "leila" | "alisina";
export type Doing = "waves" | "works" | "points" | "rests";

export type View = {
  place: Place;
  /** The step of the mission, or 7 when the whole ship is finished. 0 where there is no ship. */
  step: number;
  /** The hull is glass. */
  isOpen: boolean;
  /** Where the camera looks, from which angle, and how far away it is. */
  look: { at: Point; turn: number; tilt: number; far: number };
  /** How far the hull opens, seen from the nose. */
  cut?: number;
  crew: { who: CrewName; at: Point; turn: number; size?: number; doing: Doing }[];
  /** Where the planet hangs on the screen (from 0 to 1), and how wide it is, in degrees. */
  planet: { which: "earth" | "mars"; x: number; y: number; wide: number };
};

/** From the orbit where a satellite always stays over the same place, the Earth is this wide. */
const EARTH_WIDE = 17.4;

const outside: Omit<View, "step" | "isOpen">[] = [
  {
    place: "yard",
    look: { at: [1.6, 0.1, 0], turn: 0.62, tilt: 0.14, far: 21 },
    crew: [
      { who: "mira", at: [7.6, -1.35, 7.4], turn: 0.55, size: 0.95, doing: "waves" },
      { who: "vega", at: [2.4, 1.5, 1.2], turn: 1.1, doing: "points" },
    ],
    planet: { which: "earth", x: 0.52, y: 0.88, wide: EARTH_WIDE },
  },
  {
    place: "yard",
    look: { at: [1.8, 0, 0], turn: 0.95, tilt: 0.2, far: 19 },
    crew: [
      { who: "mira", at: [8.6, -2.2, 3.4], turn: 0.75, size: 0.9, doing: "works" },
      { who: "vega", at: [4.4, 2.0, 0.6], turn: 1.3, doing: "rests" },
    ],
    planet: { which: "earth", x: 0.95, y: 0.24, wide: EARTH_WIDE },
  },
  {
    place: "yard",
    look: { at: [-0.4, 0.2, 0], turn: 0.34, tilt: 0.1, far: 24 },
    crew: [
      { who: "leila", at: [4.4, -1.9, 9.2], turn: 0.2, size: 0.99, doing: "works" },
      { who: "mira", at: [-2.9, -1.6, 2.2], turn: -0.9, doing: "points" },
    ],
    planet: { which: "earth", x: 0.9, y: 0.86, wide: EARTH_WIDE },
  },
  {
    place: "yard",
    look: { at: [2.2, 0.8, 0], turn: 0.72, tilt: -0.06, far: 18 },
    crew: [
      { who: "mira", at: [7.0, -1.3, 6.2], turn: 0.5, size: 0.9, doing: "works" },
      { who: "leila", at: [3.4, 2.3, 0.9], turn: 0.4, doing: "works" },
    ],
    planet: { which: "earth", x: 0.5, y: 0.14, wide: EARTH_WIDE },
  },
  {
    place: "yard",
    look: { at: [-1.6, 0, 0], turn: -0.62, tilt: 0.16, far: 25 },
    crew: [
      { who: "vega", at: [-4.6, -2.6, 8.6], turn: -0.45, size: 0.95, doing: "waves" },
      { who: "mira", at: [-1.4, 1.7, 1.6], turn: -1.6, doing: "works" },
    ],
    planet: { which: "earth", x: 0.92, y: 0.82, wide: EARTH_WIDE },
  },
  {
    place: "mars",
    look: { at: [0.4, 0, 0], turn: 0.86, tilt: 0.26, far: 25 },
    crew: [{ who: "vega", at: [8.6, -1.9, 6.4], turn: 0.8, size: 0.95, doing: "points" }],
    planet: { which: "mars", x: 0.9, y: 0.8, wide: 42 },
  },
];

/** Under the hull, the camera is closer to the part that the step is about. */
const inside: Partial<View>[] = [
  { look: { at: [4.0, 0, 0], turn: 0.66, tilt: 0.12, far: 10.5 }, cut: 2.9, crew: [{ who: "mira", at: [4.42, -0.42, 0.42], turn: 0.5, size: 0.4, doing: "waves" }] },
  { look: { at: [1.5, 0, 0], turn: 0.86, tilt: 0.14, far: 13 }, cut: 0.7, crew: [] },
  { look: { at: [1.3, 0.6, 0], turn: 0.56, tilt: 0.16, far: 18 }, cut: -1.05, crew: [] },
  { look: { at: [1.4, 0.5, 0], turn: 0.7, tilt: 0.12, far: 13.5 }, cut: -1.05, crew: [] },
  { look: { at: [-1.8, 0, 0], turn: -0.5, tilt: 0.14, far: 20 }, cut: -2.9, crew: [{ who: "vega", at: [-3.0, -2.35, 5.4], turn: -0.5, size: 0.6, doing: "rests" }] },
  { look: { at: [0.2, 0, 0], turn: 0.74, tilt: 0.2, far: 22 }, cut: -2.9, crew: [] },
];

const report: View = {
  place: "flight",
  step: LAST_STEP + 1,
  isOpen: false,
  look: { at: [0, 0, 0], turn: 0.98, tilt: 0.16, far: 21 },
  crew: [],
  planet: { which: "mars", x: 0.93, y: 0.2, wide: 9 },
};
const alisina: View = {
  place: "alisina",
  step: 0,
  isOpen: false,
  look: { at: [0, 0.28, 0], turn: 0, tilt: 0.02, far: 4.3 },
  crew: [{ who: "alisina", at: [0, -1.15, 0], turn: 0.12, size: 1, doing: "waves" }],
  planet: { which: "earth", x: 0.92, y: 0.8, wide: EARTH_WIDE },
};
const robot: View = {
  place: "robot",
  step: 0,
  isOpen: false,
  look: { at: [-0.35, 0.14, 0], turn: 0.1, tilt: 0.05, far: 5.6 },
  crew: [],
  planet: { which: "earth", x: 0.95, y: 0.92, wide: EARTH_WIDE },
};
const lost: View = { ...alisina, place: "lost", look: { ...alisina.look, at: [0, 0, 0], far: 8.5 }, crew: [{ who: "alisina", at: [0, -1, 0], turn: 0, size: 1, doing: "rests" }], planet: { which: "earth", x: 0.5, y: 0.2, wide: 2 } };

/** What the 3D world shows at an address. An address that does not exist shows an astronaut who is lost. */
export function getView(pathname: string): View {
  if (pathname === "/ask") return alisina;
  if (pathname === "/mission/report") return report;
  if (pathname === "/linkedin-assist" || pathname === "/testing") return robot;
  if (pathname === "/built") return { ...report, isOpen: true, cut: -2.9 };
  if (pathname === "/linkedin-assist/underneath") return { ...robot, isOpen: true, cut: -9, look: { at: [0, -0.02, 0], turn: 0.16, tilt: 0.06, far: 4.4 } };
  const [, number, isUnder] = pathname.match(/^\/mission\/([1-6])(\/underneath)?$/) ?? [];
  if (!number) return lost;
  const step = Number(number);
  const view: View = { ...outside[step - 1], step, isOpen: false };
  return isUnder ? { ...view, ...inside[step - 1], isOpen: true } : view;
}
