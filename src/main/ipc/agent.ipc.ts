import { ipcMain } from "electron";
import type { AgentManager } from "../agent/agent-manager";

/**
 * Register IPC handlers for agent lifecycle operations.
 *
 * Architecture: Adapter pattern — IPC handlers translate Electron IPC events
 * into AgentManager method calls.
 */
export function registerAgentIpc(agentManager: AgentManager): void {
  ipcMain.handle(
    "agent:createSession",
    async (
      _event,
      options: { cwd: string; modelId?: string },
    ) => {
      try {
        const sessionId = await agentManager.createSession(options);
        return { ok: true as const, sessionId };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:prompt",
    async (_event, sessionId: string, text: string, options?: { images?: string[] }) => {
      try {
        await agentManager.prompt(sessionId, text, options);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:steer",
    async (_event, sessionId: string, text: string, options?: { images?: string[] }) => {
      try {
        await agentManager.steer(sessionId, text, options);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:followUp",
    async (_event, sessionId: string, text: string, options?: { images?: string[] }) => {
      try {
        await agentManager.followUp(sessionId, text, options);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:abort",
    async (_event, sessionId: string) => {
      try {
        await agentManager.abort(sessionId);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle("agent:getModels", async () => {
    try {
      const models = agentManager.getAllModels();
      return { ok: true as const, models };
    } catch (error) {
      return { ok: false as const, error: String(error) };
    }
  });

  ipcMain.handle(
    "agent:setModel",
    async (_event, sessionId: string, modelId: string) => {
      try {
        await agentManager.setModel(sessionId, modelId);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:setThinkingLevel",
    async (_event, sessionId: string, level: string) => {
      try {
        await agentManager.setThinkingLevel(sessionId, level);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle(
    "agent:setApiKey",
    async (_event, provider: string, key: string) => {
      try {
        await agentManager.setApiKey(provider, key);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );

  ipcMain.handle("agent:getBaseCwd", async () => {
    return { ok: true as const, cwd: agentManager.getBaseCwd() };
  });

  ipcMain.handle(
    "agent:dispose",
    async (_event, sessionId: string) => {
      try {
        agentManager.dispose(sessionId);
        return { ok: true as const };
      } catch (error) {
        return { ok: false as const, error: String(error) };
      }
    },
  );
}
