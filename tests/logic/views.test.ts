import { describe, expect, test } from "vitest";
import { stages } from "@/content/mission";
import { listen, tell } from "@/ship/news";
import { getView, LAST_STEP, PARTS } from "@/ship/views";

describe("what the 3D shows at an address", () => {
  test("every step is there, closed and open", () => {
    for (let step = 1; step <= LAST_STEP; step++) {
      expect(getView(`/mission/${step}`)).toMatchObject({ step, isOpen: false });
      expect(getView(`/mission/${step}/underneath`)).toMatchObject({ step, isOpen: true });
    }
    expect(stages).toHaveLength(LAST_STEP);
  });

  test("the ship leaves the dock for Mars", () => {
    expect(getView("/mission/5").planet.which).toBe("earth");
    expect(getView("/mission/6").planet.which).toBe("mars");
  });

  test("the report shows the finished ship", () => {
    const { step } = getView("/mission/report");
    expect(PARTS.every((part) => part.step < step)).toBe(true);
  });

  test("an unknown address shows a lost astronaut, and no ship", () => {
    for (const address of ["/mission/7", "/mission/0", "/nowhere"]) expect(getView(address)).toMatchObject({ place: "lost", step: 0 });
  });
});

describe("news from the page to the 3D", () => {
  test("somebody who comes late hears how things are, but not what happened", () => {
    tell({ kind: "place", name: "Earth" });
    tell({ kind: "place", name: "On board" });
    tell({ kind: "choice", isRight: true });
    const heard: unknown[] = [];
    const stop = listen((news) => heard.push(news));
    expect(heard).toEqual([{ kind: "place", name: "On board" }]);
    stop();
    tell({ kind: "place", name: "Earth" });
    expect(heard).toHaveLength(1);
  });
});
