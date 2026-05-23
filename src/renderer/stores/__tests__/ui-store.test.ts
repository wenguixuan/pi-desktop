/**
 * Unit tests for ui-store (useUiStore).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { useUiStore } from "../ui-store";

function getStore() {
  return useUiStore.getState();
}

describe("useUiStore", () => {
  beforeEach(() => {
    useUiStore.setState({
      sidebarOpen: true,
      sidebarWidth: 280,
      activePanel: "chat",
    });
  });

  describe("initial state", () => {
    it("has default values", () => {
      const state = getStore();
      expect(state.sidebarOpen).toBe(true);
      expect(state.sidebarWidth).toBe(280);
      expect(state.activePanel).toBe("chat");
    });
  });

  describe("toggleSidebar", () => {
    it("closes the sidebar when open", () => {
      getStore().toggleSidebar();
      expect(getStore().sidebarOpen).toBe(false);
    });

    it("opens the sidebar when closed", () => {
      getStore().setSidebarOpen(false);
      getStore().toggleSidebar();
      expect(getStore().sidebarOpen).toBe(true);
    });
  });

  describe("setSidebarOpen", () => {
    it("sets sidebar open state", () => {
      getStore().setSidebarOpen(false);
      expect(getStore().sidebarOpen).toBe(false);

      getStore().setSidebarOpen(true);
      expect(getStore().sidebarOpen).toBe(true);
    });
  });

  describe("setSidebarWidth", () => {
    it("updates sidebar width", () => {
      getStore().setSidebarWidth(320);
      expect(getStore().sidebarWidth).toBe(320);
    });

    it("accepts zero or narrow widths", () => {
      getStore().setSidebarWidth(0);
      expect(getStore().sidebarWidth).toBe(0);
    });
  });

  describe("setActivePanel", () => {
    it.each(["chat", "settings", "terminal"] as const)("switches to %s", (panel) => {
      getStore().setActivePanel(panel);
      expect(getStore().activePanel).toBe(panel);
    });
  });
});
