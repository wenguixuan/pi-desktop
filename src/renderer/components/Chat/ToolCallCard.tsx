import { useCallback, useState } from 'react'

interface ToolCallCardProps {
  toolName: string
  args: Record<string, unknown>
  status: 'running' | 'completed' | 'failed'
  output?: string
}

/**
 * ToolCallCard — visualizes a tool execution (read, write, bash, edit, grep, find, ls).
 *
 * Architecture: Expandable card pattern. Shows tool name and a brief argument summary
 * in the collapsed state, with expand/collapse for full output.
 * Status is indicated by icon and color: spinning for running, green for completed, red for failed.
 */
export function ToolCallCard({ toolName, args, status, output }: ToolCallCardProps): React.ReactElement {
  const [expanded, setExpanded] = useState(status === 'running')

  const toggleExpanded = useCallback(() => {
    setExpanded((prev) => !prev)
  }, [])

  const statusIcon = () => {
    switch (status) {
      case 'running':
        return (
          <svg className="animate-spin w-3.5 h-3.5 text-pi-accent" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
        )
      case 'completed':
        return (
          <svg className="w-3.5 h-3.5 text-green-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        )
      case 'failed':
        return (
          <svg className="w-3.5 h-3.5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <path d="M15 9l-6 6M9 9l6 6" />
          </svg>
        )
    }
  }

  // Format arguments for display
  const argSummary = Object.entries(args)
    .slice(0, 2)
    .map(([key, value]) => {
      const val = typeof value === 'string' ? value : JSON.stringify(value)
      return `${key}: ${val.length > 60 ? val.slice(0, 60) + '...' : val}`
    })
    .join(', ')

  const outputId = `toolcall-output-${toolName.replace(/[^a-zA-Z0-9]/g, '-')}`

  return (
    <div className={`my-2 rounded-lg border overflow-hidden transition-colors ${
      status === 'running'
        ? 'border-pi-accent/30 bg-pi-accent/5'
        : status === 'completed'
          ? 'border-green-500/20 bg-green-500/5'
          : 'border-red-500/20 bg-red-500/5'
    }`}>
      {/* Header (always visible) */}
      <button
        onClick={toggleExpanded}
        className="flex items-center gap-2 w-full px-3 py-2 text-left hover:opacity-80 transition-opacity"
        aria-expanded={expanded}
        aria-controls={outputId}
      >
        {statusIcon()}
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-mono font-medium text-pi-text">
            {toolName}
          </span>
          {argSummary && (
            <span className="text-xs text-pi-text-muted truncate">
              {argSummary}
            </span>
          )}
        </div>
        <svg
          className={`w-3 h-3 ml-auto text-pi-text-muted transition-transform ${expanded ? 'rotate-180' : ''}`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {/* Expanded output */}
      {expanded && output && (
        <div id={outputId} className="border-t border-inherit" role="region" aria-label={`${toolName} output`}>
          <pre className="px-3 py-2 text-xs font-mono text-pi-text overflow-x-auto max-h-48 overflow-y-auto whitespace-pre-wrap">
            {output}
          </pre>
        </div>
      )}

      {/* Show "No output" when expanded but empty */}
      {expanded && !output && status === 'running' && (
        <div id={outputId} className="border-t border-inherit px-3 py-2 text-xs text-pi-text-muted" role="region" aria-label={`${toolName} output`}>
          Running...
        </div>
      )}
    </div>
  )
}
