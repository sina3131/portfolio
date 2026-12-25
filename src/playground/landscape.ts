/** The settings that a visitor can change on the landscape. */
export type DescentSettings = {
  /** How far a walker goes for each bit of slope. In machine learning: the learning rate. */
  step: number;
  /** How much of its speed a walker keeps, from 0 to 1. */
  momentum: number;
  /** How rough the landscape is, from 0 to 1. */
  hills: number;
};

export type Point = { x: number; y: number };

export type Walker = Point & {
  speedX: number;
  speedY: number;
  trail: Point[];
  state: "walking" | "resting" | "lost";
};

/** Walkers that come this far from the middle have left the map. */
const edge = 1.35;

/** A round hole in the ground. */
const hole = (x: number, y: number, middleX: number, middleY: number, width: number) =>
  Math.exp(-((x - middleX) ** 2 + (y - middleY) ** 2) / width ** 2);

/**
 * How high the ground is at a place. The map runs from about -1 to 1 in both directions.
 * In a real network this is how wrong the network is, for one set of weights.
 */
export function heightAt(x: number, y: number, hills: number): number {
  const bowl = 0.42 * (x * x + y * y);
  const deepest = -0.85 * hole(x, y, 0.38, -0.3, 0.42);
  const traps =
    -0.62 * hole(x, y, -0.5, 0.36, 0.3) -
    0.5 * hole(x, y, -0.42, -0.55, 0.26) -
    0.52 * hole(x, y, 0.55, 0.62, 0.27);
  const ripples = 0.09 * Math.sin(7 * x + 1) * Math.cos(6 * y - 0.5);
  return bowl + deepest + hills * (traps + ripples + 0.3 * hole(x, y, 0, 0.05, 0.3));
}

/** Which way is up, and how steep it is. */
export function slopeAt(x: number, y: number, hills: number): Point {
  const near = 0.001;
  return {
    x: (heightAt(x + near, y, hills) - heightAt(x - near, y, hills)) / (2 * near),
    y: (heightAt(x, y + near, hills) - heightAt(x, y - near, hills)) / (2 * near),
  };
}

/** The lowest place on the map. We can look everywhere here, which no real network can. */
export function findLowest(hills: number): Point {
  let lowest = { x: 0, y: 0 };
  let height = Infinity;
  for (let x = -1; x <= 1; x += 0.02) {
    for (let y = -1; y <= 1; y += 0.02) {
      const here = heightAt(x, y, hills);
      if (here < height) [height, lowest] = [here, { x, y }];
    }
  }
  return lowest;
}

export function dropWalker(x: number, y: number): Walker {
  return { x, y, speedX: 0, speedY: 0, trail: [{ x, y }], state: "walking" };
}

/** One step of gradient descent: feel the slope, and go the other way. */
export function takeStep(walker: Walker, { step, momentum, hills }: DescentSettings) {
  if (walker.state !== "walking") return;
  const slope = slopeAt(walker.x, walker.y, hills);
  walker.speedX = momentum * walker.speedX - step * slope.x;
  walker.speedY = momentum * walker.speedY - step * slope.y;
  walker.x += walker.speedX;
  walker.y += walker.speedY;
  walker.trail.push({ x: walker.x, y: walker.y });

  if (Math.hypot(walker.x, walker.y) > edge) walker.state = "lost";
  else if (
    Math.hypot(walker.speedX, walker.speedY) < 0.0008 &&
    Math.hypot(slope.x, slope.y) < 0.04
  ) {
    walker.state = "resting";
  }
}

export const isNear = (one: Point, other: Point) =>
  Math.hypot(one.x - other.x, one.y - other.y) < 0.15;

/** How high the ribbon floats above the lowest place. */
export const LAMP_HEIGHT = 1.22;

/** One place on the ground: how high it is, how dark, and how much light from the ribbon reaches it. */
export function groundAt(x: number, y: number, hills: number, lowest: Point) {
  const height = heightAt(x, y, hills);
  const slope = slopeAt(x, y, hills);
  // Light falls in from one side, and deep places are darker.
  const light = 0.42 - 0.24 * slope.x + 0.2 * slope.y;
  // Ground that faces the ribbon gets more of its light, and so does ground that is close.
  const lamp = heightAt(lowest.x, lowest.y, hills) + LAMP_HEIGHT * 0.6;
  const [toX, toY, up] = [lowest.x - x, lowest.y - y, lamp - height];
  const distance = Math.hypot(toX, toY, up);
  const facing = (up - toX * slope.x - toY * slope.y) / (distance * Math.hypot(slope.x, slope.y, 1));
  return {
    height,
    shade: Math.min(1, Math.max(0.1, 1 - light - 0.3 * height)),
    lit: Math.max(0, facing) * Math.min(1, (0.62 / distance) ** 2.6),
  };
}
