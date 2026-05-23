import { test as base, type Page } from "@playwright/test";
import path from "node:path";
import { _electron as electron } from "@playwright/test";

/**
 * E2E test fixtures for pi-desktop Electron app.
 *
 * Provides:
 *   - `electronApp` — the launched Electron application instance
 *   - `window`     — the first (main) BrowserWindow page
 *
 * Usage:
 *   test('launches app', async ({ window }) => {
 *     await expect(window.locator('#root')).toBeVisible();
 *   });
 */

export interface FixtureTypes {
  electronApp: Awaited<ReturnType<typeof electron.launch>>;
  window: Page;
}

/** Absolute path to the built Electron main process entry */
const MAIN_ENTRY = path.resolve(__dirname, "..", "dist-electron/main/index.js");

export const test = base.extend<FixtureTypes>({
  electronApp: [
    async ({}, use) => {
      const electronApp = await electron.launch({
        args: [MAIN_ENTRY],
        env: {
          ...process.env,
          NODE_ENV: "production",
          // Prevent the app from showing native dialogs during tests
          ELECTRON_IS_TEST: "1",
        },
      });

      await use(electronApp);

      // Cleanup: close the app after tests
      await electronApp.close();
    },
    { scope: "test" },
  ],

  window: [
    async ({ electronApp }, use) => {
      const window = await electronApp.firstWindow();
      // Wait for the renderer to finish mounting
      await window.waitForLoadState("domcontentloaded");
      await use(window);
    },
    { scope: "test" },
  ],
});

export { expect } from "@playwright/test";
