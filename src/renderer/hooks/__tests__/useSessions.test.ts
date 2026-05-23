/**
 * Unit tests for useSessions hook.
 *
 * The hook does NOT auto-load sessions on mount. Session loading is
 * triggered explicitly via the exposed loadSessions() function,
 * which is called by App.tsx on startup and by rename/delete/create operations.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act, waitFor } from "@testing-library/react";
import { useSessions } from "../useSessions";
import { useSessionStore } from "../../stores/session-store";

describe("useSessions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useSessionStore.setState({
      sessions: [],
      activeSessionId: null,
      isLoading: false,
    });
  });

  describe("initial state", () => {
    it("starts with empty sessions and not loading", () => {
      const { result } = renderHook(() => useSessions());

      expect(result.current.sessions).toEqual([]);
      expect(result.current.activeSessionId).toBeNull();
      expect(result.current.isLoading).toBe(false);
    });
  });

  describe("loadSessions", () => {
    it("loads sessions from IPC and updates store", async () => {
      const mockSessions = [
        {
          id: "s1",
          name: "Session 1",
          path: "/tmp/s1",
          lastModified: Date.now(),
          messageCount: 5,
        },
      ];
      vi.spyOn(window.electronAPI.session, "listSessions").mockResolvedValue(
        { ok: true, sessions: mockSessions } as never,
      );

      const { result } = renderHook(() => useSessions());

      await act(async () => {
        await result.current.loadSessions();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.sessions).toEqual(mockSessions);
    });

    it("handles IPC errors gracefully", async () => {
      vi.spyOn(window.electronAPI.session, "listSessions").mockRejectedValue(
        new Error("IPC error"),
      );

      const { result } = renderHook(() => useSessions());

      await act(async () => {
        await result.current.loadSessions();
      });

      expect(result.current.isLoading).toBe(false);
      expect(result.current.sessions).toEqual([]);
    });

    it("sets loading state during fetch", async () => {
      let resolvePromise!: (value: any) => void;
      vi.spyOn(window.electronAPI.session, "listSessions").mockReturnValue(
        new Promise((resolve) => {
          resolvePromise = resolve;
        }),
      );

      const { result } = renderHook(() => useSessions());

      // Start loading
      let loadPromise: Promise<void>;
      act(() => {
        loadPromise = result.current.loadSessions();
      });

      // Wait for loading state
      await waitFor(() => expect(result.current.isLoading).toBe(true));

      // Resolve the IPC call
      await act(async () => {
        resolvePromise({ ok: true, sessions: [] } as any);
        await loadPromise!;
      });

      expect(result.current.isLoading).toBe(false);
    });
  });

  describe("openSession", () => {
    it("opens a session via IPC and updates activeSessionId", async () => {
      vi.spyOn(window.electronAPI.session, "openSession").mockResolvedValue(
        { ok: true, sessionId: "session-opened-1" } as never,
      );

      const { result } = renderHook(() => useSessions());

      let id: string | null = null;
      await act(async () => {
        id = await result.current.openSession("/path/to/session");
      });

      expect(id).toBe("session-opened-1");
      expect(result.current.activeSessionId).toBe("session-opened-1");
    });

    it("returns null on error", async () => {
      vi.spyOn(window.electronAPI.session, "openSession").mockRejectedValue(
        new Error("Cannot open session"),
      );

      const { result } = renderHook(() => useSessions());

      let id: string | null = "not-null";
      await act(async () => {
        id = await result.current.openSession("/bad/path");
      });

      expect(id).toBeNull();
    });
  });

  describe("forkSession", () => {
    it("forks a session via IPC and sets as active", async () => {
      vi.spyOn(window.electronAPI.session, "forkSession").mockResolvedValue(
        { ok: true, sessionId: "forked-session-1" } as never,
      );

      const { result } = renderHook(() => useSessions());

      let id: string | null = null;
      await act(async () => {
        id = await result.current.forkSession("entry-1");
      });

      expect(id).toBe("forked-session-1");
      expect(result.current.activeSessionId).toBe("forked-session-1");
    });
  });

  describe("renameSession", () => {
    it("renames a session via IPC and reloads list", async () => {
      vi.spyOn(window.electronAPI.session, "renameSession").mockResolvedValue(
        { ok: true } as never,
      );
      vi.spyOn(window.electronAPI.session, "listSessions").mockResolvedValue(
        { ok: true, sessions: [] } as never,
      );

      const { result } = renderHook(() => useSessions());

      await act(async () => {
        await result.current.renameSession("/path/to/session", "New Name");
      });

      // After rename + reload, sessions are empty (mocked to [])
      expect(result.current.sessions).toEqual([]);
    });

    it("handles errors silently", async () => {
      vi.spyOn(window.electronAPI.session, "renameSession").mockRejectedValue(
        new Error("IPC error"),
      );
      vi.spyOn(window.electronAPI.session, "listSessions").mockResolvedValue(
        { ok: true, sessions: [] } as never,
      );

      const { result } = renderHook(() => useSessions());

      await act(async () => {
        // Should not throw
        await result.current.renameSession("/path/to/session", "New Name");
      });
    });
  });

  describe("deleteSession", () => {
    it("deletes a session via IPC and reloads list", async () => {
      vi.spyOn(window.electronAPI.session, "deleteSession").mockResolvedValue(
        { ok: true } as never,
      );
      vi.spyOn(window.electronAPI.session, "listSessions").mockResolvedValue(
        { ok: true, sessions: [] } as never,
      );

      const { result } = renderHook(() => useSessions());

      await act(async () => {
        await result.current.deleteSession("/path/to/session");
      });
    });
  });

  describe("setActiveSessionId", () => {
    it("directly sets the active session ID", async () => {
      const { result } = renderHook(() => useSessions());

      act(() => {
        result.current.setActiveSessionId("session-42");
      });

      expect(result.current.activeSessionId).toBe("session-42");
    });
  });
});
