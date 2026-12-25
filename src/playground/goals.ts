export type PictureName = "heart" | "ring" | "waves";

type Goal = (x: number, y: number) => boolean;

/** The pictures that the network can learn. Each one says if a place is filled. */
export const goals: Record<PictureName, Goal> = {
  heart: (x, y) => {
    const [across, up] = [x * 1.45, 0.18 - y * 1.45];
    return (across ** 2 + up ** 2 - 0.62) ** 3 - 1.4 * across ** 2 * up ** 3 < 0;
  },
  ring: (x, y) => Math.abs(Math.hypot(x, y) - 0.58) < 0.2,
  waves: (x, y) => Math.sin(5.2 * y + 1.4 * Math.sin(3 * x)) > 0,
};
