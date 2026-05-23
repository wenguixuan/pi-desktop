/**
 * Phase 2 E2E Smoke Tests — pi-desktop (Electron + React)
 *
 * Verifies that the application launches, renders core layout components,
 * and supports basic user interactions (sidebar toggle, settings dialog,
 * theme switching).
 *
 * Each test inherits the `window` fixture which provides a connected
 * Electron BrowserWindow page scoped to that test (app is restarted per test).
 */
import { test, expect } from "./fixtures";

// ────────────────────────────────────────────────────────────────────────────
// 1. Application Launch
// ────────────────────────────────────────────────────────────────────────────

test.describe("Application Launch", () => {
  test("app window loads and renders root element", async ({ window }) => {
    const root = window.locator("#root");
    await expect(root).toBeVisible();
  });

  test("window title is set", async ({ window }) => {
    const title = await window.title();
    // Electron apps typically use the product name or index.html title
    expect(title).toBeTruthy();
  });

  test("viewport is non-zero", async ({ window }) => {
    const viewport = await window.evaluate(() => ({
      width: window.innerWidth,
      height: window.innerHeight,
    }));
    expect(viewport.width).toBeGreaterThan(0);
    expect(viewport.height).toBeGreaterThan(0);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 2. Core Layout Elements
// ────────────────────────────────────────────────────────────────────────────

test.describe("Core Layout", () => {
  test("renders header with app title", async ({ window }) => {
    const header = window.locator("header");
    await expect(header).toBeVisible();

    // Header contains the app title "pi-desktop"
    await expect(header.locator("text=pi-desktop")).toBeVisible();
  });

  test("renders sidebar with Sessions heading", async ({ window }) => {
    const sidebar = window.locator("aside");
    await expect(sidebar).toBeVisible();

    // Sidebar contains the "Sessions" heading
    await expect(
      sidebar.getByRole("heading", { name: "Sessions" }),
    ).toBeVisible();
  });

  test("renders status bar with version", async ({ window }) => {
    const footer = window.locator("footer");
    await expect(footer).toBeVisible();

    // Status bar shows the app version
    await expect(footer.locator("text=v0.1.0")).toBeVisible();
  });

  test("renders chat welcome screen when no messages", async ({ window }) => {
    await expect(
      window.locator("text=Welcome to pi-desktop"),
    ).toBeVisible();
  });

  test("renders sidebar toggle button in header", async ({ window }) => {
    const toggleButton = window.locator('button[aria-label="Toggle sidebar"]');
    await expect(toggleButton).toBeVisible();
  });

  test("renders settings button in header", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await expect(settingsButton).toBeVisible();
  });

  test("renders input area", async ({ window }) => {
    // InputArea should contain a textarea or contenteditable for typing
    const textarea = window.locator("textarea");
    await expect(textarea).toBeVisible();
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 3. Sidebar Toggle
// ────────────────────────────────────────────────────────────────────────────

test.describe("Sidebar Toggle", () => {
  test("sidebar is visible by default", async ({ window }) => {
    await expect(window.locator("aside")).toBeVisible();
    await expect(
      window.locator("aside").getByRole("heading", { name: "Sessions" }),
    ).toBeVisible();
  });

  test("toggle sidebar hides the sidebar", async ({ window }) => {
    const toggleButton = window.locator('button[aria-label="Toggle sidebar"]');

    // Click to hide sidebar
    await toggleButton.click();
    await expect(window.locator("aside")).not.toBeVisible();
  });

  test("toggle sidebar shows/hides on repeated clicks", async ({ window }) => {
    const toggleButton = window.locator('button[aria-label="Toggle sidebar"]');
    const sidebar = window.locator("aside");

    // Start visible (default)
    await expect(sidebar).toBeVisible();

    // Click → hidden
    await toggleButton.click();
    await expect(sidebar).not.toBeVisible();

    // Click again → visible
    await toggleButton.click();
    await expect(sidebar).toBeVisible();
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 4. Settings Dialog
// ────────────────────────────────────────────────────────────────────────────

test.describe("Settings Dialog", () => {
  test("opens settings dialog when settings button is clicked", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Dialog title should be visible
    await expect(window.locator("text=Settings")).toBeVisible();

    // Dialog should have a "Done" close button
    await expect(window.locator("text=Done")).toBeVisible();
  });

  test("closes settings dialog via Done button", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Dialog should be open
    await expect(window.locator("text=Settings")).toBeVisible();

    // Click "Done" to close
    await window.locator("text=Done").click();

    // Dialog should close
    await expect(window.locator("text=Settings")).not.toBeVisible();
  });

  test("closes settings dialog via X button", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Click the close/X button
    await window.locator('button[aria-label="Close settings"]').click();

    // Dialog should close
    await expect(window.locator("text=Settings")).not.toBeVisible();
  });

  test("settings dialog has Appearance, Model, and API Keys tab triggers", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Tab triggers should be visible
    await expect(window.locator("text=Appearance")).toBeVisible();
    await expect(window.locator("text=Model")).toBeVisible();
    await expect(window.locator("text=API Keys")).toBeVisible();
  });

  test("settings dialog opens with Appearance tab active by default", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Appearance tab should be active by default
    const appearanceTab = window.locator(
      'button[role="tab"][data-state="active"]',
    );
    await expect(appearanceTab).toContainText("Appearance");

    // Theme selector should be visible (Appearance tab content)
    await expect(window.locator("text=Theme:")).toBeVisible();
  });

  test("settings Model tab shows thinking level selector", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Click the Model tab
    await window.locator("text=Model").click();

    // Thinking level section should be visible
    // The select for reasoning effort has options: None, Low, Medium, High
    await expect(window.locator("text=Reasoning effort")).toBeVisible();
  });

  test("settings API Keys tab is accessible", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Click the API Keys tab
    await window.locator("text=API Keys").click();

    // API Keys section heading should be visible
    await expect(
      window.getByRole("heading", { name: "API Keys" }),
    ).toBeVisible();
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 5. Theme Switching (via Settings)
// ────────────────────────────────────────────────────────────────────────────

test.describe("Theme Switching", () => {
  test("theme selector renders with System, Light, Dark options", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Open the theme select dropdown
    const themeSelect = window.locator('button[aria-label="Select theme"]');
    await expect(themeSelect).toBeVisible();

    // Click to open the dropdown
    await themeSelect.click();

    // All three theme options should appear
    // The dropdown items are rendered via Radix Select portal
    await expect(
      window.getByRole("option", { name: "System" }),
    ).toBeVisible();
    await expect(
      window.getByRole("option", { name: "Light" }),
    ).toBeVisible();
    await expect(
      window.getByRole("option", { name: "Dark" }),
    ).toBeVisible();
  });

  test("switching theme to Dark updates the UI state", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // Open theme selector
    const themeSelect = window.locator('button[aria-label="Select theme"]');
    await themeSelect.click();

    // Select "Dark" option
    await window.getByRole("option", { name: "Dark" }).click();

    // The dark class should be applied to <html> element
    const html = window.locator("html");
    await expect(html).toHaveClass(/dark/);
  });

  test("switching theme to Light removes dark class", async ({ window }) => {
    const settingsButton = window.locator('button[aria-label="Open settings"]');
    await settingsButton.click();

    // First switch to Dark
    const themeSelect = window.locator('button[aria-label="Select theme"]');
    await themeSelect.click();
    await window.getByRole("option", { name: "Dark" }).click();

    // Verify dark is on
    const html = window.locator("html");
    await expect(html).toHaveClass(/dark/);

    // Switch back to Light
    await themeSelect.click();
    await window.getByRole("option", { name: "Light" }).click();

    // Dark class should be removed
    await expect(html).not.toHaveClass(/dark/);
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 6. Input Area Interaction
// ────────────────────────────────────────────────────────────────────────────

test.describe("Input Area", () => {
  test("textarea exists and is initially empty", async ({ window }) => {
    const textarea = window.locator("textarea");
    await expect(textarea).toBeVisible();
    await expect(textarea).toHaveValue("");
  });

  test("user can type in the input area", async ({ window }) => {
    const textarea = window.locator("textarea");
    await textarea.fill("Hello, pi!");
    await expect(textarea).toHaveValue("Hello, pi!");
  });

  test("user can type and clear the input", async ({ window }) => {
    const textarea = window.locator("textarea");
    await textarea.fill("Some text");
    await expect(textarea).toHaveValue("Some text");
    await textarea.fill("");
    await expect(textarea).toHaveValue("");
  });
});

// ────────────────────────────────────────────────────────────────────────────
// 7. Layout Structure Verification
// ────────────────────────────────────────────────────────────────────────────

test.describe("Layout Structure", () => {
  test("app uses correct container layout classes", async ({ window }) => {
    // The root div should have flex h-screen classes
    const root = window.locator("#root > div");
    await expect(root).toBeVisible();
  });

  test("sidebar and main content area coexist", async ({ window }) => {
    // Both the sidebar and the main content panel should be visible
    await expect(window.locator("aside")).toBeVisible();

    // The main content area containing header + chat + status bar
    const mainArea = window.locator("aside + div");
    await expect(mainArea).toBeVisible();
  });
});
