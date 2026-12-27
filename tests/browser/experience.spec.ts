import { expect, test } from "@playwright/test";

// The space never stands still, so these tests ask for less motion. One test below checks the flight.
test.describe("with less motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("a visitor goes from the line into a project, and back one level at a time", async ({ page }) => {
    await page.goto("/short");
    await page.getByRole("link", { name: /^Substorm/ }).click();
    await expect(page).toHaveURL("/experience/substorm", { timeout: 15_000 });
    await page.locator("canvas").evaluate((canvas) => canvas.setAttribute("data-same", "yes"));

    await page.getByRole("link", { name: /^Matching people and jobs/ }).click();
    await expect(page).toHaveURL("/experience/substorm/cv-matching");
    await expect(page.getByRole("heading", { name: "My part in the team" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "What we built it with" })).toBeVisible();
    await expect(page.getByRole("main")).toBeFocused();

    await page.getByRole("link", { name: "Substorm", exact: true }).click();
    await expect(page).toHaveURL("/experience/substorm");
    await page.getByRole("link", { name: "All companies" }).click();
    await expect(page).toHaveURL("/experience");
    // It is one space all the way. A new canvas would mean a cut in the flight.
    await expect(page.locator("canvas")).toHaveAttribute("data-same", "yes");
    await page.getByRole("link", { name: "Front page" }).click();
    await expect(page).toHaveURL("/");
  });

  test("the keyboard is enough", async ({ page }) => {
    await page.goto("/experience/eggsplain");
    await page.getByRole("link", { name: /^An ad platform/ }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL("/experience/eggsplain/ad-platform");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/experience/eggsplain");
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL("/experience");
  });

  test("a name keeps the focus when the 3D starts late", async ({ page }) => {
    // Scripts from the page itself come at once. The 3D is asked for later, and has to wait.
    let isLoaded = false;
    let release = () => {};
    const waiting = new Promise<void>((resolve) => (release = resolve));
    page.on("domcontentloaded", () => (isLoaded = true));
    await page.route("**/*.js", async (route) => {
      if (isLoaded) await waiting;
      await route.continue();
    });
    await page.goto("/experience/eggsplain", { waitUntil: "domcontentloaded" });
    const list = page.locator(".space-list");
    const name = page.getByRole("link", { name: /^An ad platform/ });
    await expect(list).toBeVisible();
    await name.focus();
    release();
    await expect(list).toHaveCount(0);
    await expect(name).toBeFocused();
  });

  test("dragging turns the space, and is not a choice", async ({ page, isMobile }) => {
    test.skip(isMobile, "This one uses a mouse");
    await page.goto("/experience/substorm");
    const name = page.getByRole("link", { name: /^Protecting sensitive/ });
    const before = await name.boundingBox();
    await page.mouse.move(640, 60);
    await page.mouse.down();
    await page.mouse.move(400, 60, { steps: 4 });
    await page.mouse.up();
    await expect.poll(async () => Math.abs((await name.boundingBox())!.x - before!.x)).toBeGreaterThan(60);
    await expect(page).toHaveURL("/experience/substorm");
  });
});

test("the flight from the page into a company arrives", async ({ page }) => {
  await page.goto("/short");
  await expect(page.getByRole("link", { name: /^Eggsplain/ })).toBeVisible();
  await page.getByRole("link", { name: /^Eggsplain/ }).dispatchEvent("click");
  // The test computers have no graphics card, so the universe takes a while to start there.
  await expect(page).toHaveURL("/experience/eggsplain", { timeout: 15_000 });
  await expect(page.getByRole("link", { name: /^An ad platform/ })).toBeVisible();
});

test("a hand shows how the line works, until the visitor has done it", async ({ page, isMobile }) => {
  test.skip(isMobile, "This one uses a mouse");
  // The test computers have no graphics card, and then the space is a still picture without a hand.
  // This makes the page believe that there is one, so that everything moves.
  await page.addInitScript(() => {
    const { getParameter } = WebGL2RenderingContext.prototype;
    const cardName = 0x9246;
    WebGL2RenderingContext.prototype.getParameter = function (name) {
      return name === cardName ? "A graphics card" : getParameter.call(this, name);
    };
  });
  test.slow();
  await page.goto("/short");
  const hand = page.locator(".space-hand");
  const isThere = () => hand.evaluate((element) => Number(getComputedStyle(element).opacity) > 0.9);
  // The hand needs about twenty frames, and without a graphics card one frame can take more than a second.
  await expect.poll(isThere, { timeout: 65_000 }).toBe(true);
  // It only shows. It never goes anywhere by itself.
  await expect(hand).toHaveAttribute("data-down");
  await expect(page).toHaveURL("/short");

  // The visitor drags, so the hand makes room.
  await page.mouse.move(640, 200);
  await page.mouse.down();
  await page.mouse.move(560, 200, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => hand.evaluate((element) => Number(element.style.opacity))).toBeLessThan(0.05);
});

test("somebody who wants less motion reads how it works", async ({ page }) => {
  const hint = page.getByText("Drag to look around, and choose a company");
  await page.goto("/short");
  await expect(hint).toBeHidden();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(hint).toBeVisible();
});

test("without 3D, the companies and projects are a list", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/experience/face2face");
  await page.getByRole("link", { name: /^Leading a team/ }).click();
  await expect(page).toHaveURL("/experience/face2face/team");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
