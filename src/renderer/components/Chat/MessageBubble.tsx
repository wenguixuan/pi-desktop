import type { Message, StreamSegment } from '../../stores/agent-store'
import { MarkdownRenderer } from '../Common/MarkdownRenderer'
import { ThinkingBlock } from './ThinkingBlock'

interface MessageBubbleProps {
  message: Message
  runningToolCount?: number
}

/**
 * MessageBubble — renders a single chat message with role-specific styling.
 *
 * Design decisions:
 * - **Cognitive Load / Chunking:** User messages are right-aligned with accent
 *   background; assistant messages are left-aligned with subtle surface. This
 *   creates a familiar chat pattern (Jakob's Law) that requires zero learning.
 * - **Gestalt — Similarity:** All assistant messages share the same container
 *   style; all user messages share theirs. Role is instantly recognizable.
 * - **StreamEvent Timeline (TAR-48):** Assistant messages with a structured
 *   `timeline` field render segments in order: thinking blocks appear as
 *   collapsible Thought cards, text blocks render as markdown. This preserves
 *   the interleaved temporal ordering of the stream and allows each segment
 *   type to get appropriate visual treatment.
 * - **Thinking state (Zeigarnik):** The pulsing indicator creates a sense of
 *   progress. When tool executions are visible alongside, users see the agent
 *   "working" rather than staring at a static "Thinking..." text.
 */

/**
 * Render a single stream segment from the timeline.
 */
function StreamSegmentRenderer({ segment }: { segment: StreamSegment }): React.ReactElement {
  switch (segment.type) {
    case 'thinking':
      return <ThinkingBlock segment={segment} />
    case 'text':
      if (!segment.content) return <></>
      return (
        <div className="text-sm prose prose-sm dark:prose-invert max-w-none leading-relaxed">
          <MarkdownRenderer content={segment.content} />
        </div>
      )
    default:
      return <></>
  }
}

export function MessageBubble({ message, runningToolCount = 0 }: MessageBubbleProps): React.ReactElement {
  const isUser = message.role === 'user'
  const hasTimeline = message.timeline && message.timeline.length > 0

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
          <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
        ) : hasTimeline ? (
          <div className="space-y-1">
            {message.timeline!.map((segment, idx) => (
              <StreamSegmentRenderer key={`${segment.type}-${segment.contentIndex}-${idx}`} segment={segment} />
            ))}
          </div>
        ) : message.content ? (
          <div className="text-sm prose prose-sm dark:prose-invert max-w-none leading-relaxed">
            <MarkdownRenderer content={message.content} />
          </div>
        ) : (
          <div className="flex items-center gap-2.5 text-sm text-pi-text-muted">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pi-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-pi-accent" />
            </span>
            <span>
              {runningToolCount > 0
                ? `Running ${runningToolCount} tool${runningToolCount !== 1 ? 's' : ''}…`
                : 'Thinking…'}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
