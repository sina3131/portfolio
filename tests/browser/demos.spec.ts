import { expect, test } from "@playwright/test";

test("step 1: a wrong choice leads back, the right one goes on", async ({ page }) => {
  await page.goto("/mission/1");
  await page.getByRole("button", { name: "Start building" }).click();
  await expect(page.getByText("on its way to the wrong planet")).toBeVisible();
  await page.getByRole("button", { name: "Go back to Monday" }).click();
  await page.getByRole("button", { name: "Ask who Mira is" }).click();
  await expect(page.getByText("She knows everything")).toBeVisible();
});

test("step 2: AI is not the answer to everything", async ({ page }) => {
  await page.goto("/mission/2");
  const problem = (name: string) => page.getByRole("group", { name });
  for (const name of ["Finding answers", "Calculating the fuel", "Two air manuals"]) {
    await problem(name).getByText("AI", { exact: true }).click();
  }
  await expect(page.getByText("very expensive calculator")).toBeVisible();
  await problem("Calculating the fuel").getByText("Ordinary software").click();
  await problem("Two air manuals").getByText("Fix the process").click();
  await expect(page.getByText("One problem out of three needs AI")).toBeVisible();
});

test("step 3: nothing crosses the hull when the brain is on board", async ({ page }) => {
  await page.goto("/mission/3/underneath");
  await expect(page.getByText("cross the hull with every question")).toBeVisible();
  await page.getByRole("group").getByText("On board").click();
  await expect(page.getByText("Nothing crosses the hull")).toBeVisible();
});

test("step 4: the arrow keys move between the searches", async ({ page }) => {
  await page.goto("/mission/4");
  await page.getByText("By exact words").click();
  await expect(page.getByText("Half an answer")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("The other half")).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByText("standing ovation")).toBeVisible();
});

test("step 4: one sentence per passage loses the exception", async ({ page }) => {
  await page.goto("/mission/4/underneath");
  await expect(page.getByText("It has the exception")).toBeVisible();
  await page.getByText("One sentence").click();
  await expect(page.getByText("sound right and be wrong")).toBeVisible();
});

test("step 5: one repair corrects the assistant", async ({ page }) => {
  await page.goto("/mission/5/underneath");
  await expect(page.getByText("You have five hours of air")).toBeVisible();
  await page.getByLabel(/newer documents win/).check();
  await expect(page.getByText("You have three hours of air")).toBeVisible();
});

test("LinkedIn Assist: the filter reacts while you write", async ({ page }) => {
  await page.goto("/linkedin-assist");
  const comment = page.getByLabel("The comment");
  await expect(page.getByText(/^Found: /)).toBeVisible();
  await comment.fill("Did you ask the drivers too?");
  await expect(page.getByText("Nothing found")).toBeVisible();
});

test("LinkedIn Assist: the profile learns and forgets", async ({ page }) => {
  await page.goto("/linkedin-assist/underneath");
  await page.getByText("4. Write").click();
  await expect(page.getByText("below 8 out of 10")).toBeVisible();
  await page.getByRole("button", { name: "Publish as it was" }).click();
  await expect(page.getByText("16.0")).toBeHidden();
  await page.getByRole("button", { name: "Forget everything" }).click();
  await expect(page.getByText("16.0")).toBeVisible();
});

test("ask: shows the answer that the model picked", async ({ page }) => {
  await page.route("/api/ask", (route) => route.fulfill({ json: { place: 6 } }));
  await page.goto("/ask");
  const question = page.getByLabel("Your question");
  await question.fill("Vilka språk kan du?");
  await question.press("Enter");
  await expect(page.getByText(/^Mostly Python/)).toBeVisible();
  await expect(page.getByText("Picked by the model")).toBeVisible();
});

test("ask: uses the word search when the Mac sleeps, and does not guess", async ({ page }) => {
  await page.goto("/ask");
  const question = page.getByLabel("Your question");
  await question.fill("Can I hire you?");
  await question.press("Enter");
  await expect(page.getByRole("link", { name: "Book a call" })).toBeVisible();
  await expect(page.getByText("My Mac didn’t answer")).toBeVisible();
  await question.fill("What is your favourite food?");
  await question.press("Enter");
  await expect(page.getByText("I won’t guess")).toBeVisible();
});

test("testing: a visitor sees every mistake, and what more care costs", async ({ page }) => {
  await page.goto("/testing");
  await expect(page.getByText("19 of 26 right").first()).toBeVisible();
  await page.getByText("See every mistake").click();
  await expect(page.getByText("Are you open to new opportunities?", { exact: true })).toBeVisible();
  await page.getByLabel("How careful it is").press("End");
  await expect(page.getByText("19 of 26 right")).toHaveCount(1);
  await page.getByText("The ones we practised on").first().click();
  await expect(page.getByText(/of 36 right/).first()).toBeVisible();
});
