/**
 * Unit tests for SettingsService.
 *
 * SettingsService is a pure in-memory settings manager with no dependencies
 * on Electron, the file system, or the pi SDK. These tests verify its
 * get/update contract and edge cases.
 */
import { describe, it, expect } from "vitest";
import { SettingsService } from "../services/settings";

describe("SettingsService", () => {
  it("returns default settings on creation", () => {
    const service = new SettingsService();
    const settings = service.getSettings();

    expect(settings).toEqual({
      theme: "system",
      fontSize: 14,
      thinkingLevel: "medium",
    });
  });

  it("returns a copy, not a reference", () => {
    const service = new SettingsService();
    const settings1 = service.getSettings();
    const settings2 = service.getSettings();

    expect(settings1).toEqual(settings2);
    expect(settings1).not.toBe(settings2);
  });

  describe("updateSetting", () => {
    it("updates theme", () => {
      const service = new SettingsService();
      service.updateSetting("theme", "dark");
      expect(service.getSettings().theme).toBe("dark");
    });

    it("updates fontSize", () => {
      const service = new SettingsService();
      service.updateSetting("fontSize", 16);
      expect(service.getSettings().fontSize).toBe(16);
    });

    it("updates thinkingLevel", () => {
      const service = new SettingsService();
      service.updateSetting("thinkingLevel", "high");
      expect(service.getSettings().thinkingLevel).toBe("high");
    });

    it("ignores unknown keys", () => {
      const service = new SettingsService();
      service.updateSetting("unknownKey" as string, "value");
      // Should not throw and settings should remain unchanged
      expect(service.getSettings()).toEqual({
        theme: "system",
        fontSize: 14,
        thinkingLevel: "medium",
      });
    });

    it("treats valid keys case-sensitively", () => {
      const service = new SettingsService();
      // "Theme" (capital T) should not match "theme"
      service.updateSetting("Theme", "dark");
      expect(service.getSettings().theme).toBe("system");
    });
  });

  describe("getApiKeys", () => {
    it("returns empty object by default", () => {
      const service = new SettingsService();
      expect(service.getApiKeys()).toEqual({});
    });
  });

  describe("setApiKey", () => {
    it("does not throw", () => {
      const service = new SettingsService();
      expect(() => service.setApiKey("anthropic", "sk-123")).not.toThrow();
    });
  });
});
