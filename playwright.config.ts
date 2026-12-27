import { defineConfig, devices } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "tests/browser",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: "list",
  // These computers draw all 3D without a graphics card, and other tests do it at the same time.
  // GitHub's machines can be a third slower from one day to the next, so the limits only catch what is stuck.
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: `http://localhost:${port}` },
  projects: [
    { name: "computer", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  // Tests the finished site, so run "npm run build" first.
  webServer: {
    command: `npx next start -p ${port}`,
    port,
    reuseExistingServer: false,
    // Nobody answers there, just like when the Mac sleeps.
    env: { ANSWER_SERVICE_URL: "http://localhost:9", ANSWER_SERVICE_KEY: "test" },
  },
});
