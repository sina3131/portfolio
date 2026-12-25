import { expect, test } from "vitest";
import { createTones, pickTone } from "@/playground/tones";

test("tones go from the first colour to the last one", () => {
  const tones = createTones(["#860a02", " #ff2413", "#ff6350"]);
  expect(tones[0]).toBe("rgb(134 10 2)");
  expect(pickTone(tones, 0.5)).toMatch(/^rgb\(25\d 3\d \d+\)$/);
  expect(pickTone(tones, 7)).toBe("rgb(255 99 80)");
});
