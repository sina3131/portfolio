import { describe, expect, test } from "vitest";
import { companies } from "@/content/experience";
import { constellations, flatten } from "@/space/constellations";
import { placeMoon } from "@/space/jupiter";
import { gapAt, MERGE_TIME } from "@/space/neutron-stars";

describe("the constellations", () => {
  test("Orion stands like in the sky: Betelgeuse at the top left, Rigel at the bottom right", () => {
    const [betelgeuse, , , , , , rigel] = flatten(constellations.orion);
    expect(betelgeuse.x).toBeLessThan(rigel.x);
    expect(betelgeuse.y).toBeGreaterThan(rigel.y);
    // The real angle between them is 18.6 degrees.
    const angle = Math.hypot(betelgeuse.x - rigel.x, betelgeuse.y - rigel.y) * (180 / Math.PI);
    expect(angle).toBeGreaterThan(18);
    expect(angle).toBeLessThan(19.2);
  });

  test("every line connects two stars that exist", () => {
    for (const { stars, lines } of Object.values(constellations)) {
      expect(Math.max(...lines.flat())).toBeLessThan(stars.length);
    }
  });
});

test("after one turn of Ganymede, Io and Europa are back too", () => {
  for (const moon of [0, 1, 2]) {
    expect(placeMoon(moon, 44).distanceTo(placeMoon(moon, 0))).toBeCloseTo(0);
  }
});

test("the two stars come closer all the time, until they meet", () => {
  const gaps = Array.from({ length: 20 }, (_, i) => gapAt((i / 19) * MERGE_TIME));
  expect(gaps).toEqual([...gaps].sort((a, b) => b - a));
  expect(gaps.at(-1)).toBe(0);
});

test("the text never says that Alisina built the team projects alone", () => {
  const team = companies.flatMap(({ projects }) => projects).filter(({ isTeamWork }) => isTeamWork);
  expect(team.map(({ id }) => id)).toEqual(["quality-checks", "sensitive-documents", "cv-matching"]);
  for (const { about, did } of team) {
    expect(about).toMatch(/part of (a|the) team/);
    expect(did.join(" ")).not.toMatch(/I (built|deployed|developed|fine-tuned)/);
  }
});
