import {
  AuthStorage,
  ModelRegistry,
  SessionManager,
  SettingsManager,
  DefaultResourceLoader,
  getAgentDir,
  createAgentSession,
  type AgentSession,
} from '@mariozechner/pi-coding-agent'
import { SessionBridge } from './session-bridge'

export interface ModelInfo {
  id: string
  name: string
  provider: string
}

export class AgentManager {
  private sessions = new Map<string, AgentSession>()
  private bridges = new Map<string, SessionBridge>()
  private authStorage: AuthStorage
  private modelRegistry: ModelRegistry
  private baseCwd: string

  constructor(cwd: string) {
    this.baseCwd = cwd
    this.authStorage = AuthStorage.create()
    this.modelRegistry = ModelRegistry.create(this.authStorage)
  }

  async createSession(options?: { cwd?: string; modelId?: string }): Promise<string> {
    const cwd = options?.cwd ?? this.baseCwd
    const sessionManager = SessionManager.inMemory()
    const settingsManager = SettingsManager.create(cwd)
    const agentDir = getAgentDir()
    const loader = new DefaultResourceLoader({ cwd, agentDir, settingsManager })
    await loader.reload()

    const { session } = await createAgentSession({
      cwd,
      agentDir,
      authStorage: this.authStorage,
      modelRegistry: this.modelRegistry,
      sessionManager,
      settingsManager,
      resourceLoader: loader,
    })

    this.sessions.set(session.sessionId, session)
    const bridge = new SessionBridge(session.sessionId, session)
    this.bridges.set(session.sessionId, bridge)
    return session.sessionId
  }

  async prompt(sessionId: string, text: string, _options?: { images?: string[] }): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    if (session.isStreaming) {
      await session.followUp(text)
    } else {
      await session.prompt(text)
    }
  }

  async steer(sessionId: string, text: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    await session.steer(text)
  }

  async followUp(sessionId: string, text: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    await session.followUp(text)
  }

  async abort(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    await session.abort()
  }

  getAllModels(): ModelInfo[] {
    try {
      return this.modelRegistry.getAvailable().map((m) => ({
        id: `${m.provider}:${m.id}`,
        name: m.name ?? m.id,
        provider: m.provider,
      }))
    } catch {
      return []
    }
  }

  async setModel(sessionId: string, modelId: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    const [provider, id] = modelId.includes(':') ? modelId.split(':') : ['', modelId]
    const model = this.modelRegistry.find(provider, id)
    if (!model) throw new Error(`Model not found: ${modelId}`)
    await session.setModel(model)
  }

  async setThinkingLevel(sessionId: string, level: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`Session not found: ${sessionId}`)
    session.setThinkingLevel(level as Parameters<AgentSession['setThinkingLevel']>[0])
  }

  /** Set a runtime API key override (not persisted) */
  setApiKey(provider: string, key: string): void {
    this.authStorage.setRuntimeApiKey(provider, key)
  }

  getSession(sessionId: string): AgentSession | undefined {
    return this.sessions.get(sessionId)
  }

  dispose(sessionId: string): void {
    const session = this.sessions.get(sessionId)
    if (session) {
      session.dispose()
      this.sessions.delete(sessionId)
    }
    const bridge = this.bridges.get(sessionId)
    if (bridge) {
      bridge.dispose()
      this.bridges.delete(sessionId)
    }
  }

  disposeAll(): void {
    for (const sessionId of Array.from(this.sessions.keys())) {
      this.dispose(sessionId)
    }
  }
}
