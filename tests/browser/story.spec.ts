import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const ship = "canvas[data-ship]";

test("a visitor can fly the whole mission", async ({ page }) => {
  // These computers have no graphics card, so twelve pages with 3D take a while.
  test.slow();
  const patience = { timeout: 25_000 };
  await page.goto("/");
  await page.getByRole("link", { name: "Build a starship with me" }).click();

  for (let step = 1; step <= 6; step++) {
    await expect(page).toHaveURL(`/mission/${step}`, patience);
    await page.getByRole("link", { name: "Look under the hull" }).click();
    await expect(page).toHaveURL(`/mission/${step}/underneath`, patience);
    await page.getByRole("link", { name: /^Next: / }).click();
  }
  await expect(page).toHaveURL("/mission/report", patience);
  await expect(page.getByRole("heading", { name: "You just did my job" })).toBeVisible();
});

test("the ship stays when the hull opens, and the back button works", async ({ page }) => {
  await page.goto("/mission/1");
  await expect(page.locator(ship)).toHaveAttribute("data-ship", "ready", { timeout: 25_000 });
  await page.locator(ship).evaluate((canvas) => canvas.setAttribute("data-same", "yes"));
  await page.getByRole("link", { name: "Look under the hull" }).click();
  await expect(page).toHaveURL("/mission/1/underneath");
  await expect(page.locator(ship)).toHaveAttribute("data-same", "yes");
  await expect(page.getByRole("main")).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL("/mission/1");
});

test("the mission works without 3D", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/mission/1");
  await expect(page.locator(ship)).toHaveCount(0);
  await page.getByRole("button", { name: "Ask who Mira is" }).click();
  await expect(page.getByText("She knows everything")).toBeVisible();
});

test("old links to the scenes still work", async ({ page }) => {
  await page.goto("/scene/3/underneath");
  await expect(page).toHaveURL("/mission/3/underneath");
});

test("a recruiter finds the career line with one click, and chooses a CV", async ({ page, request }) => {
  await page.goto("/");
  await page.getByRole("link", { name: /^My experience/ }).click();
  await expect(page.getByRole("link", { name: /^Eggsplain/ })).toBeVisible();

  const cv = page.getByRole("button", { name: "My CV" });
  await expect(cv).toBeInViewport();
  for (const [name, file] of [["Short version", "CV"], ["Complete version", "CV-complete"]]) {
    await cv.click();
    const link = page.getByRole("link", { name: new RegExp(`^${name}`) });
    await expect(link).toBeInViewport({ ratio: 1 });
    await expect(link).toHaveAttribute("href", `/Alisina-Faramarzi-${file}.pdf`);
    expect((await request.get((await link.getAttribute("href"))!)).headers()["content-type"]).toBe("application/pdf");
    await page.keyboard.press("Escape");
    await expect(link).toBeHidden();
    await expect(cv).toBeFocused();
  }
});

test("a recruiter finds the facts and every project without the 3D", async ({ page }) => {
  await page.goto("/short");
  await expect(page.getByText("economics at Södertörn University")).toBeInViewport();
  await page.getByRole("link", { name: /^Protecting sensitive documents/ }).click();
  await expect(page).toHaveURL("/experience/substorm/sensitive-documents");
});

test("a visitor can book a call where they decide to get in touch", async ({ page }) => {
  for (const address of ["/short", "/experience/substorm/quality-checks", "/mission/report"]) {
    await page.goto(address);
    const book = page.getByRole("link", { name: "Book a call" }).first();
    await expect(book).toBeVisible();
    await expect(book).toHaveAttribute("href", /^https:\/\/cal\.com\/alisina-faramarzi-313\//);
    // On the short version it must be there without scrolling.
    if (address === "/short") await expect(book).toBeInViewport();
  }
});

test("everything about Alisina can be reached from one list, and back again", async ({ page }) => {
  await page.goto("/about");
  const view = page.locator("canvas[data-about]");
  await expect(view).toHaveAttribute("data-about", "ready", { timeout: 25_000 });
  await view.evaluate((canvas) => canvas.setAttribute("data-same", "yes"));
  await page.getByRole("link", { name: "I can sit in the meeting" }).click();
  await expect(page).toHaveURL("/about/meetings");
  await expect(page.getByText("I closed more than 1,000 sales")).toBeVisible();
  // It is one place all the way, so the camera can fly.
  await expect(view).toHaveAttribute("data-same", "yes");
  await page.getByRole("link", { name: "Back to me" }).click();
  await expect(page).toHaveURL("/about");
});

test("without 3D, the pages about Alisina still say everything", async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/about");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "I build it" }).click();
  await expect(page.getByText("from first sketch to running")).toBeVisible();
});

const experience = ["", "/eggsplain", "/substorm", "/face2face", "/substorm/quality-checks", "/face2face/days"];
const addresses = ["/", "/underneath", "/short", "/ask", "/linkedin-assist", "/linkedin-assist/underneath", "/mission/report", "/credits", "/testing", "/built", "/about", "/about/landing", "/about/languages"].concat(
  experience.map((rest) => `/experience${rest}`),
  [1, 2, 3, 4, 5, 6].flatMap((step) => [`/mission/${step}`, `/mission/${step}/underneath`]),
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
  const response = await page.goto("/mission/7");
  expect(response?.status()).toBe(404);
  await page.getByRole("link", { name: "Go to the start" }).click();
  await expect(page).toHaveURL("/");
});

test("a shared link has a picture", async ({ page, request }) => {
  await page.goto("/mission/4");
  const picture = await page.locator('meta[property="og:image"]').getAttribute("content");
  expect((await request.get(new URL(picture!).pathname)).headers()["content-type"]).toBe("image/png");
});
