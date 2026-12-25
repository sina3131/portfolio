/**
 * Where the sun and the moon really are. These are the short versions of the sums in "Astronomical
 * Algorithms" by Jean Meeus. The phase is right to about one percent.
 */
const DAY = 86_400_000;
const J2000 = Date.UTC(2000, 0, 1, 12);
const KM_IN_AU = 149_597_870.7;
const LIGHT_SPEED = 299_792.458;

const sin = (degrees: number) => Math.sin((degrees * Math.PI) / 180);
const cos = (degrees: number) => Math.cos((degrees * Math.PI) / 180);
const turn = (degrees: number) => ((degrees % 360) + 360) % 360;

function sunAt(date: Date) {
  const days = (date.getTime() - J2000) / DAY;
  /** How far the Earth has come on its way around, counted from the point closest to the sun. */
  const way = 357.529 + 0.98560028 * days;
  return {
    days,
    way,
    longitude: 280.459 + 0.98564736 * days + 1.915 * sin(way) + 0.02 * sin(2 * way),
    distance: (1.00014 - 0.01671 * cos(way) - 0.00014 * cos(2 * way)) * KM_IN_AU,
  };
}

/** How many seconds sunlight needs to reach the Earth at this moment. */
export const sunlightTime = (date: Date) => sunAt(date).distance / LIGHT_SPEED;

const phases = ["new moon", "waxing crescent", "first quarter", "waxing gibbous", "full moon", "waning gibbous", "last quarter", "waning crescent"];

export type Moon = {
  /** The angle between the sun and the moon in our sky. 0 is a new moon, and 180 is a full moon. */
  angle: number;
  /** How much of the side that we see is lit, from 0 to 1. */
  lit: number;
  phase: string;
  /** In kilometres, from the middle of the Earth. */
  distance: number;
};

export function moonAt(date: Date): Moon {
  const { days, way, longitude: sunLongitude } = sunAt(date);
  const mean = 218.316 + 13.176396 * days;
  const moonWay = 134.963 + 13.064993 * days;
  const apart = mean - (280.459 + 0.98564736 * days);
  const longitude =
    mean +
    6.289 * sin(moonWay) +
    1.274 * sin(2 * apart - moonWay) +
    0.658 * sin(2 * apart) +
    0.214 * sin(2 * moonWay) -
    0.186 * sin(way);
  const angle = turn(longitude - sunLongitude);
  return {
    angle,
    lit: (1 - cos(angle)) / 2,
    // A new, half or full moon is one moment. We give each of them about a day.
    phase: phases[[0, 90, 180, 270, 360].findIndex((exact) => Math.abs(angle - exact) < 7) * 2 % 8] ?? phases[Math.floor(angle / 90) * 2 + 1],
    distance: 385_001 - 20_905 * cos(moonWay) - 3_699 * cos(2 * apart - moonWay) - 2_956 * cos(2 * apart) - 570 * cos(2 * moonWay),
  };
}
