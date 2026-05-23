import { create } from "zustand";

/**
 * Agent state store — manages the current agent session state.
 *
 * Architecture: Zustand stores follow the Flux unidirectional data flow pattern.
 * All state mutations go through explicit actions, making state changes predictable.
 *
 * Streaming: events from the IPC channel (agent:event) are processed by handleAgentEvent,
 * which updates messages, tool executions, and processing state in real time.
 */

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface ToolExecution {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  status: "running" | "completed" | "failed";
  output?: string;
  result?: unknown;
}

export interface ModelOption {
  id: string;
  name: string;
  provider: string;
  fullId: string;
}

export interface AgentState {
  sessionId: string | null;
  isProcessing: boolean;
  messages: Message[];
  toolExecutions: ToolExecution[];
  availableModels: ModelOption[];
  currentModelId: string | null;
  error: string | null;
}

export interface AgentActions {
  setSessionId: (sessionId: string | null) => void;
  setIsProcessing: (isProcessing: boolean) => void;
  addMessage: (message: Message) => void;
  updateLastAssistantMessage: (content: string) => void;
  appendToLastAssistantMessage: (delta: string) => void;
  setAvailableModels: (models: ModelOption[]) => void;
  setCurrentModelId: (modelId: string) => void;
  setError: (error: string | null) => void;
  addToolExecution: (execution: ToolExecution) => void;
  updateToolExecution: (
    id: string,
    updates: Partial<ToolExecution>,
  ) => void;
  removeToolExecution: (id: string) => void;
  /** Process a forwarded agent event from the IPC channel */
  handleAgentEvent: (event: {
    sessionId: string;
    type: string;
    data: Record<string, unknown>;
  }) => void;
  reset: () => void;
}

const initialState: AgentState = {
  sessionId: null,
  isProcessing: false,
  messages: [],
  toolExecutions: [],
  availableModels: [],
  currentModelId: null,
  error: null,
};

export const useAgentStore = create<AgentState & AgentActions>((set, get) => ({
  ...initialState,

  setSessionId: (sessionId) => set({ sessionId }),

  setIsProcessing: (isProcessing) => set({ isProcessing }),

  addMessage: (message) =>
    set((state) => ({ messages: [...state.messages, message] })),

  updateLastAssistantMessage: (content) =>
    set((state) => {
      const updated = [...state.messages];
      for (let i = updated.length - 1; i >= 0; i--) {
        if (updated[i]?.role === "assistant") {
          updated[i] = { ...updated[i], content };
          break;
        }
      }
      return { messages: updated };
    }),

  appendToLastAssistantMessage: (delta) =>
    set((state) => {
      const updated = [...state.messages];
      for (let i = updated.length - 1; i >= 0; i--) {
        if (updated[i]?.role === "assistant") {
          updated[i] = {
            ...updated[i],
            content: updated[i].content + delta,
          };
          break;
        }
      }
      return { messages: updated };
    }),

  setAvailableModels: (availableModels) => set({ availableModels }),

  setCurrentModelId: (currentModelId) => set({ currentModelId }),

  setError: (error) => set({ error }),

  addToolExecution: (execution) =>
    set((state) => ({
      toolExecutions: [...state.toolExecutions, execution],
    })),

  updateToolExecution: (id, updates) =>
    set((state) => ({
      toolExecutions: state.toolExecutions.map((te) =>
        te.id === id ? { ...te, ...updates } : te,
      ),
    })),

  removeToolExecution: (id) =>
    set((state) => ({
      toolExecutions: state.toolExecutions.filter((te) => te.id !== id),
    })),

  handleAgentEvent: (event) => {
    const state = get();

    // Only process events for the current session
    if (event.sessionId !== state.sessionId) return;

    switch (event.type) {
      case "message_update": {
        const { eventType, delta } = event.data as {
          eventType: string;
          delta?: string;
        };
        if (
          (eventType === "text_delta" || eventType === "start") &&
          delta
        ) {
          const lastMsg = state.messages[state.messages.length - 1];
          if (lastMsg && lastMsg.role === "assistant") {
            get().appendToLastAssistantMessage(delta);
          } else {
            get().addMessage({
              id: `msg-${Date.now()}`,
              role: "assistant",
              content: delta,
              timestamp: Date.now(),
            });
          }
        }
        break;
      }

      case "tool_execution_start": {
        const { toolCallId, toolName, args } = event.data as {
          toolCallId: string;
          toolName: string;
          args: Record<string, unknown>;
        };
        get().addToolExecution({
          id: toolCallId,
          toolName,
          args,
          status: "running",
        });
        break;
      }

      case "tool_execution_update": {
        const { toolCallId } = event.data as { toolCallId: string };
        const partialResult = event.data.partialResult;
        if (toolCallId && partialResult !== undefined) {
          get().updateToolExecution(toolCallId, {
            output:
              typeof partialResult === "string"
                ? partialResult
                : String(partialResult),
          });
        }
        break;
      }

      case "tool_execution_end": {
        const { toolCallId, isError, result } = event.data as {
          toolCallId: string;
          isError: boolean;
          result: unknown;
        };
        if (toolCallId) {
          get().updateToolExecution(toolCallId, {
            status: isError ? "failed" : "completed",
            result,
          });
        }
        break;
      }

      case "agent_start":
        get().setIsProcessing(true);
        get().setError(null);
        break;

      case "agent_end":
        get().setIsProcessing(false);
        break;

      case "error":
        get().setError(
          (event.data?.message as string) ?? "An error occurred",
        );
        get().setIsProcessing(false);
        break;
    }
  },

  reset: () => set({ ...initialState }),
}));
