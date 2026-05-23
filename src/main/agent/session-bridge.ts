/**
 * SessionBridge — bridges pi SDK agent session events to the Electron IPC layer.
 *
 * Architecture: Observer pattern. Subscribes to AgentSession events
 * and forwards them as structured messages to all renderer BrowserWindows
 * via webContents.send().
 */
import { BrowserWindow } from "electron";
import type { AgentSession } from "@mariozechner/pi-coding-agent";

export interface ForwardedAgentEvent {
  sessionId: string;
  type:
    | "message_update"
    | "tool_execution_start"
    | "tool_execution_update"
    | "tool_execution_end"
    | "agent_start"
    | "agent_end"
    | "turn_start"
    | "error";
  data: Record<string, unknown>;
}

export class SessionBridge {
  private sessionId: string;
  private unsubscribe: (() => void) | null = null;

  constructor(sessionId: string, session: AgentSession) {
    this.sessionId = sessionId;

    this.unsubscribe = session.subscribe((event) => {
      const forwarded = this.transformEvent(event);
      if (forwarded) {
        this.broadcast(forwarded);
      }
    });
  }

  /**
   * Transform an AgentSessionEvent into a ForwardedAgentEvent.
   * Returns null for events that don't need UI updates.
   */
  private transformEvent(
    // Use a generic shape since the full type is complex
    event: { type: string; [key: string]: unknown },
  ): ForwardedAgentEvent | null {
    switch (event.type) {
      case "message_update": {
        const assistantMsgEvent = event.assistantMessageEvent as
          | { type: string; delta?: string; contentIndex?: number; [key: string]: unknown }
          | undefined;
        if (!assistantMsgEvent) return null;

        return {
          sessionId: this.sessionId,
          type: "message_update",
          data: {
            eventType: assistantMsgEvent.type,
            delta: assistantMsgEvent.delta,
            contentIndex: assistantMsgEvent.contentIndex,
          },
        };
      }

      case "tool_execution_start":
        return {
          sessionId: this.sessionId,
          type: "tool_execution_start",
          data: {
            toolCallId: event.toolCallId as string,
            toolName: event.toolName as string,
            args: event.args as Record<string, unknown>,
          },
        };

      case "tool_execution_update":
        return {
          sessionId: this.sessionId,
          type: "tool_execution_update",
          data: {
            toolCallId: event.toolCallId as string,
            partialResult: event.partialResult,
          },
        };

      case "tool_execution_end":
        return {
          sessionId: this.sessionId,
          type: "tool_execution_end",
          data: {
            toolCallId: event.toolCallId as string,
            result: event.result,
            isError: event.isError as boolean,
          },
        };

      case "agent_start":
        return {
          sessionId: this.sessionId,
          type: "agent_start",
          data: {},
        };

      case "agent_end":
        return {
          sessionId: this.sessionId,
          type: "agent_end",
          data: {},
        };

      case "turn_start":
        return {
          sessionId: this.sessionId,
          type: "turn_start",
          data: {
            turnIndex: event.turnIndex as number,
          },
        };

      default:
        return null;
    }
  }

  /**
   * Forward an event to all renderer BrowserWindows.
   */
  private broadcast(event: ForwardedAgentEvent): void {
    const windows = BrowserWindow.getAllWindows();
    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.webContents.send("agent:event", event);
      }
    }
  }

  dispose(): void {
    this.unsubscribe?.();
    this.unsubscribe = null;
  }
}
