import { describe, expect, test } from "vitest";
import { companies } from "@/content/experience";
import { constellations, placeStar } from "@/space/constellations";
import { gapAt, MERGE_TIME } from "@/space/neutron-stars";

describe("the constellations", () => {
  test("have the right angles: Betelgeuse and Rigel are 18.6 degrees apart", () => {
    const [betelgeuse, , , , , , rigel] = constellations.orion.stars.map(placeStar);
    expect(betelgeuse.angleTo(rigel) * (180 / Math.PI)).toBeCloseTo(18.6, 0);
  });

  test("every line connects two stars that exist", () => {
    for (const { stars, lines } of Object.values(constellations)) {
      expect(Math.max(...lines.flat())).toBeLessThan(stars.length);
    }
  });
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
