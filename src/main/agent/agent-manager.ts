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
  fullId: string
}

export class AgentManager {
  private sessions = new Map<string, AgentSession>()
  private bridges = new Map<string, SessionBridge>()
  private authStorage: AuthStorage
  private modelRegistry: ModelRegistry
  private baseCwd: string

  constructor(cwd: string, customAuthStorage?: AuthStorage) {
    this.baseCwd = cwd
    this.authStorage = customAuthStorage ?? AuthStorage.create()
    this.modelRegistry = ModelRegistry.create(this.authStorage)
  }

  /** Get the base working directory */
  getBaseCwd(): string {
    return this.baseCwd
  }

  /**
   * Create a new agent session.
   * @param options Optional configuration for the session
   * @param options.cwd Working directory (defaults to base cwd)
   * @param options.modelId Optional model ID to use
   * @param options.customSessionManager Optional pre-configured SessionManager for persisted sessions
   */
  async createSession(options?: {
    cwd?: string;
    modelId?: string;
    customSessionManager?: SessionManager;
  }): Promise<string> {
    const cwd = options?.cwd ?? this.baseCwd
    const sessionManager = options?.customSessionManager ?? SessionManager.create(cwd)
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

  /**
   * Open an existing session from a session file path.
   * Uses SessionManager.open() to load the persisted session,
   * then creates an AgentSession with the loaded session manager.
   */
  async openSession(path: string): Promise<string> {
    const cwd = this.baseCwd
    const sessionManager = SessionManager.open(path, undefined, cwd)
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

  /**
   * Fork a session from a session file path into the current project.
   * Creates a new persisted session that shares the source session's history.
   */
  async forkSession(sourcePath: string): Promise<string> {
    const cwd = this.baseCwd
    const sessionManager = SessionManager.forkFrom(sourcePath, cwd)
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
      return this.modelRegistry.getAvailable().map((m) => {
        const fullId = `${m.provider}:${m.id}`
        return {
          id: fullId,
          name: m.name ?? m.id,
          provider: m.provider,
          fullId,
        }
      })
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
