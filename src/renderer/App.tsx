import { useEffect } from "react";
import { useTheme } from "./hooks/useTheme";
import { Sidebar } from "./components/Layout/Sidebar";
import { Header } from "./components/Layout/Header";
import { StatusBar } from "./components/Layout/StatusBar";
import { ChatView } from "./components/Chat/ChatView";
import { SettingsDialog } from "./components/Settings/SettingsDialog";
import { useSettingsStore } from "./stores/settings-store";

export default function App(): React.ReactElement {
  useTheme();

  useEffect(() => {
    const init = async () => {
      try {
        // Load available models on startup
        const result = await window.electronAPI.agent.getModels();
        if (result.ok && result.models) {
          const { setAvailableModels, setCurrentModelId } =
            await import("./stores/agent-store").then((m) => m.useAgentStore.getState());
          setAvailableModels(result.models);
          if (result.models.length > 0 && result.models[0]) {
            setCurrentModelId(result.models[0].fullId);
          }
        }
      } catch (err) {
        console.error("[App] Failed to load models:", err);
      }
    };
    init();
  }, []);

  // Wire up settings dialog visibility
  const isSettingsOpen = useSettingsStore((s) => s.isSettingsOpen);
  const setIsSettingsOpen = useSettingsStore((s) => s.setIsSettingsOpen);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header />
        <main className="flex-1 overflow-hidden">
          <ChatView />
        </main>
        <StatusBar />
      </div>
      <div className="fixed bottom-4 right-4 z-50">
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-800 text-white shadow-lg hover:bg-gray-700 dark:bg-gray-200 dark:text-gray-900 dark:hover:bg-gray-300"
          title="Settings"
        >
          <span className="text-lg">⚙</span>
        </button>
      </div>
      {isSettingsOpen && <SettingsDialog />}
    </div>
  );
}
