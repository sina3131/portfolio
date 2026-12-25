/**
 * The hand that shows how the space works, instead of a text that says it. It pulls the space to
 * the sides, then it goes to a shape and taps it. This file only knows the time table.
 */
export type HandStep = {
  /** 0 is gone, 1 is there. */
  strength: number;
  /** How far the hand pulls: -1 is left, 1 is right. */
  pull: number;
  /** The way to the shape: 0 is the start, 1 is on the shape. */
  arrived: number;
  isDown: boolean;
  /** True for the moment after the tap. */
  hasTapped: boolean;
};

export type Lessons = { drag: boolean; choose: boolean };

/** Goes softly from 0 to 1 between two moments. */
const between = (time: number, from: number, to: number) => {
  const share = Math.min(1, Math.max(0, (time - from) / (to - from)));
  return share * share * (3 - 2 * share);
};

const DRAG_TIME = 3.7;
const CHOOSE_TIME = 2.5;
const REST = 3.2;

/** How long one round takes, with the pause after it. */
export const roundTime = ({ drag, choose }: Lessons) => 0.6 + (drag ? DRAG_TIME : 0) + (choose ? CHOOSE_TIME : 0) + 0.5 + REST;

/** What the hand does this many seconds after the start of a round. It skips what the visitor already did. */
export function getHandStep(time: number, { drag, choose }: Lessons): HandStep {
  const tapStart = 0.6 + (drag ? DRAG_TIME : 0);
  const end = tapStart + (choose ? CHOOSE_TIME : 0);
  const pulling = drag ? time - 0.6 : 0;
  const tapping = choose ? time - tapStart : 0;
  return {
    strength: between(time, 0, 0.5) * (1 - between(time, end, end + 0.5)),
    pull: -between(pulling, 0.4, 1.4) + 2 * between(pulling, 1.5, 2.7) - between(pulling, 2.7, 3.4),
    arrived: between(tapping, 0, 1.1),
    isDown: (pulling > 0.25 && pulling < 3.45) || (tapping > 1.3 && tapping < 1.6),
    hasTapped: tapping > 1.45,
  };
}
