/** App settings model */
interface AppSettings {
  theme: "system" | "light" | "dark";
  fontSize: number;
  thinkingLevel: string;
}

export class SettingsService {
  private settings: AppSettings = {
    theme: "system",
    fontSize: 14,
    thinkingLevel: "medium",
  };

  getSettings(): AppSettings {
    return { ...this.settings };
  }

  updateSetting(key: string, value: unknown): void {
    if (key === "theme" || key === "fontSize" || key === "thinkingLevel") {
      this.settings = { ...this.settings, [key]: value as never };
    }
  }

  getApiKeys(): Record<string, string> {
    return {};
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  setApiKey(_provider: string, _key: string): void {
    // Keys stored via AgentManager / AuthStorage
  }
}
