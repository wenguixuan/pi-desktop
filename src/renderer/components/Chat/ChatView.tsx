import { useEffect, useState } from 'react'
import { useAgent } from '../../hooks/useAgent'
import { MessageList } from './MessageList'
import { InputArea } from './InputArea'

export function ChatView(): React.ReactElement {
  const { sessionId, isProcessing, messages, toolExecutions, error, createSession, sendMessage, loadModels, abort } = useAgent()
  const [defaultCwd, setDefaultCwd] = useState<string | null>(null)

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

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {messages.length === 0 && !isProcessing && (
          <div className="flex h-full items-center justify-center">
            <div className="text-center">
              <h2 className="text-xl font-semibold text-pi-text mb-2">Welcome to pi-desktop</h2>
              <p className="text-sm text-pi-text-muted max-w-md">Start a conversation with your pi coding agent.</p>
            </div>
          </div>
        )}
        <MessageList messages={messages} toolExecutions={toolExecutions} />
        {error && <div className="mt-2 p-2 rounded bg-red-500/10 border border-red-500/20 text-sm text-red-600">{error}</div>}
      </div>
      <InputArea onSend={sendMessage} onAbort={abort} isProcessing={isProcessing} />
    </div>
  )
}
