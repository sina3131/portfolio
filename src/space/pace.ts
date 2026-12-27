import type { WebGLRenderer } from "three";

/** How sharp the picture can be. A slow device goes down step by step. */
const RATIOS = [1.5, 1, 0.7, 0.5];

/** Gives a slow device a picture with fewer pixels, so that the movement stays smooth. */
export function createPace(renderer: WebGLRenderer) {
  let mostRatio = 2;
  /** For how many milliseconds the picture has been slow. */
  let slowTime = 0;
  let lastDraw = performance.now();
  let wasLong = false;
  const getRatio = () => Math.min(mostRatio, window.devicePixelRatio);

  return {
    getRatio,
    /** Call it once for every frame. It counts time and not frames, because a very slow device draws few frames before the visitor gives up. */
    keepUp() {
      const passed = performance.now() - lastDraw;
      lastDraw += passed;
      // One long gap is a pause, and there is nothing to learn from it. Two in a row is a very slow device.
      const isLong = passed > 1500;
      const isPause = isLong && !wasLong;
      wasLong = isLong;
      if (isPause) return;
      slowTime = passed > 30 ? slowTime + (isLong ? passed : Math.min(passed, 300)) : Math.max(0, slowTime - passed * 2);
      if (slowTime < 1200) return;
      slowTime = 0;
      const next = passed > 120 ? RATIOS.at(-1) : RATIOS.find((ratio) => ratio < getRatio());
      if (!next || next >= getRatio()) return;
      mostRatio = next;
      renderer.setPixelRatio(next);
    },
  };
}
