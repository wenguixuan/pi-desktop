import { ipcMain } from "electron";
import { SessionManager } from "@mariozechner/pi-coding-agent";
import type { SessionEntry } from "@mariozechner/pi-coding-agent";
import type { AgentManager } from "../agent/agent-manager";

/**
 * A session tree node returned by SessionManager.getTree().
 * Defined locally because SessionTreeNode is not exported from the SDK.
 */
interface TreeNode {
  entry: SessionEntry;
  children: TreeNode[];
  label?: string;
  labelTimestamp?: string;
}

/**
 * Serialized tree node for IPC transfer.
 */
export interface SerializedTreeNode {
  id: string;
  parentId: string | null;
  type: string;
  timestamp: string;
  summary: string;
  label: string | undefined;
  labelTimestamp: string | undefined;
  children: SerializedTreeNode[];
}

/**
 * Mutually recursive serializer — explicit annotation to avoid implicit any.
 */
const serializeTreeNode = (node: TreeNode): SerializedTreeNode => ({
  id: node.entry.id,
  parentId: node.entry.parentId,
  type: node.entry.type,
  timestamp: node.entry.timestamp,
  summary: getEntrySummary(node.entry),
  label: node.label,
  labelTimestamp: node.labelTimestamp,
  children: node.children.map(serializeTreeNode),
});

/**
 * Extract a text summary from an AgentMessage (discriminated union).
 */
function messageText(
  msg: { role: string; content?: string | unknown[] },
): string {
  if (typeof msg.content === "string") return msg.content;
  if (Array.isArray(msg.content)) {
    return msg.content
      .filter((c: unknown): c is { type: string; text?: string } => {
        const o = c as { type?: string; text?: string };
        return typeof o.type === "string" && o.type === "text" && typeof o.text === "string";
      })
      .map((c) => c.text)
      .join(" ");
  }
  return "";
}

/**
 * Get a human-readable summary for any session entry.
 */
function getEntrySummary(entry: SessionEntry): string {
  switch (entry.type) {
    case "message": {
      const role = entry.message.role === "user" ? "You" : "Assistant";
      const text = messageText(entry.message as { role: string; content?: string | unknown[] });
      const truncated = text.length > 120 ? text.slice(0, 120) + "…" : text;
      return `${role}: ${truncated}`;
    }
    case "branch_summary":
      return `📂 Branch: ${entry.summary ?? "(summarized)"}`;
    case "compaction":
      return `📦 Compaction: ${entry.summary ?? ""}`;
    case "model_change":
      return `🤖 Model: ${entry.provider}/${entry.modelId}`;
    case "thinking_level_change":
      return `🧠 Thinking: ${entry.thinkingLevel}`;
    case "custom":
      return `🔌 ${entry.customType ?? "custom"}`;
    case "custom_message":
      return `📝 ${entry.customType ?? "custom message"}`;
    case "session_info":
      return `ℹ️ ${entry.name ?? "session info"}`;
    case "label":
      return `🏷️ Label: ${entry.label ?? ""}`;
    default:
      return `(${String((entry as SessionEntry).type)})`;
  }
}

/**
 * Register IPC handlers for session management operations.
 *
 * Architecture: Adapter pattern — IPC handlers delegate to pi SDK's SessionManager
 * for session CRUD and to AgentManager for session lifecycle (create/open/resume).
 */
export function registerSessionIpc(agentManager: AgentManager): void {
  ipcMain.handle("session:listSessions", async () => {
    try {
      const cwd = agentManager.getBaseCwd();
      const sessions = await SessionManager.list(cwd);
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

  ipcMain.handle("session:renameSession", async (_event, path: string, newName: string) => {
    try {
      const sm = SessionManager.open(path);
      sm.appendSessionInfo(newName);
      return { ok: true as const };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle("session:deleteSession", async (_event, path: string) => {
    try {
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
      const treeNodes = session.sessionManager.getTree() as TreeNode[];
      const tree = treeNodes.map(serializeTreeNode);
      return { ok: true as const, tree };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });
}
