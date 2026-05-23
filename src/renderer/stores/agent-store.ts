import { create } from "zustand";

/**
 * Agent state store — manages the current agent session state.
 *
 * Architecture: Zustand stores follow the Flux unidirectional data flow pattern.
 * All state mutations go through explicit actions, making state changes predictable.
 *
 * Streaming: events from the IPC channel (agent:event) are processed by handleAgentEvent,
 * which builds a structured timeline of StreamSegments per assistant message.
 *
 * StreamEvent Timeline Model (TAR-48):
 * The pi SDK emits message_update events carrying an AssistantMessageEvent with rich
 * streaming types: text_delta, thinking_delta, toolcall_*, etc. Each has a contentIndex
 * that maps to a content block in the assistant message. The timeline model captures
 * all these events in order, preserving the temporal interleaving of thinking, text,
 * and tool calls — enabling "交错渲染" (interleaved rendering) where each segment
 * type gets appropriate visual treatment.
 *
 * Turn tracking: The pi SDK emits turn_start events with a turnIndex for each new turn.
 * We use this turnId to correctly associate tool executions with their parent assistant
 * message, preventing "工具归属穿越" (tool ownership crossing over between turns) that
 * occurred with the earlier heuristic approach.
 */

/**
 * StreamSegment — a single content block in the assistant message timeline.
 *
 * These segments are ordered by contentIndex and represent the evolution of
 * the assistant's response over time. The interleaving is preserved so the
 * UI can render thinking blocks differently from text blocks.
 */
export interface StreamSegment {
  /** Type of content: thinking (model reasoning), text (response text) */
  type: "thinking" | "text";
  /** The index of this content block within the assistant message (from AssistantMessageEvent) */
  contentIndex: number;
  /** Accumulated content for this segment */
  content: string;
  /** Whether this segment has received its end event (text_end, thinking_end) */
  isComplete: boolean;
}

export interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
  /** The turn ID this message belongs to (set on assistant messages) */
  turnId?: number;
  /**
   * Structured timeline of stream segments (only for assistant messages).
   * Preserves the interleaved ordering of thinking, text, and tool calls.
   * Empty for user messages.
   */
  timeline?: StreamSegment[];
}

export interface ToolExecution {
  id: string;
  toolName: string;
  args: Record<string, unknown>;
  status: "running" | "completed" | "failed";
  output?: string;
  result?: unknown;
  /** The assistant message ID this tool execution belongs to */
  messageId?: string;
  /** The turn ID this tool execution belongs to (from SDK turn_start) */
  turnId: number;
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
  /** Current turn ID from the SDK's turn_start event. -1 = before first turn. */
  currentTurnId: number;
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
  setCurrentTurnId: (turnId: number) => void;
  addToolExecution: (execution: ToolExecution) => void;
  updateToolExecution: (
    id: string,
    updates: Partial<ToolExecution>,
  ) => void;
  removeToolExecution: (id: string) => void;
  /**
 * Process a forwarded agent event from the IPC channel.
 * Builds a structured StreamEvent timeline per assistant message.
 */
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
  currentTurnId: -1,
};

export const useAgentStore = create<AgentState & AgentActions>((set, get) => ({
  ...initialState,

  setSessionId: (sessionId) => set({ sessionId }),

  setIsProcessing: (isProcessing) => set({ isProcessing }),

  addMessage: (message) =>
    set((state) => ({
      messages: [
        ...state.messages,
        message.role === "assistant"
          ? { ...message, timeline: message.timeline ?? [] }
          : message,
      ],
    })),

  updateLastAssistantMessage: (content) =>
    set((state) => {
      const updated = [...state.messages];
      for (let i = updated.length - 1; i >= 0; i--) {
        if (updated[i]?.role === "assistant") {
          const existing = updated[i];
          updated[i] = {
            ...existing,
            content,
            // Keep timeline intact when explicitly updating content
          };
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
          const existing = updated[i];
          updated[i] = {
            ...existing,
            content: existing.content + delta,
            // Keep timeline intact
          };
          break;
        }
      }
      return { messages: updated };
    }),

  setAvailableModels: (availableModels) => set({ availableModels }),

  setCurrentModelId: (currentModelId) => set({ currentModelId }),

  setError: (error) => set({ error }),

  setCurrentTurnId: (turnId) => set({ currentTurnId: turnId }),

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
    // Only process events for the current session
    if (event.sessionId !== get().sessionId) return;

    switch (event.type) {
      case "turn_start": {
        // Increment internal turn counter on each turn_start.
        // The pi-agent-core SDK's turn_start event does NOT carry a turnIndex,
        // so we maintain our own monotonically increasing counter to distinguish
        // turns. This is critical for correct tool execution association:
        // without unique turn IDs, tool_execution_start for turn N may find an
        // assistant message from turn N-1 (both having turnId=undefined) and
        // incorrectly associate the tool with the wrong message.
        set((state) => ({ currentTurnId: state.currentTurnId + 1 }));
        break;
      }

      case "message_update": {
        const state = get();
        const { eventType, delta, contentIndex } = event.data as {
          eventType: string;
          delta?: string;
          contentIndex?: number;
        };

        // Handle the "start" event — creates the assistant message
        if (eventType === "start") {
          const newMsgId = `msg-${Date.now()}`;
          const timeline: StreamSegment[] = [];
          if (delta) {
            // Some providers send start with initial text content at index 0
            timeline.push({
              type: "text",
              contentIndex: 0,
              content: delta,
              isComplete: false,
            });
          }
          get().addMessage({
            id: newMsgId,
            role: "assistant",
            content: delta ?? "",
            timestamp: Date.now(),
            turnId: state.currentTurnId >= 0 ? state.currentTurnId : undefined,
            timeline,
          });

          // Associate tool executions for this turn that arrived before the
          // first streaming event (e.g. agent starts with a tool call)
          const unassigned = get().toolExecutions.filter(
            (e) => !e.messageId && e.turnId === state.currentTurnId,
          );
          unassigned.forEach((exec) => {
            get().updateToolExecution(exec.id, {
              messageId: newMsgId,
            });
          });
          break;
        }

        // Helper: find the assistant message for the current turn
        const currentMsg = (() => {
          const msgs = state.messages.filter(
            (m) => m.role === "assistant" &&
              (state.currentTurnId >= 0
                ? m.turnId === state.currentTurnId
                : true),
          );
          return msgs[msgs.length - 1];
        })();

        // Bail if no assistant message exists yet (shouldn't happen after "start")
        if (!currentMsg) {
          // Fallback: create message as last resort
          if (delta && (eventType === "text_delta" || eventType === "thinking_delta")) {
            const fallbackId = `msg-${Date.now()}`;
            const segType =
              eventType === "thinking_delta" ? ("thinking" as const) : ("text" as const);
            const seg: StreamSegment = {
              type: segType,
              contentIndex: contentIndex ?? 0,
              content: delta,
              isComplete: false,
            };
            get().addMessage({
              id: fallbackId,
              role: "assistant",
              content: segType === "text" ? delta : "",
              timestamp: Date.now(),
              turnId: state.currentTurnId >= 0 ? state.currentTurnId : undefined,
              timeline: [seg],
            });
          }
          break;
        }

        // Update the message's timeline with the streaming event
        const idx = state.messages.indexOf(currentMsg);
        if (idx < 0) break;

        const ci = contentIndex ?? 0;

        // Map event types to segment operations
        if (
          eventType === "thinking_delta" ||
          eventType === "thinking_start" ||
          eventType === "text_delta" ||
          eventType === "text_start"
        ) {
          // Determine segment type from event
          const segmentType =
            eventType.startsWith("thinking") ? "thinking" : "text";

          set((state) => {
            const updated = [...state.messages];
            const msg = { ...updated[idx] };
            const timeline = [...(msg.timeline ?? [])];

            // Find existing segment at this contentIndex for this type
            let seg = timeline.find(
              (s) => s.contentIndex === ci && s.type === segmentType,
            );

            if (seg) {
              // Append to existing segment
              seg = { ...seg, content: seg.content + (delta ?? "") };
              const segIdx = timeline.indexOf(
                timeline.find(
                  (s) => s.contentIndex === ci && s.type === segmentType,
                )!,
              );
              timeline[segIdx] = seg;
            } else {
              // Create new segment.
              // If there's existing plain content (from before timeline was introduced),
              // carry it forward as the segment's initial content.
              const existingContent =
                timeline.length === 0 && segmentType === "text"
                  ? msg.content
                  : "";
              timeline.push({
                type: segmentType,
                contentIndex: ci,
                content: existingContent + (delta ?? ""),
                isComplete: false,
              });
            }

            // Recompute content as concatenation of text segments (backward compat)
            const textContent = timeline
              .filter((s) => s.type === "text")
              .map((s) => s.content)
              .join("");

            msg.timeline = timeline;
            msg.content = textContent;
            updated[idx] = msg;
            return { messages: updated };
          });
        } else if (
          eventType === "thinking_end" ||
          eventType === "text_end"
        ) {
          const segmentType =
            eventType.startsWith("thinking") ? "thinking" : "text";

          set((state) => {
            const updated = [...state.messages];
            const msg = { ...updated[idx] };
            const timeline = [...(msg.timeline ?? [])];

            const segIdx = timeline.findIndex(
              (s) => s.contentIndex === ci && s.type === segmentType,
            );
            if (segIdx >= 0) {
              timeline[segIdx] = {
                ...timeline[segIdx],
                isComplete: true,
                content: timeline[segIdx].content + (delta ?? ""),
              };
            }

            const textContent = timeline
              .filter((s) => s.type === "text")
              .map((s) => s.content)
              .join("");

            msg.timeline = timeline;
            msg.content = textContent;
            updated[idx] = msg;
            return { messages: updated };
          });
        } else if (eventType === "done") {
          // Mark all incomplete segments as complete
          set((state) => {
            const updated = [...state.messages];
            const msg = { ...updated[idx] };
            const timeline = (msg.timeline ?? []).map((s) => ({
              ...s,
              isComplete: true,
            }));
            msg.timeline = timeline;
            updated[idx] = msg;
            return { messages: updated };
          });
        }
        break;
      }

      case "tool_execution_start": {
        const state = get();
        const { toolCallId, toolName, args } = event.data as {
          toolCallId: string;
          toolName: string;
          args: Record<string, unknown>;
        };

        // Find the assistant message for the current turn (if any exists yet)
        const turnAssistantMsgs = state.messages.filter(
          (m) => m.turnId === state.currentTurnId && m.role === "assistant",
        );
        const currentAssistantMsg = turnAssistantMsgs[turnAssistantMsgs.length - 1];

        get().addToolExecution({
          id: toolCallId,
          toolName,
          args,
          status: "running",
          turnId: state.currentTurnId,
          messageId: currentAssistantMsg?.id,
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
                : JSON.stringify(partialResult, null, 2),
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
