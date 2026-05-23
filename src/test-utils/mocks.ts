/**
 * Shared mock factories for pi-desktop unit tests.
 *
 * Provides factory functions for creating test fixtures and mock objects
 * used across multiple test suites, reducing duplication.
 */

import type {
  AgentState,
  Message,
  ToolExecution,
  ModelOption,
} from "@/stores/agent-store";
import type { SessionInfo } from "@/stores/session-store";
import type { ForwardedAgentEvent } from "../main/agent/session-bridge";
import type { ModelDescriptor } from "../main/agent/model-provider";

// ── Agent store fixtures ──────────────────────────────────────────────────

export function createMockMessage(overrides?: Partial<Message>): Message {
  return {
    id: `msg-${Date.now()}`,
    role: "user",
    content: "test message",
    timestamp: Date.now(),
    ...overrides,
  };
}

export function createMockAssistantMessage(
  overrides?: Partial<Message>,
): Message {
  return createMockMessage({ role: "assistant", content: "", ...overrides });
}

export function createMockToolExecution(
  overrides?: Partial<ToolExecution>,
): ToolExecution {
  return {
    id: "tool-1",
    toolName: "read",
    args: { path: "/test/file.ts" },
    status: "running",
    turnId: 0,
    ...overrides,
  };
}

export function createMockModelOption(
  overrides?: Partial<ModelOption>,
): ModelOption {
  return {
    id: "claude-sonnet-4",
    name: "Claude Sonnet 4",
    provider: "anthropic",
    fullId: "anthropic:claude-sonnet-4",
    ...overrides,
  };
}

export function createMockAgentState(
  overrides?: Partial<AgentState>,
): AgentState {
  return {
    sessionId: null,
    isProcessing: false,
    messages: [],
    toolExecutions: [],
    availableModels: [],
    currentModelId: null,
    error: null,
    ...overrides,
  };
}

// ── Session store fixtures ────────────────────────────────────────────────

export function createMockSessionInfo(
  overrides?: Partial<SessionInfo>,
): SessionInfo {
  return {
    id: "session-1",
    name: "Test Session",
    path: "/tmp/sessions/session-1",
    lastModified: Date.now(),
    messageCount: 5,
    ...overrides,
  };
}

// ── Agent event fixtures ──────────────────────────────────────────────────

export function createMockAgentEvent(
  overrides?: Partial<ForwardedAgentEvent>,
): ForwardedAgentEvent {
  return {
    sessionId: "test-session-1",
    type: "agent_start",
    data: {},
    ...overrides,
  };
}

// ── Model provider fixtures ───────────────────────────────────────────────

export function createMockModelDescriptor(
  overrides?: Partial<ModelDescriptor>,
): ModelDescriptor {
  return {
    id: "claude-sonnet-4-20250506",
    name: "Claude Sonnet 4",
    provider: "anthropic",
    fullId: "anthropic:claude-sonnet-4-20250506",
    hasAuth: true,
    ...overrides,
  };
}
