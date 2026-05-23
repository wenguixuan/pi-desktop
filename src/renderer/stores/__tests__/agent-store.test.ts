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
      expect(state.currentTurnId).toBe(-1);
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
        turnId: 0,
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
        turnId: 0,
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
        turnId: 0,
      });
      getStore().addToolExecution({
        id: "tool-2",
        toolName: "read",
        args: { path: "test.ts" },
        status: "running",
        turnId: 0,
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

  describe("setCurrentTurnId", () => {
    it("updates the current turn ID", () => {
      expect(getStore().currentTurnId).toBe(-1);
      getStore().setCurrentTurnId(0);
      expect(getStore().currentTurnId).toBe(0);
      getStore().setCurrentTurnId(1);
      expect(getStore().currentTurnId).toBe(1);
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

      expect(getStore().messages[0].content).toBe("Hello world");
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

    it("starts tool execution on tool_execution_start with turnId", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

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
      expect(getStore().toolExecutions[0].turnId).toBe(0);
      expect(getStore().toolExecutions[0].messageId).toBeUndefined();
    });

    it("completes a tool execution on tool_execution_end", () => {
      getStore().setSessionId("s1");
      // Start execution
      getStore().setCurrentTurnId(0);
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
      getStore().setCurrentTurnId(0);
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

    it("updates currentTurnId on turn_start event", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 0 },
      });

      expect(getStore().currentTurnId).toBe(0);
    });

    it("increments currentTurnId on successive turn_start events", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 0 },
      });
      expect(getStore().currentTurnId).toBe(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 1 },
      });
      expect(getStore().currentTurnId).toBe(1);
    });

    it("associates tool execution with turnId when turn_start precedes tool_execution_start", () => {
      getStore().setSessionId("s1");

      // Simulate a complete turn: turn_start → tool_execution_start → message_update
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 0 },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: { toolCallId: "tc-1", toolName: "bash", args: { command: "ls" } },
      });

      const toolExec = getStore().toolExecutions[0];
      expect(toolExec).toBeDefined();
      expect(toolExec.turnId).toBe(0);
      expect(toolExec.messageId).toBeUndefined(); // no assistant msg yet
    });

    it("associates tool execution with existing assistant message in same turn", () => {
      getStore().setSessionId("s1");

      // Simulate: turn_start → message_update (creates msg) → tool_execution_start
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 0 },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start", delta: "Here are the results" },
      });

      // Now the assistant message exists for turn 0
      const assistantMsg = getStore().messages[0];
      expect(assistantMsg.role).toBe("assistant");
      expect(assistantMsg.turnId).toBe(0);

      // Start a tool execution — should be associated with the existing message
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: { toolCallId: "tc-1", toolName: "bash", args: { command: "ls" } },
      });

      const toolExec = getStore().toolExecutions[0];
      expect(toolExec.turnId).toBe(0);
      expect(toolExec.messageId).toBe(assistantMsg.id);
    });

    it("assigns orphaned tool executions to new assistant message on message_update", () => {
      getStore().setSessionId("s1");

      // Simulate: turn_start → tool_execution_start (orphaned) → message_update (creates msg, assigns tools)
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "turn_start",
        data: { turnIndex: 0 },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "tool_execution_start",
        data: { toolCallId: "tc-1", toolName: "bash", args: { command: "ls" } },
      });

      expect(getStore().toolExecutions[0].messageId).toBeUndefined();

      // message_update arrives — should create msg and assign tc-1 to it
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start", delta: "Results:" },
      });

      const assistantMsg = getStore().messages[0];
      expect(assistantMsg.content).toBe("Results:");
      expect(getStore().toolExecutions[0].messageId).toBe(assistantMsg.id);
    });

    // ── StreamEvent Timeline Model Tests ───────────────────────────────────

    it("creates assistant message with timeline on 'start' event", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "start",
          delta: "Hello",
          contentIndex: 0,
        },
      });

      const msg = getStore().messages[0];
      expect(msg).toBeDefined();
      expect(msg.role).toBe("assistant");
      expect(msg.content).toBe("Hello");
      expect(msg.turnId).toBe(0);
      expect(msg.timeline).toBeDefined();
      expect(msg.timeline!.length).toBe(1);
      expect(msg.timeline![0].type).toBe("text");
      expect(msg.timeline![0].content).toBe("Hello");
      expect(msg.timeline![0].contentIndex).toBe(0);
      expect(msg.timeline![0].isComplete).toBe(false);
    });

    it("creates assistant message with empty timeline on 'start' without delta", () => {
      getStore().setSessionId("s1");

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      const msg = getStore().messages[0];
      expect(msg).toBeDefined();
      expect(msg.content).toBe("");
      expect(msg.timeline).toEqual([]);
    });

    it("appends thinking delta to timeline", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      // Start the message
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      // Send thinking delta
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "Let me think about this…",
          contentIndex: 0,
        },
      });

      const msg = getStore().messages[0];
      expect(msg.timeline!.length).toBe(1);
      expect(msg.timeline![0].type).toBe("thinking");
      expect(msg.timeline![0].content).toBe("Let me think about this…");
      expect(msg.timeline![0].contentIndex).toBe(0);
      expect(msg.timeline![0].isComplete).toBe(false);
      // content should be empty since only thinking segments exist
      expect(msg.content).toBe("");
    });

    it("appends text delta to timeline and updates content", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      // Start the message
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      // Send text delta
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Hello world",
          contentIndex: 0,
        },
      });

      const msg = getStore().messages[0];
      expect(msg.timeline!.length).toBe(1);
      expect(msg.timeline![0].type).toBe("text");
      expect(msg.timeline![0].content).toBe("Hello world");
      // content should reflect the text segment
      expect(msg.content).toBe("Hello world");
    });

    it("accumulates multiple thinking deltas into one segment", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "First thought",
          contentIndex: 0,
        },
      });

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "Second thought",
          contentIndex: 0,
        },
      });

      const msg = getStore().messages[0];
      expect(msg.timeline!.length).toBe(1);
      expect(msg.timeline![0].content).toBe("First thoughtSecond thought");
    });

    it("accumulates multiple text deltas into one segment", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Hello ",
          contentIndex: 0,
        },
      });

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "world",
          contentIndex: 0,
        },
      });

      const msg = getStore().messages[0];
      expect(msg.timeline!.length).toBe(1);
      expect(msg.content).toBe("Hello world");
    });

    it("marks thinking segment complete on thinking_end", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "thinking…",
          contentIndex: 0,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_end",
          delta: "",
          contentIndex: 0,
        },
      });

      expect(getStore().messages[0].timeline![0].isComplete).toBe(true);
    });

    it("marks all incomplete segments complete on 'done' event", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "thought",
          contentIndex: 0,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "text",
          contentIndex: 1,
        },
      });

      // Both segments incomplete before 'done'
      expect(getStore().messages[0].timeline![0].isComplete).toBe(false);
      expect(getStore().messages[0].timeline![1].isComplete).toBe(false);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "done" },
      });

      // Both now complete
      expect(getStore().messages[0].timeline![0].isComplete).toBe(true);
      expect(getStore().messages[0].timeline![1].isComplete).toBe(true);
    });

    it("preserves interleaved thinking and text segments in timeline order", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      // Simulate: thinking → text → thinking → text interleaving
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "Step 1: analyze…",
          contentIndex: 0,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Based on analysis, ",
          contentIndex: 1,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "thinking_delta",
          delta: "Step 2: verify…",
          contentIndex: 0,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "the answer is 42.",
          contentIndex: 1,
        },
      });

      const timeline = getStore().messages[0].timeline!;
      expect(timeline.length).toBe(2);

      // Thinking segment (contentIndex=0) accumulates both thinking deltas
      expect(timeline[0].type).toBe("thinking");
      expect(timeline[0].content).toBe("Step 1: analyze…Step 2: verify…");

      // Text segment (contentIndex=1) accumulates both text deltas
      expect(timeline[1].type).toBe("text");
      expect(timeline[1].content).toBe("Based on analysis, the answer is 42.");

      // content is concatenation of text segments
      expect(getStore().messages[0].content).toBe("Based on analysis, the answer is 42.");
    });

    it("handles contentIndex-based segments correctly", () => {
      getStore().setSessionId("s1");
      getStore().setCurrentTurnId(0);

      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: { eventType: "start" },
      });

      // Two separate text blocks at different content indices
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Block A",
          contentIndex: 0,
        },
      });
      getStore().handleAgentEvent({
        sessionId: "s1",
        type: "message_update",
        data: {
          eventType: "text_delta",
          delta: "Block B",
          contentIndex: 1,
        },
      });

      const timeline = getStore().messages[0].timeline!;
      expect(timeline.length).toBe(2);
      expect(timeline[0].contentIndex).toBe(0);
      expect(timeline[0].content).toBe("Block A");
      expect(timeline[1].contentIndex).toBe(1);
      expect(timeline[1].content).toBe("Block B");

      // content = concatenation of all text segments
      expect(getStore().messages[0].content).toBe("Block ABlock B");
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
        turnId: 0,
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
      expect(state.currentTurnId).toBe(-1);
    });
  });
});
