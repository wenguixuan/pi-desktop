import { contextBridge, ipcRenderer } from "electron";

/**
 * Preload script — exposes a typed IPC API to the renderer process via contextBridge.
 *
 * Architecture: Facade + Adapter pattern. The preload defines a stable,
 * type-safe API surface between the isolated renderer and main process.
 * Only explicitly listed channels are exposed (IPC whitelist security model).
 */

const electronAPI = {
  // ── Agent channels ──
  agent: {
    createSession: (options: {
      cwd: string;
      modelId?: string;
    }): Promise<{ ok: boolean; sessionId?: string; error?: string }> =>
      ipcRenderer.invoke("agent:createSession", options),

    prompt: (
      sessionId: string,
      text: string,
      options?: { images?: string[] },
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:prompt", sessionId, text, options),

    steer: (
      sessionId: string,
      text: string,
      options?: { images?: string[] },
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:steer", sessionId, text, options),

    followUp: (
      sessionId: string,
      text: string,
      options?: { images?: string[] },
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:followUp", sessionId, text, options),

    abort: (sessionId: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:abort", sessionId),

    getModels: (): Promise<{
      ok: boolean;
      models?: Array<{ id: string; name: string; provider: string; fullId: string }>;
      error?: string;
    }> => ipcRenderer.invoke("agent:getModels"),

    setModel: (
      sessionId: string,
      modelId: string,
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:setModel", sessionId, modelId),

    setThinkingLevel: (
      sessionId: string,
      level: string,
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:setThinkingLevel", sessionId, level),

    setApiKey: (
      provider: string,
      key: string,
    ): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:setApiKey", provider, key),

    dispose: (sessionId: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("agent:dispose", sessionId),

    getBaseCwd: (): Promise<{ ok: boolean; cwd?: string; error?: string }> =>
      ipcRenderer.invoke("agent:getBaseCwd"),

    /** Subscribe to streaming agent events from the main process */
    onAgentEvent: (
      callback: (event: {
        sessionId: string;
        type: string;
        data: Record<string, unknown>;
      }) => void,
    ): (() => void) => {
      const handler = (
        _event: Electron.IpcRendererEvent,
        data: {
          sessionId: string;
          type: string;
          data: Record<string, unknown>;
        },
      ) => callback(data);
      ipcRenderer.on("agent:event", handler);
      return () => {
        ipcRenderer.removeListener("agent:event", handler);
      };
    },
  },

  // ── Session channels ──
  session: {
    listSessions: (): Promise<{
      ok: boolean;
      sessions?: Array<{
        id: string;
        name: string;
        path: string;
        lastModified: number;
        messageCount: number;
      }>;
      error?: string;
    }> => ipcRenderer.invoke("session:listSessions"),

    openSession: (path: string): Promise<{
      ok: boolean;
      sessionId?: string;
      error?: string;
    }> => ipcRenderer.invoke("session:openSession", path),

    forkSession: (entryId: string): Promise<{
      ok: boolean;
      sessionId?: string;
      error?: string;
    }> => ipcRenderer.invoke("session:forkSession", entryId),

    renameSession: (path: string, newName: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("session:renameSession", path, newName),

    deleteSession: (path: string): Promise<{ ok: boolean; error?: string }> =>
      ipcRenderer.invoke("session:deleteSession", path),

    getSessionTree: (sessionId: string): Promise<{
      ok: boolean;
      tree?: unknown;
      error?: string;
    }> => ipcRenderer.invoke("session:getSessionTree", sessionId),
  },

  // ── Settings channels ──
  settings: {
    getSettings: () => ipcRenderer.invoke("settings:getSettings"),
    updateSetting: (key: string, value: unknown) =>
      ipcRenderer.invoke("settings:updateSetting", key, value),
    getApiKeys: () => ipcRenderer.invoke("settings:getApiKeys"),
    setApiKey: (provider: string, key: string) =>
      ipcRenderer.invoke("settings:setApiKey", provider, key),
    selectDirectory: () => ipcRenderer.invoke("settings:selectDirectory"),
  },

  // ── File channels ──
  file: {
    readFile: (filePath: string) =>
      ipcRenderer.invoke("file:readFile", filePath),
    readFileBase64: (filePath: string) =>
      ipcRenderer.invoke("file:readFileBase64", filePath),
    exists: (filePath: string) => ipcRenderer.invoke("file:exists", filePath),
    listDirectory: (dirPath: string) =>
      ipcRenderer.invoke("file:listDirectory", dirPath),
    /** Open a native file picker and return the selected path (or null) */
    selectFile: () => ipcRenderer.invoke("file:selectFile"),
  },
};

contextBridge.exposeInMainWorld("electronAPI", electronAPI);

/** Type export for the renderer to augment Window.electronAPI */
export type ElectronAPI = typeof electronAPI;
