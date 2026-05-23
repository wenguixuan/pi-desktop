import { useAgentStore } from '../../stores/agent-store'
import { useSessionStore } from '../../stores/session-store'

/**
 * StatusBar — bottom bar showing connection status, processing state, and session info.
 */
export function StatusBar(): React.ReactElement {
  const { isProcessing, sessionId } = useAgentStore()
  const { sessions } = useSessionStore()

  return (
    <footer className="flex items-center justify-between px-4 py-1.5 border-t border-pi-border bg-pi-surface-alt text-xs text-pi-text-muted">
      <div className="flex items-center gap-3">
        {isProcessing && (
          <span className="flex items-center gap-1.5 text-pi-accent">
            <span className="w-2 h-2 rounded-full bg-pi-accent animate-pulse" />
            Processing
          </span>
        )}
        {sessionId && (
          <span>Session active</span>
        )}
      </div>

      <div className="flex items-center gap-3">
        <span>{sessions.length} sessions</span>
        <span>v0.1.0</span>
      </div>
    </footer>
  )
}
