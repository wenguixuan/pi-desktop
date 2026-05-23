/**
 * Unit tests for session-store (useSessionStore).
 */
import { describe, it, expect, beforeEach } from "vitest";
import { useSessionStore } from "../session-store";

function getStore() {
  return useSessionStore.getState();
}

function createSession(id: string, overrides?: Record<string, unknown>) {
  return {
    id,
    name: `Session ${id}`,
    path: `/tmp/sessions/${id}`,
    lastModified: Date.now(),
    messageCount: 0,
    ...overrides,
  };
}

describe("useSessionStore", () => {
  beforeEach(() => {
    useSessionStore.setState({
      sessions: [],
      activeSessionId: null,
      isLoading: false,
    });
  });

  describe("initial state", () => {
    it("has default values", () => {
      const state = getStore();
      expect(state.sessions).toEqual([]);
      expect(state.activeSessionId).toBeNull();
      expect(state.isLoading).toBe(false);
    });
  });

  describe("setSessions", () => {
    it("replaces the sessions array", () => {
      const sessions = [createSession("s1"), createSession("s2")];
      getStore().setSessions(sessions);

      expect(getStore().sessions).toHaveLength(2);
      expect(getStore().sessions[0].id).toBe("s1");
      expect(getStore().sessions[1].id).toBe("s2");
    });

    it("accepts an empty array", () => {
      getStore().setSessions([]);
      expect(getStore().sessions).toEqual([]);
    });
  });

  describe("setActiveSessionId", () => {
    it("updates the active session ID", () => {
      getStore().setActiveSessionId("s1");
      expect(getStore().activeSessionId).toBe("s1");
    });

    it("accepts null to clear", () => {
      getStore().setActiveSessionId("s1");
      getStore().setActiveSessionId(null);
      expect(getStore().activeSessionId).toBeNull();
    });
  });

  describe("setIsLoading", () => {
    it("sets loading state", () => {
      getStore().setIsLoading(true);
      expect(getStore().isLoading).toBe(true);

      getStore().setIsLoading(false);
      expect(getStore().isLoading).toBe(false);
    });
  });
});
