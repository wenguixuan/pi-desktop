import { useSessions } from '../../hooks/useSessions'
import { LoadingSpinner } from '../Common/LoadingSpinner'

/**
 * SessionPanel — displays the session list in the sidebar.
 *
 * Shows loading state, empty state, and the list of sessions.
 */
export function SessionPanel(): React.ReactElement {
  const { sessions, activeSessionId, isLoading, setActiveSessionId } = useSessions()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <LoadingSpinner />
      </div>
    )
  }

  if (sessions.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-pi-text-muted">
        <p>No sessions yet.</p>
        <p className="mt-1">Start a conversation to create one.</p>
      </div>
    )
  }

  return (
    <ul className="py-2">
      {sessions.map((session) => (
        <li key={session.id}>
          <button
            onClick={() => setActiveSessionId(session.id)}
            className={`w-full text-left px-4 py-2 text-sm transition-colors hover:bg-pi-surface ${
              session.id === activeSessionId
                ? 'bg-pi-surface text-pi-text font-medium'
                : 'text-pi-text-muted'
            }`}
          >
            <span className="truncate block">{session.name}</span>
            <span className="text-xs opacity-60">
              {session.messageCount} messages
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}
