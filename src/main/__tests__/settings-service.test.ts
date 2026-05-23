/**
 * Unit tests for SettingsService.
 *
 * SettingsService reads/writes settings to a JSON file. These tests use
 * real temp files to verify disk persistence end-to-end.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { SettingsService } from "../services/settings";

let tmpDir: string;
let settingsPath: string;

function makeService(): SettingsService {
  return new SettingsService(settingsPath);
}

beforeEach(() => {
  // Create a temp directory for each test
  tmpDir = join(tmpdir(), `pi-desktop-settings-test-${Date.now()}-${Math.random().toString(36).slice(2)}`);
  mkdirSync(tmpDir, { recursive: true });
  settingsPath = join(tmpDir, "settings.json");
});

afterEach(() => {
  // Clean up the temp directory
  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup errors
  }
});

describe("SettingsService", () => {
  it("returns default settings on creation when no file exists", () => {
    const service = makeService();
    const settings = service.getSettings();

    expect(settings).toEqual({
      theme: "system",
      fontSize: 14,
      thinkingLevel: "medium",
      workspace: "",
    });
  });

  it("returns default settings when file contains invalid JSON", () => {
    writeFileSync(settingsPath, "not valid json", "utf-8");
    const service = makeService();
    const settings = service.getSettings();

    expect(settings).toEqual({
      theme: "system",
      fontSize: 14,
      thinkingLevel: "medium",
      workspace: "",
    });
  });

  it("returns default settings when file has empty content", () => {
    writeFileSync(settingsPath, "", "utf-8");
    const service = makeService();
    const settings = service.getSettings();

    expect(settings).toEqual({
      theme: "system",
      fontSize: 14,
      thinkingLevel: "medium",
      workspace: "",
    });
  });

  it("returns a copy, not a reference", () => {
    const service = makeService();
    const settings1 = service.getSettings();
    const settings2 = service.getSettings();

    expect(settings1).toEqual(settings2);
    expect(settings1).not.toBe(settings2);
  });

  it("loads persisted settings from disk", () => {
    writeFileSync(
      settingsPath,
      JSON.stringify({ theme: "dark", fontSize: 18, thinkingLevel: "high" }),
      "utf-8",
    );

    const service = makeService();
    const settings = service.getSettings();

    expect(settings).toEqual({
      theme: "dark",
      fontSize: 18,
      thinkingLevel: "high",
      workspace: "",
    });
  });

  it("falls back to defaults for unknown theme values", () => {
    writeFileSync(
      settingsPath,
      JSON.stringify({ theme: "neon", fontSize: 18, thinkingLevel: "high" }),
      "utf-8",
    );

    const service = makeService();
    const settings = service.getSettings();

    expect(settings.theme).toBe("system");
    expect(settings.fontSize).toBe(18);
    expect(settings.thinkingLevel).toBe("high");
  });

  it("falls back to defaults for non-numeric fontSize", () => {
    writeFileSync(
      settingsPath,
      JSON.stringify({ theme: "dark", fontSize: "huge", thinkingLevel: "low" }),
      "utf-8",
    );

    const service = makeService();
    const settings = service.getSettings();

    expect(settings.theme).toBe("dark");
    expect(settings.fontSize).toBe(14);
    expect(settings.thinkingLevel).toBe("low");
  });

  describe("updateSetting", () => {
    it("updates theme and persists to disk", () => {
      const service = makeService();
      service.updateSetting("theme", "dark");

      const onDisk = JSON.parse(readFileSync(settingsPath, "utf-8"));
      expect(onDisk.theme).toBe("dark");
      expect(service.getSettings().theme).toBe("dark");
    });

    it("updates fontSize and persists to disk", () => {
      const service = makeService();
      service.updateSetting("fontSize", 16);

      const onDisk = JSON.parse(readFileSync(settingsPath, "utf-8"));
      expect(onDisk.fontSize).toBe(16);
      expect(service.getSettings().fontSize).toBe(16);
    });

    it("updates thinkingLevel and persists to disk", () => {
      const service = makeService();
      service.updateSetting("thinkingLevel", "high");

      const onDisk = JSON.parse(readFileSync(settingsPath, "utf-8"));
      expect(onDisk.thinkingLevel).toBe("high");
      expect(service.getSettings().thinkingLevel).toBe("high");
    });

    it("ignores unknown keys and does not write to disk", () => {
      const service = makeService();
      service.updateSetting("unknownKey" as string, "value");

      // File should not have been created (no valid key was written)
      expect(existsSync(settingsPath)).toBe(false);
      expect(service.getSettings()).toEqual({
        theme: "system",
        fontSize: 14,
        thinkingLevel: "medium",
        workspace: "",
      });
    });

    it("treats valid keys case-sensitively", () => {
      const service = makeService();
      // "Theme" (capital T) should not match "theme"
      service.updateSetting("Theme", "dark");
      expect(service.getSettings().theme).toBe("system");
    });

    it("creates the directory if it does not exist", () => {
      // Use a deeply nested path that doesn't exist
      const deepPath = join(tmpDir, "nested", "subdir", "settings.json");
      const service = new SettingsService(deepPath);

      service.updateSetting("theme", "dark");

      // Verify file was created
      expect(existsSync(deepPath)).toBe(true);
      const onDisk = JSON.parse(readFileSync(deepPath, "utf-8"));
      expect(onDisk.theme).toBe("dark");
    });
  });

  describe("getApiKeys", () => {
    it("returns empty object by default", () => {
      const service = makeService();
      expect(service.getApiKeys()).toEqual({});
    });
  });

  describe("setApiKey", () => {
    it("does not throw", () => {
      const service = makeService();
      expect(() => service.setApiKey("anthropic", "sk-123")).not.toThrow();
    });
  });
});
