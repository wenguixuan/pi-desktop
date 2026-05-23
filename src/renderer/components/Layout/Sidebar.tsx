import { useCallback, useState } from 'react'
import { useUiStore } from '../../stores/ui-store'
import { useSessions } from '../../hooks/useSessions'
import { SessionPanel } from '../Session/SessionPanel'

/**
 * Sidebar — left panel containing session navigation and management.
 *
 * Collapsible via the UI store. Uses a fixed width that can be resized in later iterations.
 */
export function Sidebar(): React.ReactElement | null {
  const { sidebarOpen, sidebarWidth } = useUiStore()
  const { createNewSession } = useSessions()
  const [isCreating, setIsCreating] = useState(false)

  const handleNewSession = useCallback(async () => {
    if (isCreating) return
    setIsCreating(true)
    try {
      await createNewSession()
    } finally {
      setIsCreating(false)
    }
  }, [createNewSession, isCreating])

  if (!sidebarOpen) return null

  return (
    <aside
      className="flex flex-col border-r border-pi-border bg-pi-surface-alt"
      style={{ width: sidebarWidth }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-pi-border">
        <h2 className="text-sm font-semibold text-pi-text">Sessions</h2>
        <button
          onClick={handleNewSession}
          disabled={isCreating}
          className="flex items-center justify-center w-6 h-6 rounded hover:bg-pi-surface text-pi-text-muted hover:text-pi-text transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          aria-label="New session"
          title="New session (Ctrl+Shift+N)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>
      <div className="flex-1 overflow-y-auto">
        <SessionPanel />
      </div>
    </aside>
  )
}
