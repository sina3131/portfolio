import { describe, expect, test } from "vitest";
import { placeOnOrbit } from "@/cosmos/earth";
import { moonAt, sunlightTime } from "@/space/astronomy";

const at = (text: string) => new Date(text);

describe("the moon", () => {
  test.each([
    ["2024-04-08T18:20Z", 0, "new moon"],
    ["2025-03-14T06:55Z", 1, "full moon"],
    ["2026-08-12T17:37Z", 0, "new moon"],
  ])("is right at the known moment %s", (moment, lit, phase) => {
    const moon = moonAt(at(moment));
    expect(moon.lit).toBeCloseTo(lit, 2);
    expect(moon.phase).toBe(phase);
  });

  test("grows after a new moon, and gets smaller after a full moon", () => {
    expect(moonAt(at("2024-04-12T12:00Z")).phase).toBe("waxing crescent");
    expect(moonAt(at("2024-04-15T19:13Z")).phase).toBe("first quarter");
    expect(moonAt(at("2024-04-20T12:00Z")).phase).toBe("waxing gibbous");
    expect(moonAt(at("2025-03-18T12:00Z")).phase).toBe("waning gibbous");
    expect(moonAt(at("2025-03-22T11:29Z")).phase).toBe("last quarter");
    expect(moonAt(at("2025-03-26T12:00Z")).phase).toBe("waning crescent");
  });

  test("is always between its closest and its farthest place", () => {
    for (let day = 0; day < 800; day++) {
      const { distance } = moonAt(new Date(Date.UTC(2026, 0, 1 + day)));
      expect(distance).toBeGreaterThan(356_000);
      expect(distance).toBeLessThan(407_500);
    }
  });
});

test("sunlight needs less time in January, when the Earth is closest to the sun", () => {
  expect(sunlightTime(at("2027-01-03T00:00Z"))).toBeCloseTo(490.7, 0);
  expect(sunlightTime(at("2027-07-05T00:00Z"))).toBeCloseTo(507.4, 0);
});

test("the Earth goes behind the sun and comes back in front of it", () => {
  const places = Array.from({ length: 40 }, (_, i) => placeOnOrbit(i / 40, 2, 0.1).z);
  expect(Math.min(...places)).toBeLessThan(-1.8);
  expect(Math.max(...places)).toBeGreaterThan(1.8);
});
