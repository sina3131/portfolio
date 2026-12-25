/** A number that follows its target softly: it speeds up, slows down and can change its mind on the way. */
export function createFollower(start: number, time: number) {
  let value = start;
  let speed = 0;
  return {
    target: start,
    get value() {
      return value;
    },
    /** Goes to a place at once. */
    jump(to: number) {
      this.target = value = to;
      speed = 0;
    },
    /** A spring without bounce. "time" is about how many seconds it needs. */
    move(seconds: number, faster = 1) {
      const pull = (2 / time) * faster;
      const step = pull * seconds;
      const rest = 1 / (1 + step + 0.48 * step * step + 0.235 * step * step * step);
      const distance = value - this.target;
      const change = (speed + pull * distance) * seconds;
      speed = (speed - pull * change) * rest;
      value = this.target + (distance + change) * rest;
    },
  };
}

/** The same direction as "angle", but as few turns as possible away from "from". */
export function nearestTurn(angle: number, from: number) {
  const full = Math.PI * 2;
  return from + ((((angle - from + Math.PI) % full) + full) % full) - Math.PI;
}
