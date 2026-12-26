import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const side = "[data-side]";

test("a visitor can walk through the whole story", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Watch me solve a problem" }).click();

  for (let scene = 1; scene <= 6; scene++) {
    await expect(page).toHaveURL(`/scene/${scene}`);
    await expect(page.locator(side)).toHaveAttribute("data-side", "surface");
    await page.getByRole("link", { name: "Look underneath" }).click();
    await expect(page).toHaveURL(`/scene/${scene}/underneath`);
    await expect(page.locator(side)).toHaveAttribute("data-side", "underneath");
    if (scene < 6) await page.getByRole("link", { name: /^Next: / }).click();
  }
  await expect(page.getByRole("heading", { name: /What is the problem there/ })).toBeVisible();
});

test("the picture stays during a flip, and the back button works", async ({ page }) => {
  await page.goto("/scene/1");
  await page.locator("canvas").evaluate((canvas) => canvas.setAttribute("data-same", "yes"));
  await page.getByRole("link", { name: "Look underneath" }).click();
  await expect(page).toHaveURL("/scene/1/underneath");
  await expect(page.locator("canvas")).toHaveAttribute("data-same", "yes");
  await expect(page.getByRole("main")).toBeFocused();
  await page.goBack();
  await expect(page.locator(side)).toHaveAttribute("data-side", "surface");
});

test("a recruiter finds the career line with one click", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "My experience and CV" }).click();
  await expect(page.locator(side)).toHaveAttribute("data-side", "underneath");
  await expect(page.getByRole("link", { name: /^Eggsplain/ })).toBeVisible();
  await expect(page.getByRole("img", { name: /Alisina Faramarzi/ })).toBeVisible();

  const download = page.waitForEvent("download");
  const cv = page.getByRole("link", { name: "My CV", exact: true });
  await expect(cv).toBeInViewport();
  await cv.click();
  expect((await download).suggestedFilename()).toBe("Alisina-Faramarzi-CV.pdf");
});

test("a visitor can book a call where they decide to get in touch", async ({ page }) => {
  for (const address of ["/short", "/experience/substorm/quality-checks", "/scene/6/underneath"]) {
    await page.goto(address);
    const book = page.getByRole("link", { name: "Book a call" }).first();
    await expect(book).toBeVisible();
    await expect(book).toHaveAttribute("href", /^https:\/\/cal\.com\/alisina-faramarzi-313\//);
    // On the short version it must be there without scrolling.
    if (address === "/short") await expect(book).toBeInViewport();
  }
});

const experience = ["", "/eggsplain", "/substorm", "/face2face", "/substorm/quality-checks", "/face2face/days"];
const addresses = ["/", "/underneath", "/short", "/ask", "/linkedin-assist", "/linkedin-assist/underneath"].concat(
  experience.map((rest) => `/experience${rest}`),
  [1, 2, 3, 4, 5, 6].flatMap((scene) => [`/scene/${scene}`, `/scene/${scene}/underneath`]),
);
for (const address of addresses) {
  test(`${address} fits the screen, has no errors and works for everybody`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
    await page.goto(address, { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    const tooWide = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(tooWide).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);

    // axe looks for things that shut people out, such as weak contrast or a field without a name.
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
  });
}

test("a wrong address gets a page that helps", async ({ page }) => {
  const response = await page.goto("/scene/7");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Go to the start" }).click();
  await expect(page).toHaveURL("/");
});

test("a shared link has a picture", async ({ page, request }) => {
  await page.goto("/scene/4");
  const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(picture!).pathname)).headers()["content-type"]).toBe("image/png");
});
