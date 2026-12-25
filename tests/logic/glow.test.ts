import { describe, expect, test } from "vitest";
import { beat, createGlow, startLight } from "@/playground/glow";

/** How many times the light goes up and down again. */
function countBlinks(light: (time: number) => number, from: number, to: number) {
  let blinks = 0;
  for (let time = from + 10; time < to; time += 10) {
    const [before, now, after] = [light(time - 10), light(time), light(time + 10)];
    if (now > before && now >= after && now > 0.1) blinks++;
  }
  return blinks;
}

describe("the light of the ribbon", () => {
  test("starts dark, blinks and stays on", () => {
    expect(startLight(0)).toBeLessThan(0.05);
    expect(startLight(450)).toBeGreaterThan(startLight(700) + 0.3);
    expect(startLight(3000)).toBe(1);
  });

  test("never blinks more than three times in a second", () => {
    for (let from = 0; from < 7000; from += 100) {
      expect(countBlinks((time) => startLight(time) * (0.3 + beat(time)), from, from + 1000)).toBeLessThanOrEqual(3);
    }
  });

  test("gets stronger when the visitor comes closer, or clicks", () => {
    const [far, close, clicked] = [createGlow(), createGlow(), createGlow()];
    clicked.flash(6700, 1);
    for (let time = 6000; time < 6800; time += 16) {
      far.move(time, 16, 0);
      close.move(time, 16, 1);
    }
    expect(close.strengthAt(6800)).toBeGreaterThan(far.strengthAt(6800) + 0.4);
    expect(clicked.strengthAt(6850)).toBeGreaterThan(far.strengthAt(6850) + 0.4);
  });
});
