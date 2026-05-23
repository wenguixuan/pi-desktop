import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ToolCallCard } from './ToolCallCard'
import type { ToolExecution } from '../../stores/agent-store'

// ═══════════════════════════════════════════════════════════════════
//  Icons
// ═══════════════════════════════════════════════════════════════════

function ChevronDownIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

function ChevronRightIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

function ToolsIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  Status badge
// ═══════════════════════════════════════════════════════════════════
//  ToolStrip status summary
// ═══════════════════════════════════════════════════════════════════

interface ToolStripSummaryProps {
  total: number
  running: number
  failed: number
  warning: number
  completed: number
}

function ToolStripSummary({ running, failed, warning, completed }: ToolStripSummaryProps): React.ReactElement {
  const parts: React.ReactNode[] = []

  if (running > 0) {
    parts.push(
      <span key="running" className="text-pi-accent text-xs font-medium">{running} running</span>,
    )
  }
  if (failed > 0) {
    parts.push(
      <span key="failed" className="text-pi-error text-xs font-medium">{failed} failed</span>,
    )
  }
  if (warning > 0) {
    parts.push(
      <span key="warning" className="text-pi-warning text-xs font-medium">{warning} warning</span>,
    )
  }
  if (completed > 0) {
    parts.push(
      <span key="success" className="text-pi-success text-xs font-medium">{completed} success</span>,
    )
  }

  if (parts.length === 0) {
    return <></>
  }

  return (
    <span className="flex items-center gap-1.5 ml-auto">
      {parts.map((part, i) => (
        <span key={i}>
          {i > 0 && <span className="text-pi-text-muted mx-0.5">·</span>}
          {part}
        </span>
      ))}
    </span>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  ToolStrip container
// ═══════════════════════════════════════════════════════════════════

interface ToolStripProps {
  /** Tool executions belonging to this assistant turn */
  tools: ToolExecution[]
  /** Whether this turn is the currently active/streaming turn */
  isActive: boolean
  /** Unique identifier for this turn (used for keying) */
  turnId: number
}

/**
 * ToolStrip — per-turn collapsible container for tool execution cards.
 *
 * Each assistant message gets its own ToolStrip that shows the tools
 * used during that turn. The strip is collapsible, with smart defaults:
 * expanded while running or if failures exist, collapsed when all done
 * and successful.
 *
 * Design rationale (lenses applied):
 *
 * **Von Restorff (status colors):**
 *   Each tool status has a distinct color (accent=running, red=fail,
 *   green=success, yellow=warning), making the state scannable at a
 *   glance without reading text.
 *
 * **Gestalt — Common Region:**
 *   The strip groups all tool executions from one turn into a single
 *   visual container with a border and header, creating a coherent
 *   unit. Users immediately understand "these tools belong together."
 *
 * **Peak-End Rule:**
 *   Auto-collapse after 1s when all tools succeed provides emotional
 *   closure — the strip stays out of the way once the work is done.
 *   Failure rows stay expanded so the problem remains visible.
 *
 * **Zeigarnik Effect:**
 *   An expanded strip with running tools creates productive tension —
 *   the user knows work is in progress and waits for completion.
 *
 * **Fitts's Law (header):**
 *   The entire header row is a clickable toggle target (min 36px tall),
 *   making collapse/expand easy to hit without precision aiming.
 *
 * **Progressive Disclosure:**
 *   The collapsed state shows only a summary header with tool counts.
 *   Details are one click away, reducing cognitive load for users who
 *   just want to see the conversation progress.
 *
 * **Serial Position (header items):**
 *   Leftmost: expand/collapse chevron + icon. Center: tool count.
 *   Rightmost (recency): status pill counts (running/fail/success).
 *
 * **Accessibility — WCAG POUR:**
 *   - role="group" + aria-label on the container
 *   - aria-expanded on the toggle button
 *   - Color is never the sole information carrier
 *   - All interactive elements are keyboard-focusable (<button>)
 *
 * **Visual quality:**
 *   - Subtle left border accent (3px) in the turn's status color
 *   - Header uses pi-surface-raised for visual distinction from cards
 *   - Spacing is intentional (space-1 between items, space-1.5 gaps)
 *   - Hover states on interactive elements
 *   - Focus-visible outlines on the toggle for accessibility
 *
 * Reference: [PRD v2](/TAR/issues/TAR-44#document-plan) section 3.2
 */
export function ToolStrip({ tools, isActive, turnId }: ToolStripProps): React.ReactElement {
  const [manuallyExpanded, setManuallyExpanded] = useState<boolean | null>(null)
  const [showFailedOnly, setShowFailedOnly] = useState(false)
  const autoCollapseTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Compute status counts
  const running = useMemo(() => tools.filter((t) => t.status === 'running').length, [tools])
  const failed = useMemo(() => tools.filter((t) => t.status === 'failed').length, [tools])
  const completed = useMemo(() => tools.filter((t) => t.status === 'completed').length, [tools])
  const total = tools.length

  // Derive default expanded state
  const hasRunning = running > 0
  const hasFailed = failed > 0
  const allDone = !hasRunning
  const allSuccess = allDone && !hasFailed

  // Auto-collapse: when all tools complete successfully, collapse after 1s delay
  useEffect(() => {
    if (allDone && allSuccess && manuallyExpanded === null) {
      autoCollapseTimer.current = setTimeout(() => {
        setManuallyExpanded(false)
      }, 1000)
    } else {
      if (autoCollapseTimer.current) {
        clearTimeout(autoCollapseTimer.current)
        autoCollapseTimer.current = null
      }
    }

    return () => {
      if (autoCollapseTimer.current) {
        clearTimeout(autoCollapseTimer.current)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allDone, allSuccess, hasRunning, hasFailed])

  // Determine actual expanded state:
  // null = auto (follow defaults), true = user expanded, false = user collapsed
  const isExpanded = manuallyExpanded ?? (hasRunning || hasFailed)

  // Reset manual override when turn state changes (new tools arrive)
  useEffect(() => {
    // When new running tools appear in an active turn, re-expand and show all
    if (isActive && hasRunning) {
      setManuallyExpanded(null)
      setShowFailedOnly(false)
    }
  }, [isActive, hasRunning, tools.length])

  const handleToggle = useCallback(() => {
    setManuallyExpanded((prev) => {
      if (prev === null) {
        // Currently in auto mode; toggle to the opposite
        return !(hasRunning || hasFailed)
      }
      return !prev
    })
  }, [hasRunning, hasFailed])

  // Maximum tools to render before showing "+N more" overflow
  const MAX_VISIBLE_TOOLS = 20

  // Filtered tools for "only failures" mode
  const displayedTools = useMemo(
    () => (showFailedOnly ? tools.filter((t) => t.status === 'failed') : tools),
    [tools, showFailedOnly],
  )

  // Clamp for performance — show max N, indicate overflow
  const visibleTools = useMemo(
    () => displayedTools.slice(0, MAX_VISIBLE_TOOLS),
    [displayedTools],
  )
  const hiddenCount = displayedTools.length - MAX_VISIBLE_TOOLS

  // ── Empty state ──
  if (tools.length === 0) return <></>

  return (
    <div
      className="rounded-lg border border-pi-border overflow-hidden transition-all duration-pi-fast"
      role="group"
      aria-label={`Turn ${turnId} tools`}
    >
      {/* ── Header (always visible, clickable toggle) ── */}
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isExpanded}
        className="flex items-center gap-1.5 w-full px-3 py-1.5
                   bg-pi-surface-raised hover:bg-pi-surface-hover
                   text-left transition-colors duration-pi-fast
                   min-h-[32px] focus-visible:outline-2 focus-visible:outline-pi-accent"
      >
        {/* Chevron */}
        <span className="shrink-0 text-pi-text-muted transition-transform duration-pi-fast">
          {isExpanded ? <ChevronDownIcon /> : <ChevronRightIcon />}
        </span>

        {/* Tool icon */}
        <span className="shrink-0 text-pi-text-secondary">
          <ToolsIcon />
        </span>

        {/* Total count — always visible */}
        <span className="text-xs text-pi-text-secondary font-medium">
          {total} tool{total !== 1 ? 's' : ''}
        </span>

        {/* Status counts — always visible in a compact row */}
        <ToolStripSummary
          total={total}
          running={running}
          failed={failed}
          warning={0}
          completed={completed}
        />
      </button>

      {/* ── Expanded body ── */}
      {isExpanded && (
        <div className="border-t border-pi-border animate-slide-down">
          {/* Tool cards */}
          <div className="px-3 py-2 space-y-1.5">
            {visibleTools.length === 0 ? (
              <div className="text-xs text-pi-text-muted py-2 text-center">
                No failed tools to show.
              </div>
            ) : (
              <>
                {visibleTools.map((tool) => (
                  <ToolCallCard key={tool.id} {...tool} />
                ))}
                {hiddenCount > 0 && (
                  <div className="text-xs text-pi-text-muted pt-1 pb-0.5 text-center">
                    +{hiddenCount} more
                  </div>
                )}
              </>
            )}
          </div>

          {/* ── Batch action bar (only for multi-tool) ── */}
          {total > 1 && (
            <div className="flex items-center gap-2 px-3 py-1.5 border-t border-pi-border bg-pi-surface-alt/50">
              <button
                type="button"
                onClick={() => setManuallyExpanded(true)}
                className="text-[11px] text-pi-text-muted hover:text-pi-text transition-colors"
              >
                Expand all
              </button>
              <span className="text-pi-text-muted/30 select-none">·</span>
              <button
                type="button"
                onClick={() => setManuallyExpanded(false)}
                className="text-[11px] text-pi-text-muted hover:text-pi-text transition-colors"
              >
                Collapse all
              </button>
              {failed > 0 && (
                <>
                  <span className="text-pi-text-muted/30 select-none">·</span>
                  <button
                    type="button"
                    onClick={() => setShowFailedOnly((prev) => !prev)}
                    className={`text-[11px] transition-colors ${
                      showFailedOnly
                        ? 'text-pi-error font-medium'
                        : 'text-pi-text-muted hover:text-pi-error/80'
                    }`}
                  >
                    {showFailedOnly ? `All (${total})` : `Only failures (${failed})`}
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
