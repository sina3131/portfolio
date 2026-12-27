import { expect, test, type Page } from "@playwright/test";

/** Moves a slider to one of its ends, with the keyboard. */
async function slide(page: Page, name: string, key: "Home" | "End") {
  await page.getByLabel(name, { exact: true }).press(key);
}

test("big steps throw the dots off the map", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try the settings" }).click();
  await slide(page, "Step size", "End");
  // The test computers have no graphics card, so the universe takes a while to start there.
  await expect(page.getByText("The steps are too big")).toBeVisible();
});

test("the landscape turns into a network that learns", async ({ page }) => {
  await page.goto("/");
  await page.locator("canvas").last().evaluate((canvas) => canvas.setAttribute("data-same", "yes"));
  await page.getByRole("link", { name: "Neural network" }).click();
  await expect(page).toHaveURL("/underneath");
  await expect(page.locator("canvas").last()).toHaveAttribute("data-same", "yes");
  await expect(page.getByText("It has got it.")).toBeVisible({ timeout: 25_000 });

  await page.getByText("Ring").click();
  await expect(page.getByText("It has got it.")).toBeHidden();
});

test("pause stops the learning", async ({ page }) => {
  await page.goto("/underneath");
  const round = page.getByText(/^Round \d+/);
  await expect(round).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  // The text must be right as soon as the button has changed, also when the next picture takes a while.
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  const before = await round.textContent();
  await page.waitForTimeout(1500);
  expect(await round.textContent()).toBe(before);
});

test("without motion, the result is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/underneath");
  await expect(page.getByText(/^Round 1500/)).toBeVisible();
});

test("the universe opens behind both pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-cosmos]")).toHaveAttribute("data-cosmos", "ready");
  await page.getByRole("link", { name: "Neural network" }).click();
  await expect(page.locator("[data-cosmos]")).toHaveAttribute("data-cosmos", "ready");
});

test("the real sky is described on the front page and on the career page", async ({ page }) => {
  for (const address of ["/", "/experience"]) {
    await page.goto(address);
    await expect(page.getByText(/sunlight needs 8 min \d+ s to reach us\. The moon is a .+, \d+% lit/)).toBeVisible();
  }
});

test("without 3D, the front page still works", async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith("webgl") ? null : Reflect.apply(original, this, [kind, ...rest]);
    } as typeof original;
  });
  await page.goto("/");
  await expect(page.getByText(/found the lowest valley/)).toBeVisible();
  await expect(page.locator("[data-cosmos]")).toHaveAttribute("data-cosmos", "loading");
  await page.getByRole("link", { name: "Neural network" }).click();
  await expect(page.getByText(/^Round \d+/)).toBeVisible();
});
