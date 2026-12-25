/**
 * The goal: a twisted ribbon without a beginning or an end, floating in the air.
 * If you follow its surface you come back on the other side (a Möbius strip).
 */
const LENGTH = 190;
const WIDTH = 11;
const HALF_WIDTH = 0.38;
const HALF_THICKNESS = 0.105;
/** Three half turns on the way around. */
const TWIST = 1.5;
const LEAN = 0.62;
const TILT = -0.22;
/** The surface is made of flat pieces: this many around, and this many for each round edge. */
const PARTS = 124;
const EDGE_PARTS = 8;

type Place = { x: number; y: number; near: number };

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

/** Turns something in the air to how we see it: first around its own middle, then it leans. */
function turnToUs(x: number, y: number, z: number, spin: number): Place {
  const spunX = x * Math.cos(spin) + z * Math.sin(spin);
  const spunZ = z * Math.cos(spin) - x * Math.sin(spin);
  const leanY = y * Math.cos(LEAN) + spunZ * Math.sin(LEAN);
  return {
    x: spunX * Math.cos(TILT) - leanY * Math.sin(TILT),
    y: spunX * Math.sin(TILT) + leanY * Math.cos(TILT),
    near: spunZ * Math.cos(LEAN) - y * Math.sin(LEAN),
  };
}

/** One place on the way around: its middle, and which way is "wide" and which way is "thick". */
function cutAt(around: number, clock: number, turn: number) {
  const angle = around * TWIST + clock * 0.00055;
  const spin = turn + clock * 0.00022;
  const radius = 1 + 0.05 * Math.sin(around * 2 - clock * 0.0008);
  const up = 0.09 * Math.sin(around * 3 + clock * 0.0006);
  const [sin, cos] = [Math.sin(angle), Math.cos(angle)];
  const [outX, outZ] = [Math.cos(around), Math.sin(around)];
  return {
    middle: turnToUs(radius * outX, up, radius * outZ, spin),
    wide: turnToUs(cos * outX, sin, cos * outZ, spin),
    thick: turnToUs(-sin * outX, cos, -sin * outZ, spin),
  };
}

type Cut = ReturnType<typeof cutAt>;

const mix = ({ wide, thick }: Cut, a: number, b: number): Place => ({
  x: wide.x * a + thick.x * b,
  y: wide.y * a + thick.y * b,
  near: wide.near * a + thick.near * b,
});

function placeOn(cut: Cut, a: number, b: number): Place {
  const { x, y, near } = mix(cut, a, b);
  return { x: cut.middle.x + x, y: cut.middle.y + y, near: cut.middle.near + near };
}

/**
 * Where one piece is, seen from the front. The ribbon is about 1 in radius.
 * "near" goes from about -1 (at the back) to 1 (at the front).
 */
export function placePiece({ around, across }: Piece, clock: number, turn: number): Place {
  return placeOn(cutAt(around, clock, turn), across * HALF_WIDTH, 0);
}

/** The outline if you cut the ribbon: two flat sides, and a half circle at each edge. */
const outline = [1, -1].flatMap((side) =>
  Array.from({ length: EDGE_PARTS + 1 }, (_, i) => {
    const angle = (i / EDGE_PARTS - 0.5) * Math.PI;
    return {
      a: side * (HALF_WIDTH - HALF_THICKNESS + Math.cos(angle) * HALF_THICKNESS),
      b: side * Math.sin(angle) * HALF_THICKNESS,
    };
  }),
);

/** The flat pieces between the corners of the outline, and which way each one faces. */
const sides = outline.map((from, i) => {
  const to = outline[(i + 1) % outline.length];
  const length = Math.hypot(to.a - from.a, to.b - from.b);
  return { from, to, outA: (to.b - from.b) / length, outB: (from.a - to.a) / length };
});

/** A small flat piece of the surface. */
export type Tile = {
  corners: { x: number; y: number }[];
  near: number;
  /** How much light falls on it, from 0 to 1. */
  light: number;
  around: number;
};

/** All pieces of the surface that face us, with the ones at the back first. */
export function tileRibbon(clock: number, turn: number): Tile[] {
  const tiles: Tile[] = [];
  const cutNumber = (i: number) => cutAt((i / PARTS) * Math.PI * 2, clock, turn);
  let cut = cutNumber(0);
  for (let i = 0; i < PARTS; i++) {
    const next = cutNumber(i + 1);
    for (const { from, to, outA, outB } of sides) {
      const facing = mix(cut, outA, outB);
      const nextFacing = mix(next, outA, outB);
      // What faces away from us is hidden behind the rest.
      if (facing.near < 0 && nextFacing.near < 0) continue;
      const corners = [
        placeOn(cut, from.a, from.b),
        placeOn(cut, to.a, to.b),
        placeOn(next, to.a, to.b),
        placeOn(next, from.a, from.b),
      ];
      tiles.push({
        corners,
        near: corners.reduce((sum, { near }) => sum + near, 0) / 4,
        light: (lightOn(facing) + lightOn(nextFacing)) / 2,
        around: (i / PARTS) * Math.PI * 2,
      });
    }
    cut = next;
  }
  return tiles.sort((one, other) => one.near - other.near);
}

/** A surface that faces the lamp is bright. The lamp hangs above us, a little to the left. */
function lightOn({ x, y, near }: Place): number {
  const toLamp = x * -0.35 + y * -0.55 + near * 0.76;
  return (0.5 + 0.5 * toLamp) ** 1.35;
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
