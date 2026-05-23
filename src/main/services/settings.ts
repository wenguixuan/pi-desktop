import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

/** App settings model */
interface AppSettings {
  theme: "system" | "light" | "dark";
  fontSize: number;
  thinkingLevel: string;
  /** User-configured workspace / project directory for agent sessions */
  workspace: string;
}

const DEFAULT_SETTINGS: AppSettings = {
  theme: "system",
  fontSize: 14,
  thinkingLevel: "medium",
  workspace: "",  // Empty means use the app default (home directory)
};

const VALID_THEMES: readonly AppSettings["theme"][] = ["system", "light", "dark"];

const DEFAULT_SETTINGS_PATH = join(homedir(), ".pi", "pi-desktop", "settings.json");

export class SettingsService {
  private settings: AppSettings;

  /**
   * @param settingsPath Path to the settings JSON file.
   *                     Defaults to ~/.pi/pi-desktop/settings.json.
   */
  constructor(private readonly settingsPath: string = DEFAULT_SETTINGS_PATH) {
    this.settings = this.loadFromDisk();
  }

  /**
   * Load settings from disk. If the file is missing or corrupt, use defaults.
   * Unknown or invalid fields fall back to the default value so partial files
   * still produce a valid settings object.
   */
  private loadFromDisk(): AppSettings {
    try {
      if (existsSync(this.settingsPath)) {
        const raw = readFileSync(this.settingsPath, "utf-8");
        const parsed: Record<string, unknown> = JSON.parse(raw);

        return {
          theme: VALID_THEMES.includes(parsed.theme as AppSettings["theme"])
            ? (parsed.theme as AppSettings["theme"])
            : DEFAULT_SETTINGS.theme,
          fontSize:
            typeof parsed.fontSize === "number"
              ? parsed.fontSize
              : DEFAULT_SETTINGS.fontSize,
          thinkingLevel:
            typeof parsed.thinkingLevel === "string"
              ? parsed.thinkingLevel
              : DEFAULT_SETTINGS.thinkingLevel,
          workspace:
            typeof parsed.workspace === "string"
              ? parsed.workspace
              : DEFAULT_SETTINGS.workspace,
        };
      }
    } catch {
      // Corrupt file or read error — fall through to defaults
    }
    return { ...DEFAULT_SETTINGS };
  }

  /** Persist the current in-memory settings to disk. */
  private persist(): void {
    try {
      const dir = dirname(this.settingsPath);
      if (!existsSync(dir)) {
        mkdirSync(dir, { recursive: true });
      }
      writeFileSync(this.settingsPath, JSON.stringify(this.settings, null, 2), "utf-8");
    } catch (err) {
      console.error("Failed to persist settings:", err);
    }
  }

  getSettings(): AppSettings {
    return { ...this.settings };
  }

  updateSetting(key: string, value: unknown): void {
    if (key === "theme" || key === "fontSize" || key === "thinkingLevel" || key === "workspace") {
      this.settings = { ...this.settings, [key]: value as never };
      this.persist();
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
