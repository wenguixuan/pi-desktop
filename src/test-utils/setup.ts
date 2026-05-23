/**
 * Global test setup for Vitest.
 *
 * - Extends expect with jest-dom matchers (toBeInTheDocument, etc.)
 * - Defines the global `window.electronAPI` mock for renderer tests
 * - Cleans up between tests
 */

import "@testing-library/jest-dom";

// ── Polyfill window.matchMedia ─────────────────────────────────────────────
// jsdom does not implement matchMedia. We provide a stub so useTheme and
// other hooks that query prefers-color-scheme don't crash.
import { vi, beforeEach } from "vitest";

if (!window.matchMedia) {
  Object.defineProperty(window, "matchMedia", {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}
import type { ElectronAPI } from "../preload/index";

function createMockElectronAPI(): ElectronAPI {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const noop = (..._args: unknown[]) => {};

  return {
    agent: {
      createSession: vi.fn<ElectronAPI["agent"]["createSession"]>().mockResolvedValue({
        ok: true,
        sessionId: "test-session-1",
      }),
      prompt: vi.fn<ElectronAPI["agent"]["prompt"]>().mockResolvedValue({
        ok: true,
      }),
      steer: vi.fn<ElectronAPI["agent"]["steer"]>().mockResolvedValue({ ok: true }),
      followUp: vi.fn<ElectronAPI["agent"]["followUp"]>().mockResolvedValue({ ok: true }),
      abort: vi.fn<ElectronAPI["agent"]["abort"]>().mockResolvedValue({ ok: true }),
      getModels: vi
        .fn<ElectronAPI["agent"]["getModels"]>()
        .mockResolvedValue({ ok: true, models: [] }),
      setModel: vi.fn<ElectronAPI["agent"]["setModel"]>().mockResolvedValue({ ok: true }),
      setThinkingLevel: vi
        .fn<ElectronAPI["agent"]["setThinkingLevel"]>()
        .mockResolvedValue({ ok: true }),
      setApiKey: vi.fn<ElectronAPI["agent"]["setApiKey"]>().mockResolvedValue({ ok: true }),
      dispose: vi.fn<ElectronAPI["agent"]["dispose"]>().mockResolvedValue({ ok: true }),
      getBaseCwd: vi
        .fn<ElectronAPI["agent"]["getBaseCwd"]>()
        .mockResolvedValue({ ok: true, cwd: "/test" }),
      onAgentEvent: vi
        .fn<ElectronAPI["agent"]["onAgentEvent"]>()
        .mockReturnValue(noop),
    },
    session: {
      listSessions: vi
        .fn<ElectronAPI["session"]["listSessions"]>()
        .mockResolvedValue({ ok: true, sessions: [] }),
      openSession: vi
        .fn<ElectronAPI["session"]["openSession"]>()
        .mockResolvedValue({ ok: true, sessionId: "test-session-1" }),
      forkSession: vi
        .fn<ElectronAPI["session"]["forkSession"]>()
        .mockResolvedValue({ ok: true, sessionId: "test-session-1" }),
      renameSession: vi
        .fn<ElectronAPI["session"]["renameSession"]>()
        .mockResolvedValue({ ok: true }),
      deleteSession: vi
        .fn<ElectronAPI["session"]["deleteSession"]>()
        .mockResolvedValue({ ok: true }),
      getSessionTree: vi
        .fn<ElectronAPI["session"]["getSessionTree"]>()
        .mockResolvedValue({ ok: true, tree: null }),
    },
    settings: {
      getSettings: vi
        .fn<ElectronAPI["settings"]["getSettings"]>()
        .mockResolvedValue({ theme: "system", fontSize: 14, thinkingLevel: "medium" }),
      updateSetting: vi
        .fn<ElectronAPI["settings"]["updateSetting"]>()
        .mockResolvedValue(undefined),
      getApiKeys: vi.fn<ElectronAPI["settings"]["getApiKeys"]>().mockResolvedValue({}),
      setApiKey: vi.fn<ElectronAPI["settings"]["setApiKey"]>().mockResolvedValue(undefined),
      selectDirectory: vi
        .fn<ElectronAPI["settings"]["selectDirectory"]>()
        .mockResolvedValue("/test/path"),
    },
    file: {
      readFile: vi.fn<ElectronAPI["file"]["readFile"]>().mockResolvedValue("file content"),
      readFileBase64: vi
        .fn<ElectronAPI["file"]["readFileBase64"]>()
        .mockResolvedValue("base64content"),
      exists: vi.fn<ElectronAPI["file"]["exists"]>().mockResolvedValue(true),
      listDirectory: vi
        .fn<ElectronAPI["file"]["listDirectory"]>()
        .mockResolvedValue([]),
      selectFile: vi
        .fn<ElectronAPI["file"]["selectFile"]>()
        .mockResolvedValue("/test/selected-file.ts"),
    },
  };
}

// Set up default mocks before each test
beforeEach(() => {
  // Reset mocks before assigning a fresh mock API
  const mockApi = createMockElectronAPI();
  (window as unknown as { electronAPI: ElectronAPI }).electronAPI = mockApi;
});

// Extend the Window interface
declare global {
  // eslint-disable-next-line @typescript-eslint/no-empty-object-type
  interface Window {
    electronAPI: ElectronAPI;
  }
}
