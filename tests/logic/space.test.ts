import { describe, expect, test } from "vitest";
import { allTools, companies } from "@/content/experience";
import { createFollower, nearestTurn } from "@/space/motion";
import { dayBars, objectNames, salesPlaces } from "@/space/objects";
import { placeProjects } from "@/space/places";

describe("the things in the space", () => {
  test("tell the truth: one piece for each of 1,000 sales, and one bar for each of 119 days", () => {
    expect(new Set(salesPlaces().map(String)).size).toBe(1000);
    expect(new Set(dayBars().map(({ angle, far }) => `${angle.toFixed(3)} ${far.toFixed(3)}`)).size).toBe(119);
  });

  test("every project has one, and no project shares it", () => {
    const used = companies.flatMap(({ projects }) => projects.map(({ form }) => form));
    expect([...used].sort()).toEqual([...objectNames].sort());
  });
});

describe("the flights", () => {
  test("arrive without going too far, whether the pictures come fast or slowly", () => {
    for (const seconds of [1 / 120, 1 / 20]) {
      const follower = createFollower(0, 0.8);
      follower.target = 10;
      let highest = 0;
      for (let time = 0; time < 5; time += seconds) {
        follower.move(seconds);
        highest = Math.max(highest, follower.value);
      }
      expect(follower.value).toBeCloseTo(10, 2);
      expect(highest).toBeLessThan(10.05);
    }
  });

  test("take the short way around", () => {
    expect(nearestTurn(0.1, Math.PI * 2)).toBeCloseTo(Math.PI * 2 + 0.1);
    expect(nearestTurn(3, -3)).toBeCloseTo(3 - Math.PI * 2);
  });
});

test("projects never stand in the same place", () => {
  for (const { projects } of companies)
    for (const isTall of [true, false]) {
      const spots = placeProjects(projects.length, isTall);
      spots.forEach((a, i) =>
        spots.slice(i + 1).forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)).toBeGreaterThan(1.5)),
      );
    }
});

test("a company lists every tool once", () => {
  for (const company of companies) {
    const tools = allTools(company);
    expect(new Set(tools).size).toBe(tools.length);
    for (const { tools: used } of company.projects) expect(tools).toEqual(expect.arrayContaining(used));
  }
});
