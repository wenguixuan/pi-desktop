/**
 * Unit tests for agent-store (useAgentStore).
 *
 * Tests cover:
 * - Initial state
 * - Basic state setters (setSessionId, setIsProcessing, etc.)
 * - Message CRUD (addMessage, updateLastAssistantMessage, appendToLastAssistantMessage)
 * - Tool execution lifecycle (addToolExecution, updateToolExecution, removeToolExecution)
 * - handleAgentEvent — the core event processing pipeline
 * - reset
 */
import { describe, it, expect, beforeEach } from "vitest";
import { useAgentStore } from "../agent-store";
import type { ForwardedAgentEvent } from "../../../main/agent/session-bridge";

// Helper to get fresh store state
function getStore() {
  return useAgentStore.getState();
}

// Helper to reset state between tests
function resetStore() {
  useAgentStore.getState().reset();
}

describe("useAgentStore", () => {
  beforeEach(() => {
    resetStore();
  });

  describe("initial state", () => {
    it("has default values", () => {
      const state = getStore();
      expect(state.sessionId).toBeNull();
      expect(state.isProcessing).toBe(false);
      expect(state.messages).toEqual([]);
      expect(state.toolExecutions).toEqual([]);
      expect(state.availableModels).toEqual([]);
      expect(state.currentModelId).toBeNull();
      expect(state.error).toBeNull();
    });
  });

  describe("setSessionId", () => {
    it("updates the session ID", () => {
      getStore().setSessionId("session-abc");
      expect(getStore().sessionId).toBe("session-abc");
    });

    it("accepts null to clear", () => {
      getStore().setSessionId("session-abc");
      getStore().setSessionId(null);
      expect(getStore().sessionId).toBeNull();
    });
  });

  describe("setIsProcessing", () => {
    it("toggles processing state", () => {
      getStore().setIsProcessing(true);
      expect(getStore().isProcessing).toBe(true);

      getStore().setIsProcessing(false);
      expect(getStore().isProcessing).toBe(false);
    });
  });

  describe("addMessage", () => {
    it("appends a message to the messages array", () => {
      const msg = {
        id: "msg-1",
        role: "user" as const,
        content: "Hello",
        timestamp: 1000,
      };

      getStore().addMessage(msg);
      expect(getStore().messages).toHaveLength(1);
      expect(getStore().messages[0]).toEqual(msg);
    });

    it("keeps messages in insertion order", () => {
      getStore().addMessage({
        id: "msg-1",
        role: "user" as const,
        content: "First",
        timestamp: 1000,
      });
      getStore().addMessage({
        id: "msg-2",
        role: "assistant" as const,
        content: "Second",
        timestamp: 2000,
      });

      expect(getStore().messages).toHaveLength(2);
      expect(getStore().messages[0].content).toBe("First");
      expect(getStore().messages[1].content).toBe("Second");
    });
  });

  describe("updateLastAssistantMessage", () => {
    it("replaces the content of the last assistant message", () => {
      getStore().addMessage({ id: "m1", role: "user", content: "Hi", timestamp: 1 });
      getStore().addMessage({
        id: "m2",
        role: "assistant",
        content: "Hel",
        timestamp: 2,
      });

      getStore().updateLastAssistantMessage("Hello there");
      expect(getStore().messages[1].content).toBe("Hello there");
    });

    it("does nothing when there are no assistant messages", () => {
      getStore().addMessage({ id: "m1", role: "user", content: "Hi", timestamp: 1 });
      getStore().updateLastAssistantMessage("Hello");
      expect(getStore().messages).toHaveLength(1);
    });

    it("targets only the last assistant message when multiple assistant messages exist", () => {
      getStore().addMessage({
        id: "m1",
        role: "assistant",
        content: "First reply",
        timestamp: 1,
      });
      getStore().addMessage({
        id: "m2",
        role: "assistant",
        content: "Second reply",
        timestamp: 2,
      });

      getStore().updateLastAssistantMessage("Updated second reply");
      expect(getStore().messages[0].content).toBe("First reply");
      expect(getStore().messages[1].content).toBe("Updated second reply");
    });
  });

  describe("appendToLastAssistantMessage", () => {
    it("appends delta to the last assistant message", () => {
      getStore().addMessage({ id: "m1", role: "user", content: "Hi", timestamp: 1 });
      getStore().addMessage({
        id: "m2",
        role: "assistant",
        content: "Hel",
        timestamp: 2,
      });

      getStore().appendToLastAssistantMessage("lo");
      expect(getStore().messages[1].content).toBe("Hello");
    });

    it("does nothing when there are no assistant messages", () => {
      getStore().addMessage({ id: "m1", role: "user", content: "Hi", timestamp: 1 });
      getStore().appendToLastAssistantMessage(" world");
      expect(getStore().messages[0].content).toBe("Hi");
    });
  });

  describe("tool executions", () => {
    it("adds a tool execution", () => {
      getStore().addToolExecution({
        id: "tool-1",
        toolName: "bash",
        args: { command: "ls" },
        status: "running",
      });

      expect(getStore().toolExecutions).toHaveLength(1);
      expect(getStore().toolExecutions[0].toolName).toBe("bash");
    });

    it("updates an existing tool execution", () => {
      getStore().addToolExecution({
        id: "tool-1",
        toolName: "bash",
        args: { command: "ls" },
        status: "running",
      });

      getStore().updateToolExecution("tool-1", {
        status: "completed",
        result: "file1.txt\nfile2.txt",
      });

      expect(getStore().toolExecutions[0].status).toBe("completed");
      expect(getStore().toolExecutions[0].result).toBe("file1.txt\nfile2.txt");
      expect(getStore().toolExecutions[0].toolName).toBe("bash"); // unchanged
    });

    it("removes a tool execution", () => {
      getStore().addToolExecution({
        id: "tool-1",
        toolName: "bash",
        args: { command: "ls" },
        status: "running",
      });
      getStore().addToolExecution({
        id: "tool-2",
        toolName: "read",
        args: { path: "test.ts" },
        status: "running",
      });

      getStore().removeToolExecution("tool-1");
      expect(getStore().toolExecutions).toHaveLength(1);
      expect(getStore().toolExecutions[0].id).toBe("tool-2");
    });
  });

  describe("setAvailableModels / setCurrentModelId", () => {
    it("sets available models", () => {
      const models = [
        { id: "m1", name: "Model 1", provider: "p1", fullId: "p1:m1" },
        { id: "m2", name: "Model 2", provider: "p2", fullId: "p2:m2" },
      ];

      getStore().setAvailableModels(models);
      expect(getStore().availableModels).toEqual(models);
    });

    it("sets the current model ID", () => {
      getStore().setCurrentModelId("anthropic:claude-sonnet-4");
      expect(getStore().currentModelId).toBe("anthropic:claude-sonnet-4");
    });
  });

  describe("setError", () => {
    it("sets an error message", () => {
      getStore().setError("Something went wrong");
      expect(getStore().error).toBe("Something went wrong");
    });

    it("clears the error with null", () => {
      getStore().setError("Something went wrong");
      getStore().setError(null);
      expect(getStore().error).toBeNull();
    });
  });

  describe("handleAgentEvent", () => {
    it("ignores events for a different sessionId", () => {
      getStore().setSessionId("current-session");
      getStore().handleAgentEvent({
        sessionId: "other-session",
        type: "agent_start",
        data: {},
      });

      expect(getStore().isProcessing).toBe(false);
    });

    it("sets isProcessing on agent_start", () => {
      getStore().setSessionId("s1");
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "agent_start",
        data: {},
      });

      expect(getStore().isProcessing).toBe(true);
      expect(getStore().error).toBeNull();
    });

    it("clears isProcessing on agent_end", () => {
      getStore().setSessionId("s1");
      getStore().setIsProcessing(true);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "agent_end",
        data: {},
      });

      expect(getStore().isProcessing).toBe(false);
    });

    it("appends delta on message_update with text_delta", () => {
      getStore().setSessionId("s1");
      getStore().addMessage({
        id: "m1",
        role: "assistant",
        content: "Hel",
        timestamp: 1,
      });

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "lo world",
        },
      });

      expect(getStore().messages[0].content).toBe("Hel lo world");
    });

    it("creates a new assistant message when there is none and delta arrives", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Hello",
        },
      });

      expect(getStore().messages).toHaveLength(1);
      expect(getStore().messages[0].role).toBe("assistant");
      expect(getStore().messages[0].content).toBe("Hello");
    });

    it("creates new assistant message on start event with delta", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "start",
          delta: "Hello",
        },
      });

      expect(getStore().messages).toHaveLength(1);
      expect(getStore().messages[0].content).toBe("Hello");
    });

    it("starts tool execution on tool_execution_start", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: {
          toolCallId: "tc-1",
          toolName: "bash",
          args: { command: "ls" },
        },
      });

      expect(getStore().toolExecutions).toHaveLength(1);
      expect(getStore().toolExecutions[0].id).toBe("tc-1");
      expect(getStore().toolExecutions[0].status).toBe("running");
    });

    it("completes a tool execution on tool_execution_end", () => {
      getStore().setSessionId("s1");
      // Start execution
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: { toolCallId: "tc-1", toolName: "bash", args: { command: "ls" } },
      });
      // Complete it
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_end",
        data: {
          toolCallId: "tc-1",
          isError: false,
          result: "file1.txt",
        },
      });

      expect(getStore().toolExecutions[0].status).toBe("completed");
      expect(getStore().toolExecutions[0].result).toBe("file1.txt");
    });

    it("marks tool execution as failed on error", () => {
      getStore().setSessionId("s1");
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: { toolCallId: "tc-1", toolName: "bash", args: { command: "ls" } },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_end",
        data: {
          toolCallId: "tc-1",
          isError: true,
          result: "Command not found",
        },
      });

      expect(getStore().toolExecutions[0].status).toBe("failed");
    });

    it("sets error on error event type", () => {
      getStore().setSessionId("s1");
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "error",
        data: { message: "API key not configured" },
      });

      expect(getStore().error).toBe("API key not configured");
      expect(getStore().isProcessing).toBe(false);
    });

    it("falls back to generic message when error event has no message", () => {
      getStore().setSessionId("s1");
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "error",
        data: {},
      });

      expect(getStore().error).toBe("An error occurred");
    });
  });

  describe("reset", () => {
    it("returns all state to initial defaults", () => {
      // Mutate the store extensively
      getStore().setSessionId("s1");
      getStore().setIsProcessing(true);
      getStore().addMessage({
        id: "m1",
        role: "user",
        content: "test",
        timestamp: 1,
      });
      getStore().addToolExecution({
        id: "t1",
        toolName: "bash",
        args: { command: "ls" },
        status: "running",
      });
      getStore().setAvailableModels([
        { id: "m1", name: "M1", provider: "p1", fullId: "p1:m1" },
      ]);
      getStore().setError("error");

      // Reset
      getStore().reset();

      const state = getStore();
      expect(state.sessionId).toBeNull();
      expect(state.isProcessing).toBe(false);
      expect(state.messages).toEqual([]);
      expect(state.toolExecutions).toEqual([]);
      expect(state.availableModels).toEqual([]);
      expect(state.currentModelId).toBeNull();
      expect(state.error).toBeNull();
    });
  });
});
