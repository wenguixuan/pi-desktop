/**
 * Unit tests for useTheme hook.
 *
 * useTheme applies a CSS class ('dark' or 'light') to document.documentElement
 * based on the theme setting in the store.
 *
 * window.matchMedia is polyfilled globally in test-utils/setup.ts.
 * Tests can override matchMedia per-suite via vi.spyOn.
 */
import { describe, it, expect, beforeEach, vi } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useTheme } from "../useTheme";
import { useSettingsStore } from "../../stores/settings-store";

/** Temporarily override window.matchMedia for a test */
function setMediaPrefersDark(prefersDark: boolean) {
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: prefersDark,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

describe("useTheme", () => {
  beforeEach(() => {
    useSettingsStore.setState({
      theme: "system",
      thinkingLevel: "medium",
      fontSize: 14,
      isSettingsOpen: false,
    });

    document.documentElement.classList.remove("dark", "light");

    // Restore the default matchMedia polyfill for each test
    vi.restoreAllMocks();
  });

  it("applies 'dark' class when theme is 'dark'", () => {
    useSettingsStore.getState().setTheme("dark");

    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });

  it("applies 'light' class when theme is 'light'", () => {
    useSettingsStore.getState().setTheme("light");

    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("applies 'dark' class when in system mode and OS prefers dark", () => {
    setMediaPrefersDark(true);

    useSettingsStore.getState().setTheme("system");
    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });

  it("applies 'light' class when in system mode and OS prefers light", () => {
    setMediaPrefersDark(false);

    useSettingsStore.getState().setTheme("system");
    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });

  it("reacts to store changes by re-applying theme", () => {
    useSettingsStore.getState().setTheme("light");
    const { rerender } = renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("light")).toBe(true);
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    act(() => {
      useSettingsStore.getState().setTheme("dark");
    });
    rerender();

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.classList.contains("light")).toBe(false);
  });

  it("removes 'dark' class when switching from dark to light", () => {
    useSettingsStore.getState().setTheme("dark");
    renderHook(() => useTheme());

    expect(document.documentElement.classList.contains("dark")).toBe(true);

    act(() => {
      useSettingsStore.getState().setTheme("light");
    });

    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });

  it("does not throw when no theme is set and stores default", () => {
    expect(() => {
      renderHook(() => useTheme());
    }).not.toThrow();

    // With default 'system' theme and light OS preference, 'light' class is added
    expect(document.documentElement.classList.contains("light")).toBe(true);
  });
});
