import { useCallback, useState } from 'react'
import type { ToolExecution } from '../../stores/agent-store'

// ── Tool-type metadata ──────────────────────────────────────────────
// Each tool gets a distinct icon, label, and base color so users can
// visually scan the kind of action taken (Von Restorff effect).
// Color independence is maintained — shape + label carry the meaning.

type ToolMeta = {
  icon: React.ReactNode
  label: string
  color: {
    border: string
    bg: string
    dot: string
  }
}

function ReadIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M2 3h6a4 4 0 014 4v14a3 3 0 00-3-3H2z" />
      <path d="M22 3h-6a4 4 0 00-4 4v14a3 3 0 013-3h7z" />
    </svg>
  )
}

function WriteIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  )
}

function BashIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M4 17l6-6-6-6" />
      <path d="M12 19h8" />
    </svg>
  )
}

function EditIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="9" y1="15" x2="15" y2="15" />
    </svg>
  )
}

function SearchIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="11" cy="11" r="8" />
      <path d="M21 21l-4.35-4.35" />
    </svg>
  )
}

function GlobeIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="2" y1="12" x2="22" y2="12" />
      <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z" />
    </svg>
  )
}

function ToolIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
    </svg>
  )
}

const TOOL_META: Record<string, ToolMeta> = {
  read: {
    icon: <ReadIcon />,
    label: 'Read',
    color: { border: 'border-sky-500/20', bg: 'bg-sky-500/5', dot: 'text-sky-500' },
  },
  write: {
    icon: <WriteIcon />,
    label: 'Write',
    color: { border: 'border-amber-500/20', bg: 'bg-amber-500/5', dot: 'text-amber-500' },
  },
  bash: {
    icon: <BashIcon />,
    label: 'Command',
    color: { border: 'border-purple-500/20', bg: 'bg-purple-500/5', dot: 'text-purple-500' },
  },
  edit: {
    icon: <EditIcon />,
    label: 'Edit',
    color: { border: 'border-orange-500/20', bg: 'bg-orange-500/5', dot: 'text-orange-500' },
  },
  grep: {
    icon: <SearchIcon />,
    label: 'Search',
    color: { border: 'border-emerald-500/20', bg: 'bg-emerald-500/5', dot: 'text-emerald-500' },
  },
  find: {
    icon: <SearchIcon />,
    label: 'Find',
    color: { border: 'border-emerald-500/20', bg: 'bg-emerald-500/5', dot: 'text-emerald-500' },
  },
  ls: {
    icon: <GlobeIcon />,
    label: 'List',
    color: { border: 'border-teal-500/20', bg: 'bg-teal-500/5', dot: 'text-teal-500' },
  },
}

function getToolMeta(toolName: string): ToolMeta {
  return TOOL_META[toolName] ?? {
    icon: <ToolIcon />,
    label: toolName,
    color: { border: 'border-pi-border', bg: 'bg-pi-surface-alt/50', dot: 'text-pi-text-muted' },
  }
}

// ── Summary extraction ─────────────────────────────────────────────
// Produce a human-friendly one-liner about what the tool did.
// This is the "Recognition over Recall" principle — users shouldn't
// need to expand the card to understand what happened.

function getToolSummary(toolName: string, args: Record<string, unknown>, output?: string): string {
  switch (toolName) {
    case 'read': {
      const path = String(args.path ?? args.filePath ?? '')
      const lines = output ? output.split('\n').length : 0
      const lineInfo = lines > 0 ? ` (${lines} lines)` : ''
      return `Read ${path}${lineInfo}`
    }
    case 'write': {
      const path = String(args.path ?? args.filePath ?? '')
      const contentLen = typeof args.content === 'string' ? args.content.length : 0
      return `Wrote ${path} (${contentLen} chars)`
    }
    case 'bash': {
      const cmd = String(args.command ?? '')
      const truncated = cmd.length > 60 ? cmd.slice(0, 60) + '…' : cmd
      const exitCode = output ? extractExitCode(output) : undefined
      return exitCode !== undefined ? `❯ ${truncated} → exit ${exitCode}` : `❯ ${truncated}`
    }
    case 'edit': {
      const path = String(args.path ?? '')
      const editsLen = Array.isArray(args.edits) ? args.edits.length : 1
      return `Edited ${path} (${editsLen} change${editsLen !== 1 ? 's' : ''})`
    }
    case 'grep': {
      const pattern = String(args.pattern ?? '')
      const path = String(args.path ?? '')
      const matches = output ? output.split('\n').filter(l => l.trim()).length : 0
      return `Searched ${path} for "${pattern}" — ${matches} match${matches !== 1 ? 'es' : ''}`
    }
    case 'find': {
      const pattern = String(args.pattern ?? args.glob ?? '')
      const path = String(args.path ?? '.')
      const matches = output ? output.split('\n').filter(l => l.trim()).length : 0
      return `Found ${matches} file${matches !== 1 ? 's' : ''} matching "${pattern}" in ${path}`
    }
    case 'ls': {
      const path = String(args.path ?? '.')
      const entries = output ? output.split('\n').filter(l => l.trim()).length : 0
      return `Listed ${path} — ${entries} entr${entries !== 1 ? 'ies' : 'y'}`
    }
    default:
      return argFallback(args)
  }
}

function argFallback(args: Record<string, unknown>): string {
  return Object.entries(args)
    .slice(0, 2)
    .map(([key, value]) => {
      const val = typeof value === 'string' ? value : JSON.stringify(value)
      return `${key}: ${val.length > 60 ? val.slice(0, 60) + '…' : val}`
    })
    .join(', ')
}

function extractExitCode(output: string): number | undefined {
  // Common exit code patterns in tool output
  const match = output.match(/exit code:?\s*(\d+)/i)
  if (match) return parseInt(match[1] ?? '0', 10)
  return undefined
}

// ── ToolCallCard ────────────────────────────────────────────────────

interface ToolCallCardProps extends ToolExecution {}

/**
 * ToolCallCard — displays a single tool execution with type-specific visuals.
 *
 * Design decisions (design lenses applied):
 * - **Von Restorff (distinct icons/colors per tool type):** Users can visually
 *   classify "this was a search" vs "this was a write" without reading text.
 * - **Recognition over Recall (completion summary):** The collapsed state shows
 *   what the tool achieved, not raw arguments — users recognize the outcome.
 * - **Gestalt — Common Region:** Cards are grouped with their assistant message
 *   by MessageList, creating a coherent visual unit per turn.
 * - **Fitts's Law (expand target):** The entire header row is clickable.
 * - **Peak-End Rule:** Status transitions (spinning → checkmark/x) provide
 *   emotional closure at the end of each tool execution.
 * - **Accessibility — WCAP POUR:** Color is never the sole carrier; each tool
 *   has a unique icon and label text. Sufficient contrast ratios maintained.
 */
export function ToolCallCard({ toolName, args, status, output }: ToolCallCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(false)

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev)
  }, [])

  const meta = getToolMeta(toolName)
  const isRunning = status === 'running'
  const isFailed = status === 'failed'
  const isCompleted = status === 'completed'
  const borderColor = isFailed ? 'border-red-500/20' : meta.color.border
  const bgColor = isFailed ? 'bg-red-500/5' : meta.color.bg

  // Build a human-readable summary
  const summary = isRunning
    ? `Running ${meta.label.toLowerCase()}…`
    : getToolSummary(toolName, args, output)

  // If completed with output, show a glimpse of the result
  const resultPreview = isCompleted && output
    ? output.split('\n').slice(0, 3).join('\n')
    : undefined

  const cardId = `toolcall-${toolName.replace(/[^a-zA-Z0-9]/g, '-')}-${args.path ?? args.command ?? args.pattern ?? ''}`.slice(0, 64)
  const outputId = `${cardId}-output`

  return (
    <div
      className={`rounded-lg border overflow-hidden transition-colors duration-pi-fast ${borderColor} ${bgColor}`}
    >
      {/* Header row — always visible, clickable to expand */}
      <button
        onClick={toggleExpanded}
        className="flex items-center gap-2 w-full px-3 py-2 text-left hover:opacity-80 transition-opacity min-h-[36px]"
        aria-expanded={expanded}
        aria-controls={outputId}
      >
        {/* Status indicator */}
        <span className="shrink-0">
          {isRunning ? (
            <svg className="animate-spin w-3.5 h-3.5 text-pi-accent" viewBox="0 0 24 24" fill="none" aria-label="Running">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          ) : isFailed ? (
            <svg className="w-3.5 h-3.5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Failed">
              <circle cx="12" cy="12" r="10" />
              <path d="M15 9l-6 6M9 9l6 6" />
            </svg>
          ) : (
            <svg className="w-3.5 h-3.5 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-label="Completed">
              <path d="M20 6L9 17l-5-5" />
            </svg>
          )}
        </span>

        {/* Tool type icon + name */}
        <span className={`shrink-0 ${meta.color.dot}`}>
          {meta.icon}
        </span>

        {/* Summary text */}
        <span className={`flex-1 text-xs truncate min-w-0 ${
          isRunning ? 'text-pi-text' : isFailed ? 'text-red-600' : 'text-pi-text'
        }`}>
          {summary}
        </span>

        {/* Expand/collapse chevron */}
        <svg
          className={`w-3 h-3 shrink-0 text-pi-text-muted transition-transform duration-pi-fast ${
            expanded ? 'rotate-180' : ''
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Expanded content area */}
      {expanded && (
        <div id={outputId} className="border-t border-inherit" role="region" aria-label={`${meta.label} output`}>
          {output ? (
            <div className="relative">
              <pre className="px-3 py-2 text-xs font-mono text-pi-text overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap leading-relaxed">
                {output}
              </pre>
              {/* Line count badge for long outputs */}
              {output.split('\n').length > 10 && (
                <div className="sticky bottom-0 px-3 py-1 text-[10px] text-pi-text-muted bg-inherit border-t border-inherit text-right">
                  {output.split('\n').length} lines
                </div>
              )}
            </div>
          ) : isRunning ? (
            <div className="px-3 py-2 text-xs text-pi-text-muted flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-pi-accent animate-pulse" />
              Waiting for output…
            </div>
          ) : (
            <div className="px-3 py-2 text-xs text-pi-text-muted italic">
              No output
            </div>
          )}
        </div>
      )}

      {/* Result preview when collapsed and completed — signal what was achieved */}
      {!expanded && resultPreview && isCompleted && (
        <div className="px-3 pb-1.5">
          <div className="text-[10px] text-pi-text-muted font-mono line-clamp-1 leading-relaxed">
            {resultPreview.length > 80 ? resultPreview.slice(0, 80) + '…' : resultPreview}
          </div>
        </div>
      )}
    </div>
  )
}
