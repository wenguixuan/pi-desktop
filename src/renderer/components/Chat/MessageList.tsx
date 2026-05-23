import { useEffect, useRef } from 'react'
import { MessageBubble } from './MessageBubble'
import { ToolStrip } from './ToolStrip'
import type { Message, ToolExecution } from '../../stores/agent-store'

interface MessageListProps {
  messages: Message[]
  toolExecutions?: ToolExecution[]
}

/**
 * Get tool executions that belong to a specific message.
 *
 * Uses turnId for correct association — tool executions from a different
 * turn (higher turnId) should NOT appear under an earlier turn's message,
 * preventing the "工具归属穿越" bug.
 */
function getToolExecutionsForMessage(
  message: Message,
  allExecutions: ToolExecution[],
  isLastAssistant: boolean,
): ToolExecution[] {
  // Prefer executions explicitly associated with this message
  const associated = allExecutions.filter((e) => e.messageId === message.id)
  if (associated.length > 0) return associated

  // For the last assistant message, include orphaned executions
  // (no messageId yet) that belong to the SAME turn. This handles the
  // race where tool_execution_start arrives before the first text delta
  // for this turn. We check turnId to prevent crossing over into a
  // different turn's tool executions.
  if (isLastAssistant && message.turnId !== undefined) {
    return allExecutions.filter((e) => !e.messageId && e.turnId === message.turnId)
  }

  return []
}

/**
 * MessageList — renders the conversation as a vertical timeline.
 *
 * Each assistant message is grouped with its associated tool executions
 * (tool calls that occurred during that turn), creating a coherent
 * visual unit that respects the Gestalt principle of Common Region.
 */
export function MessageList({ messages, toolExecutions = [] }: MessageListProps): React.ReactElement {
  const bottomRef = useRef<HTMLDivElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Track streaming content updates to trigger auto-scroll
  // (appendToLastAssistantMessage changes content but not messages.length)
  const lastMessageContent = messages[messages.length - 1]?.content ?? ''

  useEffect(() => {
    const container = containerRef.current
    if (container) {
      const isNearBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 200
      if (isNearBottom) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages.length, lastMessageContent, toolExecutions.length])

  // Find the last assistant message index
  const lastAssistantIndex = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === 'assistant') return i
    }
    return -1
  })()

  return (
    <div ref={containerRef} className="space-y-3">
      {messages.map((message, index) => {
        const isLastAssistant = index === lastAssistantIndex
        const messageExecs = getToolExecutionsForMessage(
          message,
          toolExecutions,
          isLastAssistant,
        )
        const runningToolCount = messageExecs.filter(e => e.status === 'running').length

        return (
          <div key={message.id}>
            <MessageBubble message={message} runningToolCount={runningToolCount} />

            {/* Tool executions grouped per turn in a collapsible ToolStrip */}
            {messageExecs.length > 0 && (
              <div className="mt-1.5">
                <ToolStrip
                  tools={messageExecs}
                  turnId={message.turnId ?? 0}
                  isActive={isLastAssistant}
                />
              </div>
            )}

            {/* Separator between messages */}
            {index < messages.length - 1 && (
              <div className="h-px bg-pi-border/30 my-2.5" />
            )}
          </div>
        )
      })}

      {/* Orphaned tool executions before any message exists (e.g. loading state) */}
      {messages.length === 0 && toolExecutions.length > 0 && (
        <div className="mt-1.5">
          <ToolStrip
            tools={toolExecutions}
            turnId={0}
            isActive={true}
          />
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  )
}
