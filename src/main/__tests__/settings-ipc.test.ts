/**
 * Unit tests for settings IPC handlers.
 *
 * Verifies channel registration and that handlers delegate
 * to SettingsService correctly. Uses a temp settings path to
 * avoid contaminating the real settings file.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

vi.mock("electron", () => ({
  ipcMain: { handle: vi.fn() },
  dialog: {
    showOpenDialog: vi.fn().mockResolvedValue({
      canceled: false,
      filePaths: ["/selected/dir"],
    }),
  },
}));

import { ipcMain, dialog } from "electron";
import { registerSettingsIpc } from "../ipc/settings.ipc";

let tmpDir: string;
let settingsPath: string;

beforeEach(() => {
  tmpDir = join(
    tmpdir(),
    `pi-desktop-settings-ipc-test-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  mkdirSync(tmpDir, { recursive: true });
  settingsPath = join(tmpDir, "settings.json");
  vi.clearAllMocks();
});

afterEach(() => {
  try {
    rmSync(tmpDir, { recursive: true, force: true });
  } catch {
    // ignore cleanup errors
  }
});

/** Helper: find an IPC handler registered for the given channel name. */
function findHandler(channel: string) {
  const handler = (ipcMain.handle as ReturnType<typeof vi.fn>).mock.calls.find(
    (call: unknown[]) => (call as [string])[0] === channel,
  )?.[1];
  if (!handler) throw new Error(`No handler registered for channel "${channel}"`);
  return handler;
}

describe("settings IPC handlers", () => {
  it("registers all expected IPC channels", () => {
    registerSettingsIpc(settingsPath);

    const channels = (ipcMain.handle as ReturnType<typeof vi.fn>).mock.calls.map(
      (call: unknown[]) => (call as [string])[0],
    );
    expect(channels).toContain("settings:getSettings");
    expect(channels).toContain("settings:updateSetting");
    expect(channels).toContain("settings:getApiKeys");
    expect(channels).toContain("settings:setApiKey");
    expect(channels).toContain("settings:selectDirectory");
    expect(channels).toHaveLength(5);
  });

  describe("getSettings handler", () => {
    it("returns default settings", async () => {
      registerSettingsIpc(settingsPath);

      const result = await findHandler("settings:getSettings")({});

      expect(result).toEqual({
        theme: "system",
        fontSize: 14,
        thinkingLevel: "medium",
        workspace: "",
      });
    });
  });

  describe("updateSetting handler", () => {
    it("updates theme and subsequent getSettings reflects the change", async () => {
      registerSettingsIpc(settingsPath);

      await findHandler("settings:updateSetting")({}, "theme", "dark");

      const result = await findHandler("settings:getSettings")({});
      expect(result.theme).toBe("dark");
    });

    it("does not throw for unknown keys", async () => {
      registerSettingsIpc(settingsPath);

      await expect(
        findHandler("settings:updateSetting")({}, "unknownKey", "value"),
      ).resolves.toBeUndefined();
    });
  });

  describe("getApiKeys handler", () => {
    it("returns empty object", async () => {
      registerSettingsIpc(settingsPath);

      const result = await findHandler("settings:getApiKeys")({});
      expect(result).toEqual({});
    });
  });

  describe("setApiKey handler", () => {
    it("does not throw", async () => {
      registerSettingsIpc(settingsPath);

      await expect(
        findHandler("settings:setApiKey")({}, "anthropic", "sk-123"),
      ).resolves.toBeUndefined();
    });
  });

  describe("selectDirectory handler", () => {
    it("returns selected directory path", async () => {
      registerSettingsIpc(settingsPath);

      const result = await findHandler("settings:selectDirectory")({});
      expect(result).toBe("/selected/dir");
      expect(dialog.showOpenDialog).toHaveBeenCalledWith({
        properties: ["openDirectory"],
      });
    });
  });
});
