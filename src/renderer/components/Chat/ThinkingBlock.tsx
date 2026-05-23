import { useCallback, useState } from 'react'
import type { StreamSegment } from '../../stores/agent-store'

// ═══════════════════════════════════════════════════════════════════
//  Icons
// ═══════════════════════════════════════════════════════════════════

function BrainIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3a3 3 0 0 0-3 3v1.5a3 3 0 0 1-3 3H4.5a3 3 0 0 0 0 6H6a3 3 0 0 1 3 3V21a3 3 0 0 0 6 0v-1.5a3 3 0 0 1 3-3h1.5a3 3 0 0 0 0-6H18a3 3 0 0 1-3-3V6a3 3 0 0 0-3-3z" />
    </svg>
  )
}

function ChevronDownIcon(): React.ReactElement {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function ChevronRightIcon(): React.ReactElement {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  ThinkingBlock
// ═══════════════════════════════════════════════════════════════════

interface ThinkingBlockProps {
  segment: StreamSegment
}

/**
 * ThinkingBlock — renders a single thinking/thought segment from the stream timeline.
 *
 * Design rationale:
 *
 * **Progressive Disclosure:** Thinking content is collapsed by default to reduce
 * cognitive load. Users who want to see the model's reasoning can click to expand.
 * This follows the pattern established by Claude's web UI.
 *
 * **Von Restorff Effect:** The distinctive icon (brain), muted styling, and
 * collapsible behavior visually distinguish thinking blocks from regular text,
 * making them instantly recognizable.
 *
 * **Zeigarnik Effect:** An incomplete (streaming) thinking block shows an animated
 * pulse indicator, creating productive tension — the user knows the model is
 * still reasoning.
 *
 * **Accessibility (WCAG POUR):**
 * - The block is a <details>/<summary>-like pattern with a <button> and role="region"
 * - aria-expanded, aria-controls provide screen reader state
 * - Color is never the sole carrier; the icon and label carry the meaning
 * - Sufficient contrast on the muted thinking background
 *
 * **Visual quality:**
 * - Left border accent (2px solid) for visual anchoring
 * - Muted background (pi-surface-raised) so it doesn't compete with text content
 * - Italic text for thinking content signals "this is different" (Gestalt contrast)
 * - Smooth expand/collapse animation
 */
export function ThinkingBlock({ segment }: ThinkingBlockProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false)

  const handleToggle = useCallback(() => {
    setExpanded((prev) => !prev)
  }, [])

  const isStreaming = !segment.isComplete
  const outputId = `thinking-${segment.contentIndex}`

  return (
    <div className="my-2 rounded-lg border border-pi-border/40 bg-pi-surface-raised/50 overflow-hidden">
      {/* ── Toggle header ── */}
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={expanded}
        aria-controls={outputId}
        className="flex items-center gap-1.5 w-full px-2.5 py-1.5
                   text-left hover:bg-pi-surface-hover
                   transition-colors duration-pi-fast min-h-[28px]
                   focus-visible:outline-2 focus-visible:outline-pi-accent
                   rounded-none"
      >
        {/* Chevron */}
        <span className="shrink-0 text-pi-text-muted">
          {expanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </span>

        {/* Brain icon */}
        <span className="shrink-0 text-pi-text-muted">
          <BrainIcon />
        </span>

        {/* Label */}
        <span className="text-xs font-medium text-pi-text-muted">
          {isStreaming ? 'Thinking…' : 'Thought'}
        </span>

        {/* Streaming indicator */}
        {isStreaming && (
          <span className="ml-auto flex items-center gap-1">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pi-accent opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-pi-accent" />
            </span>
          </span>
        )}

        {/* Word count when expanded */}
        {expanded && !isStreaming && (
          <span className="ml-auto text-[10px] text-pi-text-muted/60">
            {segment.content.split(/\s+/).filter(Boolean).length} words
          </span>
        )}
      </button>

      {/* ── Expandable content ── */}
      {expanded && (
        <div
          id={outputId}
          role="region"
          aria-label="Model thinking content"
          className="border-t border-pi-border/30"
        >
          <div
            className="px-3 py-2 text-xs leading-relaxed text-pi-text-muted italic
                       font-[family-name:var(--font-mono)] whitespace-pre-wrap"
          >
            {segment.content || (
              <span className="not-italic text-pi-text-muted/40">
                {isStreaming ? 'Awaiting content…' : 'No content'}
              </span>
            )}
          </div>

          {/* Streaming progress indicator at bottom */}
          {isStreaming && segment.content.length > 0 && (
            <div className="h-0.5 bg-pi-surface-alt overflow-hidden">
              <div className="h-full w-1/3 bg-pi-accent/40 rounded-full animate-pulse" />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
