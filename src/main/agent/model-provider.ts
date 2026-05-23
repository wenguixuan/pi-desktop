/**
 * ModelProvider — manages model registry and provider configurations.
 *
 * Architecture: Strategy pattern. Provides a unified interface to the
 * ModelRegistry from @mariozechner/pi-coding-agent, handling model
 * discovery, API key resolution, and provider configuration.
 */
import { ModelRegistry, AuthStorage } from "@mariozechner/pi-coding-agent";

export interface ModelDescriptor {
  id: string;
  name: string;
  provider: string;
  fullId: string;
  hasAuth: boolean;
}

export class ModelProvider {
  private authStorage: AuthStorage;
  private modelRegistry: ModelRegistry;

  constructor(customAuthStorage?: AuthStorage) {
    this.authStorage = customAuthStorage ?? AuthStorage.create();
    this.modelRegistry = ModelRegistry.create(this.authStorage);
  }

  /** Get all known models with their auth status */
  getAllModels(): ModelDescriptor[] {
    const all = this.modelRegistry.getAll();
    return all.map((m) => {
      const provider = m.provider || "unknown";
      return {
        id: m.id,
        name: m.name || m.id,
        provider,
        fullId: `${provider}:${m.id}`,
        hasAuth: this.modelRegistry.hasConfiguredAuth(m),
      };
    });
  }

  /** Get only models that have API keys configured */
  async getAvailableModels(): Promise<ModelDescriptor[]> {
    const available = await this.modelRegistry.getAvailable();
    return available.map((m) => {
      const provider = m.provider || "unknown";
      return {
        id: m.id,
        name: m.name || m.id,
        provider,
        fullId: `${provider}:${m.id}`,
        hasAuth: true,
      };
    });
  }

  /** Set a runtime API key (not persisted to disk) */
  setApiKey(provider: string, key: string): void {
    this.authStorage.setRuntimeApiKey(provider, key);
    this.modelRegistry.refresh();
  }

  /** Get auth storage for the main process */
  getAuthStorage(): AuthStorage {
    return this.authStorage;
  }

  /** Get model registry */
  getModelRegistry(): ModelRegistry {
    return this.modelRegistry;
  }
}
