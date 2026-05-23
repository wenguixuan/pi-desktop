import { defineConfig, devices } from "@playwright/test";

/**
 * Playwright E2E config for pi-desktop (Electron + React + Vite).
 *
 * Strategy:
 *   - Connects to the running Electron app via _electron.launch().
 *   - On CI, the app is expected to have been built (dist/ + dist-electron/).
 *   - Tests target the renderer process DOM using Playwright's Electron fixture.
 *
 * Architecture: Page Object pattern — each test file imports helpers and locators
 * from a shared fixture file rather than inlining selectors.
 */
export default defineConfig({
  testDir: ".",

  /* Maximum time a single test can take */
  timeout: 30_000,

  expect: {
    timeout: 10_000,
  },

  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,

  /* Retry on CI */
  retries: process.env.CI ? 2 : 0,

  /* Workers in CI or local */
  workers: process.env.CI ? 1 : 1,

  /* Reporter to use */
  reporter: [
    ["html", { outputFolder: "../e2e-report" }],
    ["list"],
  ],

  /* Shared settings for all projects */
  use: {
    /* Maximum time each action (click, fill, etc.) can take */
    actionTimeout: 10_000,
    /* Capture trace, screenshot, video on failure */
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },

  projects: [
    {
      name: "electron",
      use: {
        /* Playwright Electron support — we launch via custom fixture */
        browserName: "chromium",
        viewport: { width: 1280, height: 800 },
        launchOptions: {
          args: [
            "--no-sandbox",
            "--disable-gpu",
          ],
        },
      },
    },
  ],
});
