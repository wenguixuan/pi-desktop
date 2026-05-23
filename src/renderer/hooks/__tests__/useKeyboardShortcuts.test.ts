/**
 * Unit tests for useKeyboardShortcuts hook.
 *
 * Architecture:
 * - The hook registers Mousetrap bindings on mount and tears them down on unmount.
 * - We test that each shortcut registers the correct binding via the mocked Mousetrap.
 * - For integration-style tests, we capture the callbacks and verify store mutations.
 * - Mousetrap is mocked at the module level to prevent real keyboard listener setup.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { renderHook } from "@testing-library/react";
import Mousetrap from "mousetrap";
import { useUiStore } from "../../stores/ui-store";
import { useSettingsStore } from "../../stores/settings-store";
import { useSessionStore } from "../../stores/session-store";
import { useAgentStore } from "../../stores/agent-store";
import { useKeyboardShortcuts } from "../useKeyboardShortcuts";

// ── Mocks ──

const mockBind = vi.fn().mockReturnThis();
const mockReset = vi.fn();

const mockMousetrapInstance = {
  bind: mockBind,
  reset: mockReset,
};

function MousetrapConstructor() {
  return mockMousetrapInstance;
}

vi.mock("mousetrap", () => ({
  default: MousetrapConstructor,
}));

// Store reference helpers
function resetStores() {
  useUiStore.setState({
    sidebarOpen: true,
    sidebarWidth: 280,
    activePanel: "chat",
    inputFocusRequest: 0,
    isSearchingSessions: false,
  });
  useSettingsStore.setState({
    theme: "system",
    thinkingLevel: "medium",
    fontSize: 14,
    isSettingsOpen: false,
  });
  useSessionStore.setState({
    sessions: [],
    activeSessionId: null,
    isLoading: false,
  });
  useAgentStore.setState({
    sessionId: null,
    isProcessing: false,
    messages: [],
    toolExecutions: [],
    availableModels: [],
    currentModelId: null,
    error: null,
  });
}

function getBoundCallbacks(): Map<string, () => boolean> {
  const callbacks = new Map<string, () => boolean>();
  for (const call of mockBind.mock.calls) {
    const keys: string[] = Array.isArray(call[0]) ? call[0] : [call[0]];
    const cb = call[1] as () => boolean;
    for (const key of keys) {
      callbacks.set(key, cb);
    }
  }
  return callbacks;
}

beforeEach(() => {
  vi.clearAllMocks();
  resetStores();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("useKeyboardShortcuts", () => {
  it("creates a Mousetrap instance on mount and registers bindings", () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts());
    // MousetrapConstructor is a plain function, not a spy. Verify via side effect: bind was called.
    expect(mockBind).toHaveBeenCalled();
    expect(mockReset).not.toHaveBeenCalled();
    unmount();
    expect(mockReset).toHaveBeenCalledOnce();
  });

  it("registers all defined shortcuts on mount", () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts());
    const expectedBindings = [
      "mod+k",
      "mod+enter",
      "mod+shift+f",
      "mod+,",
      "esc",
      "mod+shift+n",
      "mod+[",
      "mod+]",
    ];
    for (const binding of expectedBindings) {
      expect(mockBind).toHaveBeenCalledWith(
        [binding],
        expect.any(Function),
      );
    }
    unmount();
  });

  it("resets Mousetrap bindings on unmount", () => {
    const { unmount } = renderHook(() => useKeyboardShortcuts());
    unmount();
    expect(mockReset).toHaveBeenCalledOnce();
  });
});

describe("shortcut actions", () => {
  it("mod+k calls requestInputFocus", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+k");
    expect(cb).toBeDefined();

    cb!();
    expect(useUiStore.getState().inputFocusRequest).toBe(1);

    cb!();
    expect(useUiStore.getState().inputFocusRequest).toBe(2);
  });

  it("mod+enter calls requestInputFocus", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+enter");
    expect(cb).toBeDefined();

    cb!();
    expect(useUiStore.getState().inputFocusRequest).toBe(1);

    cb!();
    expect(useUiStore.getState().inputFocusRequest).toBe(2);
  });

  it("mod+shift+f toggles search mode", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+shift+f");
    expect(cb).toBeDefined();

    expect(useUiStore.getState().isSearchingSessions).toBe(false);
    cb!();
    expect(useUiStore.getState().isSearchingSessions).toBe(true);
    cb!();
    expect(useUiStore.getState().isSearchingSessions).toBe(false);
  });

  it("mod+, opens settings", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+,");
    expect(cb).toBeDefined();

    expect(useSettingsStore.getState().isSettingsOpen).toBe(false);
    cb!();
    expect(useSettingsStore.getState().isSettingsOpen).toBe(true);
  });

  it("esc closes settings when settings are open", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("esc");
    expect(cb).toBeDefined();

    useSettingsStore.getState().setIsSettingsOpen(true);
    expect(useSettingsStore.getState().isSettingsOpen).toBe(true);

    cb!();
    expect(useSettingsStore.getState().isSettingsOpen).toBe(false);
  });

  it("esc dismisses search when search is active (settings not open)", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("esc");
    expect(cb).toBeDefined();

    useUiStore.getState().setSearchSessions(true);
    expect(useUiStore.getState().isSearchingSessions).toBe(true);

    cb!();
    expect(useUiStore.getState().isSearchingSessions).toBe(false);
  });

  it("esc prioritizes closing settings over dismissing search", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("esc");
    expect(cb).toBeDefined();

    useSettingsStore.getState().setIsSettingsOpen(true);
    useUiStore.getState().setSearchSessions(true);

    cb!();
    // Settings should be closed, search should still be active
    expect(useSettingsStore.getState().isSettingsOpen).toBe(false);
    expect(useUiStore.getState().isSearchingSessions).toBe(true);
  });
});

describe("session navigation", () => {
  it("mod+[ navigates to previous session", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+[");
    expect(cb).toBeDefined();

    useSessionStore.getState().setSessions([
      { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
      { id: "s2", name: "S2", path: "/p2", lastModified: 2, messageCount: 0 },
      { id: "s3", name: "S3", path: "/p3", lastModified: 3, messageCount: 0 },
    ]);
    useSessionStore.getState().setActiveSessionId("s3");

    cb!();
    expect(useSessionStore.getState().activeSessionId).toBe("s2");
  });

  it("mod+] navigates to next session", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+]");
    expect(cb).toBeDefined();

    useSessionStore.getState().setSessions([
      { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
      { id: "s2", name: "S2", path: "/p2", lastModified: 2, messageCount: 0 },
      { id: "s3", name: "S3", path: "/p3", lastModified: 3, messageCount: 0 },
    ]);
    useSessionStore.getState().setActiveSessionId("s1");

    cb!();
    expect(useSessionStore.getState().activeSessionId).toBe("s2");
  });

  it("mod+[ does not navigate below first session", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+[");
    expect(cb).toBeDefined();

    useSessionStore.getState().setSessions([
      { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
    ]);
    useSessionStore.getState().setActiveSessionId("s1");

    cb!();
    expect(useSessionStore.getState().activeSessionId).toBe("s1");
  });

  it("mod+] does not navigate above last session", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+]");
    expect(cb).toBeDefined();

    useSessionStore.getState().setSessions([
      { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
    ]);
    useSessionStore.getState().setActiveSessionId("s1");

    cb!();
    expect(useSessionStore.getState().activeSessionId).toBe("s1");
  });

  it("mod+[ does nothing when no session is active", () => {
    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+[");
    expect(cb).toBeDefined();

    useSessionStore.getState().setSessions([
      { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
    ]);
    // No active session
    useSessionStore.getState().setActiveSessionId(null);

    cb!();
    expect(useSessionStore.getState().activeSessionId).toBeNull();
  });
});

describe("new session shortcut", () => {
  it("mod+shift+n creates a new session via IPC", async () => {
    // Override window.electronAPI mocks before rendering
    const mockGetBaseCwd = vi.fn().mockResolvedValue({
      ok: true,
      cwd: "/test/cwd",
    });
    const mockCreateSession = vi.fn().mockResolvedValue({
      ok: true,
      sessionId: "new-session-1",
    });
    const mockListSessions = vi.fn().mockResolvedValue({
      ok: true,
      sessions: [
        { id: "s1", name: "S1", path: "/p1", lastModified: 1, messageCount: 0 },
      ],
    });

    window.electronAPI.agent.getBaseCwd = mockGetBaseCwd as never;
    window.electronAPI.agent.createSession = mockCreateSession as never;
    window.electronAPI.session.listSessions = mockListSessions as never;

    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+shift+n");
    expect(cb).toBeDefined();

    await cb!();

    expect(mockGetBaseCwd).toHaveBeenCalledOnce();
    expect(mockCreateSession).toHaveBeenCalledWith({ cwd: "/test/cwd" });
    expect(useSessionStore.getState().activeSessionId).toBe("new-session-1");
    expect(mockListSessions).toHaveBeenCalledOnce();
    expect(useSessionStore.getState().sessions).toHaveLength(1);
  });

  it("mod+shift+n silently fails when getBaseCwd errors", async () => {
    (window.electronAPI.agent.getBaseCwd as vi.Mock) = vi
      .fn()
      .mockResolvedValue({ ok: false, error: "no cwd" });

    renderHook(() => useKeyboardShortcuts());
    const callbacks = getBoundCallbacks();
    const cb = callbacks.get("mod+shift+n");
    expect(cb).toBeDefined();

    await cb!();

    expect(useAgentStore.getState().sessionId).toBeNull();
  });
});
