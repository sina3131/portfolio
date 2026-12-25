import { describe, expect, test } from "vitest";
import { allTools, companies } from "@/content/experience";
import { createForm, formNames } from "@/space/forms";
import { createFollower, nearestTurn } from "@/space/motion";
import { placeProjects } from "@/space/places";

describe("the shapes", () => {
  test.each(formNames)("%s has marks, and they all fit", (name) => {
    const marks = createForm(name);
    expect(marks.length).toBeGreaterThan(500);
    for (const [x, y, z] of marks) expect(Math.hypot(x, y, z)).toBeLessThan(2.4);
  });

  test("tell the truth: one mark for each of 1,000 sales, and one bar for each of 119 days", () => {
    expect(createForm("sales")).toHaveLength(1000);
    const bars = new Set(createForm("days").map(([x, , z]) => Math.atan2(z, x).toFixed(3) + Math.hypot(x, z).toFixed(2)));
    expect(bars.size).toBe(119);
  });

  test("have a red part, because red shows what we looked for", () => {
    for (const { projects } of companies)
      for (const { id, form } of projects) expect(createForm(form).some(([, , , hot]) => hot), id).toBe(true);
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
