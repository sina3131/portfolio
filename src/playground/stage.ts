/** How far we look down on the landscape: 0 is from the side, and 1.57 is from straight above. */
const PITCH = 0.76;
/** How much higher the hills look than they are. */
const RISE = 0.7;
const DISTANCE = 3.6;
/** Where the middle of the landscape stands in its box, and how much of the box it fills. */
const MIDDLE = { x: 0.52, y: 0.56 };
const SIZE = { width: 0.78, height: 1.16, zoom: 1.62 };

export type Box = { left: number; top: number; width: number; height: number };

/** From a place on the map to a place in the box on the screen. */
export function toStage({ width, height }: Pick<Box, "width" | "height">, turn: number, x: number, y: number, up: number) {
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const across = x * cos - y * sin;
  const away = x * sin + y * cos;
  const depth = DISTANCE + away * Math.cos(PITCH) - up * RISE * Math.sin(PITCH);
  const zoom = (Math.min(width * SIZE.width, height * SIZE.height) * SIZE.zoom) / depth;
  return {
    x: width * MIDDLE.x + across * zoom,
    y: height * MIDDLE.y - (away * Math.sin(PITCH) + up * RISE * Math.cos(PITCH)) * zoom,
    zoom,
  };
}

const number = (value: number) => value.toFixed(5);

/** The same sum as above, for the graphics card. Both pictures must fit on top of each other. */
export const STAGE = /* glsl */ `
  uniform vec4 box;
  uniform vec2 screen;
  uniform float turn;

  /** Turns something the way the landscape is turned: across, away and up, as we see it. */
  vec3 toUs(vec3 p) {
    float across = p.x * cos(turn) - p.y * sin(turn), away = p.x * sin(turn) + p.y * cos(turn), up = p.z * ${number(RISE)};
    return vec3(across, away * ${number(Math.sin(PITCH))} + up * ${number(Math.cos(PITCH))}, up * ${number(Math.sin(PITCH))} - away * ${number(Math.cos(PITCH))});
  }

  /** "zoom" is how many pixels a length of 1 is there. */
  vec4 onStage(vec3 p, out float zoom) {
    vec3 seen = toUs(p);
    float depth = ${number(DISTANCE)} - seen.z;
    zoom = min(box.z * ${number(SIZE.width)}, box.w * ${number(SIZE.height)}) * ${number(SIZE.zoom)} / depth;
    vec2 at = box.xy + vec2(box.z * ${number(MIDDLE.x)} + seen.x * zoom, box.w * ${number(MIDDLE.y)} - seen.y * zoom);
    return vec4(at.x / screen.x * 2.0 - 1.0, 1.0 - at.y / screen.y * 2.0, depth / 4.0 - 1.0, 1.0);
  }
`;
