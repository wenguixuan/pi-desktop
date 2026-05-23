import type { Message } from '../../stores/agent-store'
import { MarkdownRenderer } from '../Common/MarkdownRenderer'

interface MessageBubbleProps {
  message: Message
}

/**
 * MessageBubble — renders a single chat message with role-specific styling.
 *
 * User messages are right-aligned with accent background.
 * Assistant messages are left-aligned with subtle background and markdown rendering.
 */
export function MessageBubble({ message }: MessageBubbleProps): React.ReactElement {
  const isUser = message.role === 'user'

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-lg px-4 py-2.5 ${
          isUser
            ? 'bg-pi-accent text-white'
            : 'bg-pi-surface-alt border border-pi-border text-pi-text'
        }`}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : message.content ? (
          <div className="text-sm prose prose-sm dark:prose-invert max-w-none">
            <MarkdownRenderer content={message.content} />
          </div>
        ) : (
          <div className="flex items-center gap-2 text-sm text-pi-text-muted">
            <span className="w-2 h-2 rounded-full bg-pi-accent animate-pulse" />
            Thinking...
          </div>
        )}
      </div>
    </div>
  )
}
