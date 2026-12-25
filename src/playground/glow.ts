/** Something that shines for a moment, like when a dot arrives. */
type Flash = { start: number; strength: number };

const START_TIME = 2600;
const BEAT_TIME = 3400;
const FLASH_TIME = 1100;
/** The shortest time between two flashes, also when somebody clicks very fast. */
const FLASH_PAUSE = 400;

const bump = (time: number, middle: number, width: number) =>
  Math.exp(-(((time - middle) / width) ** 2));

/**
 * The light of a lamp that wakes up, from 0 to 1: two short blinks, and then it stays on.
 * Never more than three blinks in a second, because that can be dangerous for some people.
 */
export function startLight(clock: number): number {
  if (clock >= START_TIME) return 1;
  const stays = Math.max(0, (clock - 1500) / (START_TIME - 1500));
  return Math.min(1, 0.7 * bump(clock, 450, 130) + 0.9 * bump(clock, 1000, 150) + stays * stays * (3 - 2 * stays));
}

/** Two soft beats and a rest, like a heart. */
export function beat(clock: number): number {
  const time = clock % BEAT_TIME;
  return bump(time, 700, 230) + 0.6 * bump(time, 1300, 300);
}

/** How strongly the ribbon shines right now. It gets stronger when the visitor comes closer. */
export function createGlow() {
  let closeness = 0;
  let flashes: Flash[] = [];

  return {
    flash(clock: number, strength: number) {
      const last = flashes.at(-1);
      if (last && clock - last.start < FLASH_PAUSE) return;
      flashes.push({ start: clock, strength });
    },
    /** "target" is how close the visitor's hand is, from 0 to 1. The light follows softly. */
    move(clock: number, milliseconds: number, target: number) {
      closeness += (target - closeness) * (1 - Math.exp(-milliseconds / 180));
      flashes = flashes.filter(({ start }) => clock - start < FLASH_TIME);
    },
    /** From 0 (dark) to 1 (as bright as it gets). */
    strengthAt(clock: number): number {
      const flash = flashes.reduce((most, { start, strength }) => {
        const share = (clock - start) / FLASH_TIME;
        return Math.max(most, strength * Math.min(1, share * 9) * (1 - share) ** 2);
      }, 0);
      return startLight(clock) * Math.min(1, 0.22 + 0.33 * beat(clock) + 0.55 * closeness + flash);
    },
  };
}
