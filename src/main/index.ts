import { app, BrowserWindow, shell } from "electron";
import { join } from "node:path";
import { existsSync, readFileSync } from "node:fs";
import { AgentManager } from "./agent/agent-manager";
import { registerAgentIpc } from "./ipc/agent.ipc";
import { registerSessionIpc } from "./ipc/session.ipc";
import { registerSettingsIpc } from "./ipc/settings.ipc";
import { registerFileIpc } from "./ipc/file.ipc";

// isDev is true when running the Vite dev server (development mode).
// In test (E2E), we load from the built files even though the app is not packaged.
const isDev =
  process.env.ELECTRON_IS_TEST !== "1" &&
  (process.env.NODE_ENV === "development" || !app.isPackaged);

let mainWindow: BrowserWindow | null = null;
let agentManager: AgentManager | null = null;

/**
 * Resolve the default working directory for agent sessions.
 * Priority: settings workspace → home directory.
 */
function resolveDefaultCwd(): string {
  const settingsPath = join(app.getPath("home"), ".pi", "pi-desktop", "settings.json");
  try {
    if (existsSync(settingsPath)) {
      const raw = readFileSync(settingsPath, "utf-8");
      const parsed = JSON.parse(raw);
      if (parsed.workspace && typeof parsed.workspace === "string" && existsSync(parsed.workspace)) {
        return parsed.workspace;
      }
    }
  } catch {
    // Ignore corrupt settings — fall through to home dir
  }
  return app.getPath("home");
}

function createWindow(): BrowserWindow {
  const win = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    title: "pi-desktop",
    show: false,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  win.on("ready-to-show", () => win.show());

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
    win.webContents.openDevTools({ mode: "detach" });

    // Suppress known Chromium DevTools internal noise (cosmetic, non-actionable)
    win.webContents.on("console-message", (event, _level, message) => {
      if (message.includes("Unknown VE context: language-mismatch")) {
        event.preventDefault();
      }
    });
  } else {
    // Renderer output is at <project-root>/dist/renderer/
    // __dirname at runtime = <project-root>/dist-electron/main/
    // So we go up two levels to reach <project-root>, then into dist/renderer/
    win.loadFile(join(__dirname, "../../dist/renderer/index.html"));
  }

  return win;
}

app.whenReady().then(() => {
  mainWindow = createWindow();

  // Initialize the AgentManager with the resolved working directory
  // Uses workspace from settings if configured, otherwise home directory
  agentManager = new AgentManager(resolveDefaultCwd());

  // Register IPC handlers with the AgentManager instance
  registerAgentIpc(agentManager);
  registerSessionIpc(agentManager);
  registerSettingsIpc();
  registerFileIpc();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      mainWindow = createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  agentManager?.disposeAll();
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("will-quit", () => {
  agentManager?.disposeAll();
});

export { mainWindow, agentManager };
