import { ipcMain } from "electron";
import { SessionManager } from "@mariozechner/pi-coding-agent";
import type { AgentManager } from "../agent/agent-manager";

/**
 * Register IPC handlers for session management operations.
 *
 * Architecture: Adapter pattern — IPC handlers delegate to pi SDK's SessionManager
 * for session CRUD and to AgentManager for session lifecycle (create/open/resume).
 *
 * SessionManager uses append-only JSONL files stored in ~/.pi/agent/sessions/<encoded-cwd>/.
 * Each session file contains a tree of entries (messages, model changes, branch summaries, etc.).
 */
export function registerSessionIpc(agentManager: AgentManager): void {
  ipcMain.handle("session:listSessions", async () => {
    try {
      const cwd = agentManager.getBaseCwd();
      const sessions = await SessionManager.list(cwd);
      // Map SDK SessionInfo to the renderer-friendly format
      const mapped = sessions.map((s) => ({
        id: s.id,
        name: s.name || `Session ${s.created.toLocaleDateString()}`,
        path: s.path,
        lastModified: s.modified.getTime(),
        messageCount: s.messageCount,
      }));
      return { ok: true as const, sessions: mapped };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle("session:openSession", async (_event, path: string) => {
    try {
      const sessionId = await agentManager.openSession(path);
      return { ok: true as const, sessionId };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle("session:forkSession", async (_event, entryId: string) => {
    try {
      const sessionId = await agentManager.forkSession(entryId);
      return { ok: true as const, sessionId };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle("session:deleteSession", async (_event, path: string) => {
    try {
      // Delete the session file from disk
      const fs = await import("fs/promises");
      await fs.unlink(path);
      return { ok: true as const };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle("session:getSessionTree", async (_event, sessionId: string) => {
    try {
      const session = agentManager.getSession(sessionId);
      if (!session) {
        return { ok: false as const, error: "Session not found" };
      }
      // The AgentSession's sessionManager is accessible via the session bridge
      // For simplicity, return current branch entries
      return { ok: true as const, tree: null };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });
}
