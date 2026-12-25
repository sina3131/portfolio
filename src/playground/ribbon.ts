/**
 * The goal: a twisted ribbon without a beginning or an end, floating in the air.
 * If you follow its surface you come back on the other side (a Möbius strip).
 */
const LENGTH = 220;
const WIDTH = 9;
const HALF_WIDTH = 0.4;
/** Three half turns on the way around. */
const TWIST = 1.5;
const LEAN = 0.62;
const TILT = -0.22;

export type Piece = {
  /** Its place on the way around, as an angle. */
  around: number;
  /** Its place across the ribbon, from -1 to 1. */
  across: number;
  /** A random number from 0 to 1. */
  noise: number;
};

export function createRibbon(): Piece[] {
  return Array.from({ length: LENGTH * WIDTH }, (_, i) => ({
    around: (Math.floor(i / WIDTH) / LENGTH) * Math.PI * 2,
    across: ((i % WIDTH) / (WIDTH - 1)) * 2 - 1,
    noise: Math.random(),
  }));
}

/**
 * Where one piece is, seen from the front. The ribbon is about 1 in radius.
 * "near" goes from about -1 (at the back) to 1 (at the front).
 */
export function placePiece({ around, across }: Piece, clock: number, turn: number) {
  const angle = around * TWIST + clock * 0.00055;
  const side = across * HALF_WIDTH;
  const radius = 1 + side * Math.cos(angle) + 0.05 * Math.sin(around * 2 - clock * 0.0008);
  const [x, y, z] = [
    radius * Math.cos(around),
    side * Math.sin(angle) + 0.09 * Math.sin(around * 3 + clock * 0.0006),
    radius * Math.sin(around),
  ];
  // First around its own middle, then it leans towards us and a little to the side.
  const spin = turn + clock * 0.00022;
  const [spunX, spunZ] = [x * Math.cos(spin) + z * Math.sin(spin), z * Math.cos(spin) - x * Math.sin(spin)];
  const [leanY, near] = [y * Math.cos(LEAN) + spunZ * Math.sin(LEAN), spunZ * Math.cos(LEAN) - y * Math.sin(LEAN)];
  return {
    x: spunX * Math.cos(TILT) - leanY * Math.sin(TILT),
    y: spunX * Math.sin(TILT) + leanY * Math.cos(TILT),
    near,
  };
}

/** A thin slice of the ribbon, from one edge to the other. */
export type Slice = {
  corners: { x: number; y: number }[];
  near: number;
  /** How much light falls on it, from 0 to 1. */
  light: number;
  around: number;
};

/** The surface as slices, with the ones at the back first. */
export function sliceRibbon(clock: number, turn: number): Slice[] {
  const edge = (i: number, across: number) =>
    placePiece({ around: (i / LENGTH) * Math.PI * 2, across, noise: 0 }, clock, turn);
  const slices: Slice[] = [];
  let [low, high] = [edge(0, -1), edge(0, 1)];
  for (let i = 0; i < LENGTH; i++) {
    const [nextLow, nextHigh] = [edge(i + 1, -1), edge(i + 1, 1)];
    slices.push({
      corners: [low, high, nextHigh, nextLow],
      near: (low.near + high.near) / 2,
      light: lightOn(low, high, nextLow, nextHigh),
      around: (i / LENGTH) * Math.PI * 2,
    });
    [low, high] = [nextLow, nextHigh];
  }
  return slices.sort((one, other) => one.near - other.near);
}

type Corner = ReturnType<typeof placePiece>;

/**
 * A surface that faces the lamp is bright. The lamp hangs above us, a little to the left.
 * We measure in the middle, because the edges change places where the ribbon closes.
 */
function lightOn(a: Corner, b: Corner, c: Corner, d: Corner): number {
  const across = [b.x - a.x, b.y - a.y, b.near - a.near];
  const along = [c.x + d.x - a.x - b.x, c.y + d.y - a.y - b.y, c.near + d.near - a.near - b.near];
  const facing = [
    across[1] * along[2] - across[2] * along[1],
    across[2] * along[0] - across[0] * along[2],
    across[0] * along[1] - across[1] * along[0],
  ];
  const toLamp = facing[0] * -0.35 + facing[1] * -0.55 + facing[2] * 0.76;
  return Math.min(1, Math.abs(toLamp) / (Math.hypot(...facing) || 1));
}

/** All colours on the way through a list of colours, so that we don't mix them in every frame. */
export function createTones(colours: string[], count = 200): string[] {
  const stops = colours.map((hex) =>
    [1, 3, 5].map((i) => parseInt(hex.trim().slice(i, i + 2), 16)),
  );
  return Array.from({ length: count }, (_, i) => {
    const place = (i / (count - 1)) * (stops.length - 1);
    const first = Math.min(stops.length - 2, Math.floor(place));
    const [from, to] = [stops[first], stops[first + 1]];
    return `rgb(${from.map((part, j) => Math.round(part + (to[j] - part) * (place - first))).join(" ")})`;
  });
}

/** Takes the colour for a number from 0 to 1. */
export const pickTone = (tones: string[], share: number) =>
  tones[Math.round(Math.min(1, Math.max(0, share)) * (tones.length - 1))];
