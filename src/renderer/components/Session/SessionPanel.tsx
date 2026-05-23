import { useCallback, useState } from 'react'
import { useSessions } from '../../hooks/useSessions'
import { SessionTree } from './SessionTree'
import { SessionSelector } from './SessionSelector'
import { LoadingSpinner } from '../Common/LoadingSpinner'

/**
 * SessionPanel — displays the session tree in the sidebar with context menu
 * and quick session switching.
 *
 * Shows loading state, empty state, and the virtual-scrolled tree view.
 * The tree supports expand/collapse, fork, and node click for navigation.
 */

export function SessionPanel(): React.ReactElement {
  const { sessions, activeSessionId, isLoading, setActiveSessionId, forkSession } = useSessions()
  const [treeEntryId, setTreeEntryId] = useState<string | null>(null)

  // Find active session info for the header
  const activeSession = sessions.find((s) => s.id === activeSessionId)

  // Handle tree node click
  const handleNodeClick = useCallback((entryId: string) => {
    setTreeEntryId(entryId)
    console.log('Tree node clicked:', entryId)
  }, [])

  // Handle fork from tree
  const handleFork = useCallback(
    async (entryId: string) => {
      if (!activeSessionId) return
      const newSessionId = await forkSession(entryId)
      if (newSessionId) {
        setActiveSessionId(newSessionId)
      }
    },
    [activeSessionId, forkSession, setActiveSessionId],
  )

  // Handle session selection
  const handleSelectSession = useCallback(
    (sessionId: string) => {
      setActiveSessionId(sessionId)
    },
    [setActiveSessionId],
  )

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
    <div className="flex flex-col h-full">
      {/* Header with session selector */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-pi-border">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted shrink-0">
            Session
          </span>
          {activeSession && (
            <span className="text-sm text-pi-text truncate" title={activeSession.id}>
              {activeSession.name}
            </span>
          )}
        </div>
        <SessionSelector onSelectSession={handleSelectSession} align="end" />
      </div>

      {/* Tree view */}
      <div className="flex-1 min-h-0">
        <SessionTree
          onNodeClick={handleNodeClick}
          onFork={handleFork}
          activeEntryId={treeEntryId}
        />
      </div>
    </div>
  )
}
