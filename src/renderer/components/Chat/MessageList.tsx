import { useEffect, useRef } from 'react'
import { MessageBubble } from './MessageBubble'
import { ToolCallCard } from './ToolCallCard'
import type { Message, ToolExecution } from '../../stores/agent-store'

interface MessageListProps {
  messages: Message[]
  toolExecutions?: ToolExecution[]
}

export function MessageList({ messages, toolExecutions = [] }: MessageListProps): React.ReactElement {
  const bottomRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const container = containerRef.current
    if (container) {
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 150
      if (isNearBottom) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, toolExecutions])

  return (
    <div ref={containerRef} className="space-y-4">
      {messages.map((message, index) => (
        <div key={message.id}>
          <MessageBubble message={message} />
          {message.role === 'assistant' && toolExecutions.length > 0 && (
            <div className="mt-2 space-y-1">
              {toolExecutions.map((exec) => (
                <ToolCallCard key={exec.id} toolName={exec.toolName} args={exec.args} status={exec.status} output={exec.output} />
              ))}
            </div>
          )}
          {index < messages.length - 1 && <div className="h-px bg-pi-border/50 my-1" />}
        </div>
      ))}
      {messages.length === 0 && toolExecutions.length > 0 && (
        <div className="space-y-1">
          {toolExecutions.map((exec) => (
            <ToolCallCard key={exec.id} toolName={exec.toolName} args={exec.args} status={exec.status} output={exec.output} />
          ))}
        </div>
      )}
      <div ref={bottomRef} />
    </div>
  )
}
