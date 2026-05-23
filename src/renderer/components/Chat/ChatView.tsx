import { useCallback, useEffect, useState } from 'react'
import { useAgent } from '../../hooks/useAgent'
import { MessageList } from './MessageList'
import { InputArea } from './InputArea'
import { ChatToolbar, PaperclipIcon, type AttachedFile } from './ChatToolbar'

/**
 * ChatView — the main conversation surface.
 *
 * Architecture: Manages session lifecycle and wires the agent hook to
 * the list + input sub-components. The welcome screen provides clear
 * information scent (Information Scent heuristic) so new users know
 * the app's purpose immediately.
 */
export function ChatView(): React.ReactElement {
  const { sessionId, isProcessing, messages, toolExecutions, error, createSession, sendMessage, loadModels, abort } = useAgent()
  const [defaultCwd, setDefaultCwd] = useState<string | null>(null)
  const [attachedFiles, setAttachedFiles] = useState<AttachedFile[]>([])

  useEffect(() => { loadModels() }, [loadModels])

  // Fetch default cwd from main process at mount
  useEffect(() => {
    window.electronAPI.agent.getBaseCwd().then((result) => {
      if (result.ok && result.cwd) {
        setDefaultCwd(result.cwd)
      }
    })
  }, [])

  useEffect(() => {
    if (!sessionId && defaultCwd) {
      createSession({ cwd: defaultCwd })
    }
  }, [sessionId, createSession, defaultCwd])

  /** Open native file dialog and attach the selected file */
  const handleAttachFile = useCallback(async () => {
    try {
      const filePath = await window.electronAPI.file.selectFile()
      if (!filePath) return // user cancelled

      // Extract just the filename from path
      const name = filePath.split(/[/\\]/).pop() ?? filePath

      // Avoid duplicates by path comparison
      setAttachedFiles((prev) => {
        if (prev.some((f) => f.path === filePath)) return prev
        return [...prev, { name, path: filePath }]
      })
    } catch {
      // Dialog failed silently
    }
  }, [])

  /** Remove an attached file by path */
  const handleRemoveFile = useCallback((path: string) => {
    setAttachedFiles((prev) => prev.filter((f) => f.path !== path))
  }, [])

  /** Clear attachments after sending a message */
  const handleSend = useCallback(
    (text: string) => {
      // Pass attached files along with the text message
      const files = attachedFiles.length > 0 ? attachedFiles : undefined
      sendMessage(text, files)
      // Files are consumed on send; clear the list
      setAttachedFiles([])
    },
    [sendMessage, attachedFiles],
  )

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !isProcessing && (
          <div className="flex h-full items-center justify-center">
            <div className="text-center max-w-md">
              {/* Icon */}
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-pi-accent/10">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-pi-accent">
                  <path d="M12 2L2 7l10 5 10-5-10-5z" />
                  <path d="M2 17l10 5 10-5" />
                  <path d="M2 12l10 5 10-5" />
                </svg>
              </div>

              <h2 className="text-xl font-semibold text-pi-text mb-1.5">
                pi-desktop
              </h2>
              <p className="text-sm text-pi-text-muted leading-relaxed">
                你的编程代理工作台。让我来读取、写入、编辑或搜索你的代码库——我会执行命令并展示结果。
              </p>

              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  { label: '读取文件', icon: '📖' },
                  { label: '编辑代码', icon: '✏️' },
                  { label: '运行命令', icon: '💻' },
                  { label: '搜索项目', icon: '🔍' },
                ].map((hint) => (
                  <span
                    key={hint.label}
                    className="inline-flex items-center gap-1 rounded-full bg-pi-surface-alt px-3 py-1 text-xs text-pi-text-muted border border-pi-border-light"
                  >
                    {hint.icon} {hint.label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}
        <MessageList messages={messages} toolExecutions={toolExecutions} />
        {error && (
          <div className="mt-2 p-3 rounded-lg bg-pi-error-bg border border-pi-error/30 text-sm text-pi-error">
            <div className="flex items-center gap-2">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {error}
            </div>
          </div>
        )}
      </div>
      <ChatToolbar>
        <ChatToolbar.Button label="附加文件" onClick={handleAttachFile} disabled={isProcessing}>
          <PaperclipIcon />
        </ChatToolbar.Button>
        {attachedFiles.length > 0 && <ChatToolbar.Separator />}
        {attachedFiles.map((file) => (
          <ChatToolbar.FilePill
            key={file.path}
            file={file}
            onRemove={handleRemoveFile}
            disabled={isProcessing}
          />
        ))}
        <ChatToolbar.Spacer />
      </ChatToolbar>
      <InputArea onSend={handleSend} onAbort={abort} isProcessing={isProcessing} />
    </div>
  )
}
