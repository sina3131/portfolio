import { describe, expect, test } from "vitest";
import { landscape } from "@/content/door";
import { createDescent } from "@/playground/descent";
import type { PictureName } from "@/playground/goals";
import { dropWalker, findLowest, isNear, takeStep, type DescentSettings } from "@/playground/landscape";
import { createNetwork, shareRight, train } from "@/playground/network";

/** Chance that gives the same numbers every time, so that the tests can't fail by bad luck. */
function repeatableRandom(seed = 1) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

describe("gradient descent", () => {
  const walk = (settings: DescentSettings) => {
    const descent = createDescent(settings);
    descent.finish();
    return descent.news();
  };

  test("a walker reaches the lowest place when there are no hills", () => {
    const settings = { step: 0.05, momentum: 0.6, hills: 0 };
    const walker = dropWalker(-0.8, 0.7);
    for (let i = 0; i < 200; i++) takeStep(walker, settings);
    expect(walker.state).toBe("resting");
    expect(isNear(walker, findLowest(0))).toBe(true);
  });

  test("hills trap some of the walkers", () => {
    expect(walk({ step: 0.05, momentum: 0, hills: 1 }).stuck).toBeGreaterThan(10);
  });

  test("too big steps throw everybody off the map", () => {
    const news = walk({ step: 0.8, momentum: 0.8, hills: 0.6 });
    expect(news.lost).toBe(news.total);
    expect(landscape.news(news)).toContain("too big");
  });
});

describe("the neural network", () => {
  test.each<PictureName>(["heart", "ring", "waves"])("learns the %s with the first settings", (picture) => {
    const random = repeatableRandom(7);
    const network = createNetwork(6, random);
    const before = shareRight(network, picture);
    for (let i = 0; i < 3000; i++) train(network, { step: 0.02, neurons: 6, picture }, random);
    expect(shareRight(network, picture)).toBeGreaterThan(Math.max(0.88, before));
  });

  test("two neurons are too few for the ring", () => {
    const random = repeatableRandom(7);
    const network = createNetwork(2, random);
    for (let i = 0; i < 3000; i++) train(network, { step: 0.02, neurons: 2, picture: "ring" }, random);
    expect(shareRight(network, "ring")).toBeLessThan(0.85);
  });
});
