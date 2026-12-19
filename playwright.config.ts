import { defineConfig, devices } from "@playwright/test";

const port = 3100; // Separate from the development server.

// Runs against the production build: `npm run build` first. No database required.
export default defineConfig({
  testDir: "tests/e2e",
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure", contextOptions: { reducedMotion: "reduce" } },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: { command: `npm run start -- -p ${port}`, url: `http://localhost:${port}`, reuseExistingServer: false },
});
