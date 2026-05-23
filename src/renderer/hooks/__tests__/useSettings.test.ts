/**
 * Unit tests for useSettings hook.
 *
 * Note: useSettings calls loadSettings() in a useEffect on mount,
 * which asynchronously reads settings from the IPC layer. We use
 * waitFor to let the async effect settle.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSettings } from "../useSettings";
import { useSettingsStore } from "../../stores/settings-store";

describe("useSettings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSettingsStore.setState({
      theme: "system",
      thinkingLevel: "medium",
      fontSize: 14,
      isSettingsOpen: false,
    });
  });

  describe("initial state after mount", () => {
    it("returns default values after the load effect settles", async () => {
      const { result } = renderHook(() => useSettings());

      // Wait for the async loadSettings effect to complete
      await waitFor(() => {
        expect(result.current.theme).toBe("system");
      });

      expect(result.current.thinkingLevel).toBe("medium");
      expect(result.current.fontSize).toBe(14);
    });
  });

  describe("setTheme", () => {
    it("updates theme and persists via IPC", async () => {
      const updateSettingMock = vi.mocked(
        window.electronAPI.settings.updateSetting,
      );
      updateSettingMock.mockResolvedValue(undefined);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => expect(result.current.theme).toBe("system"));

      await act(async () => {
        result.current.setTheme("dark");
      });

      expect(result.current.theme).toBe("dark");
      expect(updateSettingMock).toHaveBeenCalledWith("theme", "dark");
    });
  });

  describe("setThinkingLevel", () => {
    it("updates thinking level and persists", async () => {
      const updateSettingMock = vi.mocked(
        window.electronAPI.settings.updateSetting,
      );
      updateSettingMock.mockResolvedValue(undefined);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => expect(result.current.theme).toBe("system"));

      await act(async () => {
        result.current.setThinkingLevel("high");
      });

      expect(result.current.thinkingLevel).toBe("high");
      expect(updateSettingMock).toHaveBeenCalledWith(
        "thinkingLevel",
        "high",
      );
    });
  });

  describe("selectDirectory", () => {
    it("returns selected directory path", async () => {
      const selectDirectoryMock = vi.mocked(
        window.electronAPI.settings.selectDirectory,
      );
      selectDirectoryMock.mockResolvedValue("/selected/path");

      const { result } = renderHook(() => useSettings());

      await waitFor(() => expect(result.current.theme).toBe("system"));

      let path: string | null = null;
      await act(async () => {
        path = await result.current.selectDirectory();
      });

      expect(path).toBe("/selected/path");
    });

    it("returns null when dialog is cancelled", async () => {
      const selectDirectoryMock = vi.mocked(
        window.electronAPI.settings.selectDirectory,
      );
      selectDirectoryMock.mockResolvedValue(null);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => expect(result.current.theme).toBe("system"));

      let path: string | null = "/something";
      await act(async () => {
        path = await result.current.selectDirectory();
      });

      expect(path).toBeNull();
    });
  });

  describe("saveSetting", () => {
    it("persists arbitrary settings to IPC", async () => {
      const updateSettingMock = vi.mocked(
        window.electronAPI.settings.updateSetting,
      );
      updateSettingMock.mockResolvedValue(undefined);

      const { result } = renderHook(() => useSettings());

      await waitFor(() => expect(result.current.theme).toBe("system"));

      await act(async () => {
        await result.current.saveSetting("fontSize", 18);
      });

      expect(updateSettingMock).toHaveBeenCalledWith("fontSize", 18);
    });
  });
});
