/**
 * Unit tests for settings-store (useSettingsStore).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { useSettingsStore } from "../settings-store";

function getStore() {
  return useSettingsStore.getState();
}

describe("useSettingsStore", () => {
  beforeEach(() => {
    useSettingsStore.setState({
      theme: "system",
      thinkingLevel: "medium",
      fontSize: 14,
      isSettingsOpen: false,
    });
  });

  describe("initial state", () => {
    it("has default values", () => {
      const state = getStore();
      expect(state.theme).toBe("system");
      expect(state.thinkingLevel).toBe("medium");
      expect(state.fontSize).toBe(14);
      expect(state.isSettingsOpen).toBe(false);
    });
  });

  describe("setTheme", () => {
    it.each(["system", "light", "dark"] as const)("accepts %s", (theme) => {
      getStore().setTheme(theme);
      expect(getStore().theme).toBe(theme);
    });
  });

  describe("setThinkingLevel", () => {
    it.each(["none", "low", "medium", "high"] as const)("accepts %s", (level) => {
      getStore().setThinkingLevel(level);
      expect(getStore().thinkingLevel).toBe(level);
    });
  });

  describe("setFontSize", () => {
    it("updates font size", () => {
      getStore().setFontSize(16);
      expect(getStore().fontSize).toBe(16);
    });

    it("accepts zero and negative values (UI validation is elsewhere)", () => {
      getStore().setFontSize(0);
      expect(getStore().fontSize).toBe(0);

      getStore().setFontSize(-4);
      expect(getStore().fontSize).toBe(-4);
    });
  });

  describe("setIsSettingsOpen", () => {
    it("opens the settings dialog", () => {
      getStore().setIsSettingsOpen(true);
      expect(getStore().isSettingsOpen).toBe(true);
    });

    it("closes the settings dialog", () => {
      getStore().setIsSettingsOpen(true);
      getStore().setIsSettingsOpen(false);
      expect(getStore().isSettingsOpen).toBe(false);
    });
  });
});
