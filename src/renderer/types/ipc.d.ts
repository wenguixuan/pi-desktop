/**
 * TypeScript declarations for the IPC API exposed via contextBridge.
 *
 * These types augment the Window interface so the renderer can use
 * window.electronAPI with full type safety.
 */
import type { ElectronAPI } from "../../preload/index";

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};

/** IPC result types used across stores and hooks */

export interface IpcResultOk<T = void> {
  ok: true;
  data?: T;
}

export interface IpcResultErr {
  ok: false;
  error: string;
}

export type IpcResult<T = void> = IpcResultOk<T> | IpcResultErr;

/** Forwarded agent event from main process (via SessionBridge) */
export interface ForwardedAgentEvent {
  sessionId: string;
  type:
    | "message_update"
    | "tool_execution_start"
    | "tool_execution_update"
    | "tool_execution_end"
    | "agent_start"
    | "agent_end"
    | "error";
  data: Record<string, unknown>;
}

/** Renderer-facing agent event (same shape as forwarded) */
export type RendererAgentEvent = ForwardedAgentEvent;
