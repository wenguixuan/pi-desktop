import { useEffect } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useTheme } from "./hooks/useTheme";
import { useKeyboardShortcuts } from "./hooks/useKeyboardShortcuts";
import { Sidebar } from "./components/Layout/Sidebar";
import { Header } from "./components/Layout/Header";
import { StatusBar } from "./components/Layout/StatusBar";
import { ChatView } from "./components/Chat/ChatView";
import { SettingsDialog } from "./components/Settings/SettingsDialog";
import { ToastContainer } from "./components/Common/ToastContainer";
import { useSettingsStore, type ThemeMode, type ThinkingLevel } from "./stores/settings-store";
import { useSessionStore } from "./stores/session-store";

export default function App(): React.ReactElement {
  useTheme();
  useKeyboardShortcuts();

  useEffect(() => {
    const init = async () => {
      try {
        // ── Load persisted settings on startup ──
        const settings = await window.electronAPI.settings.getSettings();
        const store = useSettingsStore.getState();
        if (settings.theme) store.setTheme(settings.theme as ThemeMode);
        if (settings.fontSize) store.setFontSize(settings.fontSize as number);
        if (settings.thinkingLevel) store.setThinkingLevel(settings.thinkingLevel as ThinkingLevel);

        // ── Load available models on startup ──
        const result = await window.electronAPI.agent.getModels();
        if (result.ok && result.models) {
          const { setAvailableModels, setCurrentModelId } =
            await import("./stores/agent-store").then((m) => m.useAgentStore.getState());
          setAvailableModels(result.models);
          if (result.models.length > 0 && result.models[0]) {
            setCurrentModelId(result.models[0].fullId);
          }
        }

        // ── Load sessions on startup ──
        const sessionStore = useSessionStore.getState();
        sessionStore.setIsLoading(true);
        try {
          const listResult = await window.electronAPI.session.listSessions();
          if (listResult.ok && listResult.sessions) {
            sessionStore.setSessions(listResult.sessions);
          } else {
            sessionStore.setSessions([]);
          }
        } catch {
          sessionStore.setSessions([]);
        } finally {
          sessionStore.setIsLoading(false);
        }
      } catch (err) {
        console.error("[App] Failed to load models:", err);
      }
    };
    init();
  }, []);

  const isSettingsOpen = useSettingsStore((s) => s.isSettingsOpen);

  return (
    <Tooltip.Provider delayDuration={500} skipDelayDuration={200}>
      <div className="flex h-screen w-screen overflow-hidden bg-pi-surface text-pi-text">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-hidden">
            <ChatView />
          </main>
          <StatusBar />
        </div>

        {isSettingsOpen && <SettingsDialog />}

        {/* Toast notifications overlay */}
        <ToastContainer />
      </div>
    </Tooltip.Provider>
  );
}
