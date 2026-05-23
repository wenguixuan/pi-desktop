/**
 * Unit tests for file IPC handlers.
 *
 * Tests verify that the IPC handlers correctly delegate to fs/promises.
 * We mock both electron's ipcMain and fs/promises.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Use vi.hoisted so mock objects are available when vi.mock factories run
const mockFs = vi.hoisted(() => ({
  readFile: vi.fn(),
  access: vi.fn(),
  readdir: vi.fn(),
}));

vi.mock("fs/promises", () => ({
  default: mockFs,
  ...mockFs,
}));

vi.mock("electron", () => ({
  ipcMain: { handle: vi.fn() },
}));

import { ipcMain } from "electron";
import { registerFileIpc } from "../ipc/file.ipc";

const mockHandle = ipcMain.handle as ReturnType<typeof vi.fn>;

describe("file IPC handlers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("registers all expected IPC channels", () => {
    registerFileIpc();

    const channels = mockHandle.mock.calls.map(
      (call: unknown[]) => (call as [string])[0],
    );
    expect(channels).toEqual([
      "file:readFile",
      "file:readFileBase64",
      "file:exists",
      "file:listDirectory",
    ]);
  });

  it("returns file content as string", async () => {
    registerFileIpc();
    const handler = getHandler("file:readFile");
    mockFs.readFile.mockResolvedValue("file content");

    const result = await handler({}, "/path/to/file.ts");

    expect(result).toBe("file content");
    expect(mockFs.readFile).toHaveBeenCalledWith("/path/to/file.ts", "utf-8");
  });

  it("re-throws fs errors from readFile", async () => {
    registerFileIpc();
    const handler = getHandler("file:readFile");
    mockFs.readFile.mockRejectedValue(new Error("ENOENT: file not found"));

    await expect(handler({}, "/nonexistent.ts")).rejects.toThrow("ENOENT");
  });

  it("returns base64-encoded content", async () => {
    registerFileIpc();
    const handler = getHandler("file:readFileBase64");
    mockFs.readFile.mockResolvedValue(Buffer.from("hello"));

    const result = await handler({}, "/path/to/image.png");

    expect(result).toBe("aGVsbG8=");
  });

  it("returns true when file exists", async () => {
    registerFileIpc();
    const handler = getHandler("file:exists");
    mockFs.access.mockResolvedValue(undefined);

    const result = await handler({}, "/path/to/file.ts");

    expect(result).toBe(true);
  });

  it("returns false when file does not exist", async () => {
    registerFileIpc();
    const handler = getHandler("file:exists");
    mockFs.access.mockRejectedValue(new Error("ENOENT"));

    const result = await handler({}, "/nonexistent.ts");

    expect(result).toBe(false);
  });

  it("returns directory entries", async () => {
    registerFileIpc();
    const handler = getHandler("file:listDirectory");
    mockFs.readdir.mockResolvedValue([
      { name: "file1.ts", isDirectory: () => false, isFile: () => true },
      { name: "subdir", isDirectory: () => true, isFile: () => false },
    ]);

    const result = await handler({}, "/path/to/dir");

    expect(result).toEqual([
      { name: "file1.ts", isDirectory: false, isFile: true },
      { name: "subdir", isDirectory: true, isFile: false },
    ]);
  });
});

/** Helper: get handler by channel name */
function getHandler(channel: string) {
  const call = mockHandle.mock.calls.find(
    (c: unknown[]) => (c as [string, Function])[0] === channel,
  );
  if (!call) throw new Error(`Handler not found for channel: ${channel}`);
  return call[1] as (...args: unknown[]) => unknown;
}
