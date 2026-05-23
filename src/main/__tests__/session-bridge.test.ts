/**
 * Unit tests for SessionBridge.
 *
 * SessionBridge subscribes to AgentSession events and forwards them
 * to renderer windows via webContents.send(). We mock the pi SDK's
 * session.subscribe() and Electron's BrowserWindow.getAllWindows().
 */
import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock Electron's BrowserWindow
const mockWebContents = {
  send: vi.fn(),
};

const mockBrowserWindow = {
  getAllWindows: vi.fn(),
  isDestroyed: vi.fn(),
  webContents: mockWebContents,
};

vi.mock("electron", () => ({
  BrowserWindow: {
    getAllWindows: () => mockBrowserWindow.getAllWindows(),
  },
}));

// Mock the event subscription
type SubscribeFn = (event: Record<string, unknown>) => void;
let subscribeCallback: SubscribeFn | null = null;

vi.mock("@mariozechner/pi-coding-agent", () => ({
  // Placeholder — we don't need the full SDK for this test
}));

describe("SessionBridge", () => {
  let SessionBridge: typeof import("../agent/session-bridge").SessionBridge;

  beforeEach(async () => {
    vi.clearAllMocks();
    subscribeCallback = null;

    // Fresh import
    const mod = await import("../agent/session-bridge");
    SessionBridge = mod.SessionBridge;

    // Reset mocks
    mockBrowserWindow.getAllWindows.mockReturnValue([mockBrowserWindow]);
    mockBrowserWindow.isDestroyed.mockReturnValue(false);
  });

  function createMockSession() {
    return {
      sessionId: "test-session-1",
      subscribe: vi.fn((cb: SubscribeFn) => {
        subscribeCallback = cb;
        return () => {
          subscribeCallback = null;
        };
      }),
    };
  }

  describe("constructor", () => {
    it("subscribes to session events", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      expect(mockSession.subscribe).toHaveBeenCalledTimes(1);
      expect(typeof mockSession.subscribe.mock.calls[0][0]).toBe("function");
      expect(subscribeCallback).not.toBeNull();

      bridge.dispose();
    });
  });

  describe("event transformation", () => {
    it("forwards agent_start event", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "agent_start",
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "agent_start",
        data: {},
      });

      bridge.dispose();
    });

    it("forwards agent_end event", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({ type: "agent_end" });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "agent_end",
        data: {},
      });

      bridge.dispose();
    });

    it("forwards turn_start event with turnIndex", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "turn_start",
        turnIndex: 0,
        timestamp: 1234567890,
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "turn_start",
        data: {
          turnIndex: 0,
        },
      });

      bridge.dispose();
    });

    it("forwards turn_start with incrementing turnIndex", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "turn_start",
        turnIndex: 0,
        timestamp: 1000,
      });
      subscribeCallback!({
        type: "turn_start",
        turnIndex: 1,
        timestamp: 2000,
      });

      expect(mockWebContents.send).toHaveBeenCalledTimes(2);
      expect(mockWebContents.send.mock.calls[0][1].data.turnIndex).toBe(0);
      expect(mockWebContents.send.mock.calls[1][1].data.turnIndex).toBe(1);

      bridge.dispose();
    });

    it("forwards tool_execution_start event", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "tool_execution_start",
        toolCallId: "tc-1",
        toolName: "bash",
        args: { command: "ls -la" },
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "tool_execution_start",
        data: {
          toolCallId: "tc-1",
          toolName: "bash",
          args: { command: "ls -la" },
        },
      });

      bridge.dispose();
    });

    it("forwards tool_execution_update with partialResult", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "tool_execution_update",
        toolCallId: "tc-1",
        partialResult: "file1.txt\n",
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "tool_execution_update",
        data: {
          toolCallId: "tc-1",
          partialResult: "file1.txt\n",
        },
      });

      bridge.dispose();
    });

    it("forwards tool_execution_end with result and isError", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "tool_execution_end",
        toolCallId: "tc-1",
        result: "file1.txt\nfile2.txt",
        isError: false,
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "tool_execution_end",
        data: {
          toolCallId: "tc-1",
          result: "file1.txt\nfile2.txt",
          isError: false,
        },
      });

      bridge.dispose();
    });

    it("forwards message_update with assistantMessageEvent", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "message_update",
        assistantMessageEvent: {
          type: "text_delta",
          delta: "Hello",
        },
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Hello",
        },
      });

      bridge.dispose();
    });

    it("skips message_update when assistantMessageEvent is undefined", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "message_update",
        // no assistantMessageEvent
      });

      expect(mockWebContents.send).not.toHaveBeenCalled();

      bridge.dispose();
    });

    it("forwards message_update with contentIndex from assistantMessageEvent", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "message_update",
        assistantMessageEvent: {
          type: "thinking_delta",
          delta: "thought",
          contentIndex: 0,
        },
      });

      expect(mockWebContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "thought",
          contentIndex: 0,
        },
      });

      bridge.dispose();
    });

    it("ignores unknown event types", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({
        type: "unknown_event_type",
      });

      expect(mockWebContents.send).not.toHaveBeenCalled();

      bridge.dispose();
    });

    it("broadcasts to multiple windows", () => {
      const win2 = {
        isDestroyed: vi.fn().mockReturnValue(false),
        webContents: { send: vi.fn() },
      };
      mockBrowserWindow.getAllWindows.mockReturnValue([mockBrowserWindow, win2]);

      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({ type: "agent_start" });

      expect(mockWebContents.send).toHaveBeenCalledTimes(1);
      expect(win2.webContents.send).toHaveBeenCalledTimes(1);
      expect(win2.webContents.send).toHaveBeenCalledWith("agent:event", {
        sessionId: "test-session-1",
        type: "agent_start",
        data: {},
      });

      bridge.dispose();
    });

    it("skips destroyed windows during broadcast", () => {
      mockBrowserWindow.isDestroyed.mockReturnValue(true);

      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      subscribeCallback!({ type: "agent_start" });

      expect(mockWebContents.send).not.toHaveBeenCalled();

      bridge.dispose();
    });
  });

  describe("dispose", () => {
    it("unsubscribes from session events", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      expect(subscribeCallback).not.toBeNull();

      bridge.dispose();

      // After dispose, the callback should be nulled out
      // and further events should not be forwarded
      expect(subscribeCallback).toBeNull();
    });

    it("is idempotent", () => {
      const mockSession = createMockSession();
      const bridge = new SessionBridge("test-session-1", mockSession as never);

      bridge.dispose();
      bridge.dispose(); // Should not throw

      expect(true).toBe(true);
    });
  });
});
