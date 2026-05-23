/**
 * Unit tests for useAgent hook.
 *
 * The hook depends on window.electronAPI (mocked in test setup)
 * and the Zustand agent-store. We use renderHook from
 * @testing-library/react to test the hook in isolation.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { useAgent } from "../useAgent";
import { useAgentStore } from "../../stores/agent-store";

// Helper to reset the store between tests
function resetAgentStore() {
  useAgentStore.getState().reset();
}

describe("useAgent", () => {
  beforeEach(() => {
    resetAgentStore();
    vi.clearAllMocks();
  });

  describe("initial state", () => {
    it("returns default values from the store", () => {
      const { result } = renderHook(() => useAgent());

      expect(result.current.sessionId).toBeNull();
      expect(result.current.isProcessing).toBe(false);
      expect(result.current.messages).toEqual([]);
      expect(result.current.toolExecutions).toEqual([]);
      expect(result.current.availableModels).toEqual([]);
      expect(result.current.currentModelId).toBeNull();
      expect(result.current.error).toBeNull();
    });
  });

  describe("createSession", () => {
    it("creates a session via IPC and updates store", async () => {
      const createSessionMock = vi.mocked(
        window.electronAPI.agent.createSession,
      );
      createSessionMock.mockResolvedValue({
        ok: true,
        sessionId: "new-session-42",
      });

      const { result } = renderHook(() => useAgent());

      let sessionId: string | null = null;
      await act(async () => {
        sessionId = await result.current.createSession({ cwd: "/test" });
      });

      expect(createSessionMock).toHaveBeenCalledWith({ cwd: "/test" });
      expect(sessionId).toBe("new-session-42");
      expect(result.current.sessionId).toBe("new-session-42");
    });

    it("sets error when session creation fails", async () => {
      const createSessionMock = vi.mocked(
        window.electronAPI.agent.createSession,
      );
      createSessionMock.mockResolvedValue({
        ok: false,
        error: "Provider not configured",
      });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.createSession({ cwd: "/test" });
      });

      expect(result.current.sessionId).toBeNull();
      expect(result.current.error).toBe("Provider not configured");
    });

    it("sets error when IPC throws", async () => {
      const createSessionMock = vi.mocked(
        window.electronAPI.agent.createSession,
      );
      createSessionMock.mockRejectedValue(new Error("IPC connection lost"));

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.createSession({ cwd: "/test" });
      });

      expect(result.current.error).toBe("IPC connection lost");
    });
  });

  describe("sendMessage", () => {
    it("sends a message via IPC and adds user message to store", async () => {
      useAgentStore.getState().setSessionId("session-1");

      const promptMock = vi.mocked(window.electronAPI.agent.prompt);
      promptMock.mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.sendMessage("Hello agent");
      });

      expect(promptMock).toHaveBeenCalledWith("session-1", "Hello agent", undefined);

      // Verify user message was added
      const messages = useAgentStore.getState().messages;
      expect(messages).toHaveLength(1);
      expect(messages[0].role).toBe("user");
      expect(messages[0].content).toBe("Hello agent");
    });

    it("does nothing when no session exists", async () => {
      const promptMock = vi.mocked(window.electronAPI.agent.prompt);

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.sendMessage("Hello");
      });

      expect(promptMock).not.toHaveBeenCalled();
    });

    it("does nothing for empty or whitespace-only messages", async () => {
      useAgentStore.getState().setSessionId("session-1");
      const promptMock = vi.mocked(window.electronAPI.agent.prompt);

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.sendMessage("");
      });
      await act(async () => {
        await result.current.sendMessage("   ");
      });

      expect(promptMock).not.toHaveBeenCalled();
    });

    it("sets error when prompt fails", async () => {
      useAgentStore.getState().setSessionId("session-1");
      const promptMock = vi.mocked(window.electronAPI.agent.prompt);
      promptMock.mockResolvedValue({ ok: false, error: "Session expired" });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.sendMessage("Hello");
      });

      expect(result.current.error).toBe("Session expired");
    });

    it("passes attached file paths to IPC prompt", async () => {
      useAgentStore.getState().setSessionId("session-1");

      const promptMock = vi.mocked(window.electronAPI.agent.prompt);
      promptMock.mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useAgent());

      const files = [
        { name: "diagram.png", path: "/path/to/diagram.png" },
        { name: "screenshot.jpg", path: "/path/to/screenshot.jpg" },
      ];

      await act(async () => {
        await result.current.sendMessage("Check these images", files);
      });

      expect(promptMock).toHaveBeenCalledWith(
        "session-1",
        "Check these images",
        { images: ["/path/to/diagram.png", "/path/to/screenshot.jpg"] },
      );

      // Verify the message content shows the file names
      const messages = useAgentStore.getState().messages;
      expect(messages).toHaveLength(1);
      expect(messages[0].content).toContain("Check these images");
      expect(messages[0].content).toContain("diagram.png");
      expect(messages[0].content).toContain("screenshot.jpg");
    });

    it("leaves isProcessing as true after sendMessage failure — managed by agent_end IPC event", async () => {
      useAgentStore.getState().setSessionId("session-1");
      const promptMock = vi.mocked(window.electronAPI.agent.prompt);
      promptMock.mockRejectedValue(new Error("Unexpected error"));

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.sendMessage("Hello");
      });

      // isProcessing is managed by IPC events (agent_start/agent_end),
      // not by the sendMessage finally block. It stays true until the
      // agent_end event arrives from the IPC channel.
      expect(result.current.isProcessing).toBe(true);
    });
  });

  describe("loadModels", () => {
    it("loads models from IPC and updates the store", async () => {
      const models = [
        { id: "m1", name: "Model 1", provider: "p1", fullId: "p1:m1" },
      ];
      const getModelsMock = vi.mocked(window.electronAPI.agent.getModels);
      getModelsMock.mockResolvedValue({ ok: true, models });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.loadModels();
      });

      expect(result.current.availableModels).toEqual(models);
    });

    it("does not throw when IPC fails silently", async () => {
      const getModelsMock = vi.mocked(window.electronAPI.agent.getModels);
      getModelsMock.mockRejectedValue(new Error("Not available"));

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.loadModels();
      });

      // Should not crash, models remain empty
      expect(result.current.availableModels).toEqual([]);
    });
  });

  describe("abort", () => {
    it("aborts via IPC and clears processing state", async () => {
      useAgentStore.getState().setSessionId("session-1");
      useAgentStore.getState().setIsProcessing(true);
      const abortMock = vi.mocked(window.electronAPI.agent.abort);
      abortMock.mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.abort();
      });

      expect(abortMock).toHaveBeenCalledWith("session-1");
      expect(result.current.isProcessing).toBe(false);
    });

    it("does nothing when no session exists", async () => {
      const abortMock = vi.mocked(window.electronAPI.agent.abort);

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.abort();
      });

      expect(abortMock).not.toHaveBeenCalled();
    });
  });

  describe("setCurrentModelId", () => {
    it("sets the model via IPC and updates store", async () => {
      useAgentStore.getState().setSessionId("session-1");
      const setModelMock = vi.mocked(window.electronAPI.agent.setModel);
      setModelMock.mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.setCurrentModelId("anthropic:claude-sonnet-4");
      });

      expect(setModelMock).toHaveBeenCalledWith(
        "session-1",
        "anthropic:claude-sonnet-4",
      );
      expect(result.current.currentModelId).toBe("anthropic:claude-sonnet-4");
    });

    it("does nothing when no session exists", async () => {
      const setModelMock = vi.mocked(window.electronAPI.agent.setModel);

      const { result } = renderHook(() => useAgent());

      await act(async () => {
        await result.current.setCurrentModelId("anthropic:claude-sonnet-4");
      });

      expect(setModelMock).not.toHaveBeenCalled();
    });
  });

  describe("event subscription", () => {
    it("subscribes to agent events on mount", () => {
      const onAgentEventMock = vi.mocked(
        window.electronAPI.agent.onAgentEvent,
      );
      onAgentEventMock.mockReturnValue(() => {});

      const { unmount } = renderHook(() => useAgent());

      expect(onAgentEventMock).toHaveBeenCalledTimes(1);
      expect(typeof onAgentEventMock.mock.calls[0][0]).toBe("function");

      // Cleanup
      unmount();
    });

    it("unsubscribes on unmount", () => {
      const unsubscribe = vi.fn();
      const onAgentEventMock = vi.mocked(
        window.electronAPI.agent.onAgentEvent,
      );
      onAgentEventMock.mockReturnValue(unsubscribe);

      const { unmount } = renderHook(() => useAgent());
      unmount();

      expect(unsubscribe).toHaveBeenCalledTimes(1);
    });
  });
});
