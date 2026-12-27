import type { WebGLRenderer } from "three";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createPace } from "@/space/pace";

const setPixelRatio = vi.fn();
let now = 0;

beforeEach(() => {
  now = 0;
  setPixelRatio.mockClear();
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.stubGlobal("window", { devicePixelRatio: 1 });
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/** Draws one frame after each of these gaps, in milliseconds. */
function draw(gaps: number[]) {
  const pace = createPace({ setPixelRatio } as unknown as WebGLRenderer);
  for (const gap of gaps) {
    now += gap;
    pace.keepUp();
  }
  return pace.getRatio();
}

test("a fast device keeps the sharp picture", () => {
  expect(draw(Array(200).fill(16))).toBe(1);
});

test("a slow device gets fewer pixels", () => {
  expect(draw(Array(5).fill(400))).toBe(0.5);
});

test("a device that needs seconds for one picture gets fewer pixels too", () => {
  expect(draw([2300, 2300])).toBe(0.5);
});

test("a pause does not make the picture less sharp", () => {
  expect(draw([16, 16, 60_000, 16, 16, 9_000, 16])).toBe(1);
  expect(setPixelRatio).not.toHaveBeenCalled();
});
