import { access, readFile, stat } from 'node:fs/promises'
import path from 'node:path'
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
import type { ImageContent } from '@mariozechner/pi-ai'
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

  /**
   * Process attached file paths — for images, convert to ImageContent[];
   * for text/code files, read content and return as context text blocks.
   * Silently skips unreadable or binary-non-image files.
   */
  private async processAttachments(filePaths?: string[]): Promise<{ text: string; images: ImageContent[] | undefined }> {
    if (!filePaths || filePaths.length === 0) return { text: '', images: undefined }

    // MIME type map for image detection by extension
    const imageExtMap: Record<string, string> = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml',
    }

    // Text file extensions (content will be read inline)
    const textExtensions = new Set([
      '.txt', '.md', '.json', '.js', '.ts', '.tsx', '.jsx', '.css', '.scss',
      '.html', '.xml', '.yaml', '.yml', '.toml', '.ini', '.cfg', '.env',
      '.sh', '.bash', '.zsh', '.py', '.rb', '.go', '.rs', '.java', '.c',
      '.cpp', '.h', '.hpp', '.swift', '.kt', '.sql', '.graphql', '.gql',
      '.log', '.csv', '.env', '.gitignore', '.dockerfile', '.editorconfig',
      '.vue', '.svelte', '.astro', '.prisma', '.gradle', '.lock',
    ])

    let text = ''
    const images: ImageContent[] = []

    for (const filePath of filePaths) {
      try {
        await access(filePath)
        const stats = await stat(filePath)
        if (stats.size === 0) continue // skip empty files

        // Skip files larger than 1MB for text content (too large to inline)
        const ext = path.extname(filePath).toLowerCase()
        const mimeType = imageExtMap[ext]

        if (mimeType) {
          // ── Image file: read as base64, pass as ImageContent ──
          const buffer = await readFile(filePath)
          const data = buffer.toString('base64')
          images.push({ type: 'image', data, mimeType })
          text += `<file name="${filePath}"></file>\n`
        } else if (textExtensions.has(ext) || stats.size < 100 * 1024) {
          // ── Text file (or small unknown file): read inline ──
          try {
            const content = await readFile(filePath, 'utf-8')
            text += `<file name="${filePath}">\n${content}\n</file>\n`
          } catch {
            // Not a text file or can't decode — skip silently
          }
        }
        // else: binary non-image file — skip silently
      } catch {
        // File not accessible — skip silently
      }
    }

    return {
      text,
      images: images.length > 0 ? images : undefined,
    }
  }

  async prompt(sessionId: string, text: string, options?: { images?: string[] }): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`未找到会话：${sessionId}`)

    const { text: fileText, images } = await this.processAttachments(options?.images)
    const fullText = fileText ? `${fileText}\n${text}` : text

    if (session.isStreaming) {
      await session.followUp(fullText, images)
    } else {
      await session.prompt(fullText, { images })
    }
  }

  async steer(sessionId: string, text: string, options?: { images?: string[] }): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`未找到会话：${sessionId}`)
    const { text: fileText, images } = await this.processAttachments(options?.images)
    const fullText = fileText ? `${fileText}\n${text}` : text
    await session.steer(fullText, images)
  }

  async followUp(sessionId: string, text: string, options?: { images?: string[] }): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`未找到会话：${sessionId}`)
    const { text: fileText, images } = await this.processAttachments(options?.images)
    const fullText = fileText ? `${fileText}\n${text}` : text
    await session.followUp(fullText, images)
  }

  async abort(sessionId: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`未找到会话：${sessionId}`)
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
    if (!session) throw new Error(`未找到会话：${sessionId}`)
    const [provider, id] = modelId.includes(':') ? modelId.split(':') : ['', modelId]
    const model = this.modelRegistry.find(provider, id)
    if (!model) throw new Error(`未找到模型：${modelId}`)
    await session.setModel(model)
  }

  async setThinkingLevel(sessionId: string, level: string): Promise<void> {
    const session = this.sessions.get(sessionId)
    if (!session) throw new Error(`未找到会话：${sessionId}`)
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
