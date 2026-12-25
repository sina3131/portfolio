import { expect, test, type Page } from "@playwright/test";

/** Moves a slider to one of its ends, with the keyboard. */
async function slide(page: Page, name: string, key: "Home" | "End") {
  await page.getByLabel(name, { exact: true }).press(key);
}

test("big steps throw the dots off the map", async ({ page }) => {
  await page.goto("/");
  await slide(page, "Step size", "End");
  await expect(page.getByText("The steps are too big")).toBeVisible();
});

test("the landscape turns into a network that learns", async ({ page }) => {
  await page.goto("/");
  await page.locator("canvas").evaluate((canvas) => canvas.setAttribute("data-same", "yes"));
  await page.getByRole("link", { name: "Neural network" }).click();
  await expect(page).toHaveURL("/underneath");
  await expect(page.locator("canvas")).toHaveAttribute("data-same", "yes");
  await expect(page.getByText("It has got it.")).toBeVisible({ timeout: 25_000 });

  await page.getByText("Ring").click();
  await expect(page.getByText("It has got it.")).toBeHidden();
});

test("pause stops the learning", async ({ page }) => {
  await page.goto("/underneath");
  const round = page.getByText(/^Round \d+/);
  await expect(round).toBeVisible();
  await page.getByRole("button", { name: "Pause" }).click();
  await page.waitForTimeout(400);
  const before = await round.textContent();
  await page.waitForTimeout(600);
  expect(await round.textContent()).toBe(before);
});

test("without motion, the result is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/underneath");
  await expect(page.getByText(/^Round 1500/)).toBeVisible();
});
