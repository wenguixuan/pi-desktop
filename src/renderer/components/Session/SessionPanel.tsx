import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useSessions } from '../../hooks/useSessions'
import { LoadingSpinner } from '../Common/LoadingSpinner'

/**
 * SessionPanel — displays the session list in the sidebar with context menu.
 *
 * Shows loading state, empty state, and the list of sessions.
 * Each session item has a right-click context menu with rename/delete/fork actions.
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
    <>
      <DropdownMenu.Label className="px-4 py-1 text-xs font-semibold uppercase tracking-wider text-pi-text-muted">
        Sessions
      </DropdownMenu.Label>
      <ul className="py-2" role="listbox">
        {sessions.map((session) => (
          <li key={session.id}>
            <SessionContextMenu sessionId={session.id}>
              <button
                onClick={() => setActiveSessionId(session.id)}
                role="option"
                aria-selected={session.id === activeSessionId}
                aria-current={session.id === activeSessionId ? 'page' : undefined}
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
            </SessionContextMenu>
          </li>
        ))}
      </ul>
    </>
  )
}

/**
 * SessionContextMenu — right-click context menu for session items.
 *
 * Provides rename, delete, and fork actions via Radix DropdownMenu.
 */
function SessionContextMenu({
  sessionId,
  children,
}: {
  sessionId: string
  children: React.ReactNode
}): React.ReactElement {
  const handleRename = () => {
    // TODO: Implement rename dialog
    console.log('Rename session:', sessionId)
  }

  const handleDelete = () => {
    // TODO: Implement delete with confirmation
    console.log('Delete session:', sessionId)
  }

  const handleFork = () => {
    // TODO: Implement fork session
    console.log('Fork session:', sessionId)
  }

  return (
    <DropdownMenu.Root>
      <DropdownMenu.Trigger asChild>
        {children}
      </DropdownMenu.Trigger>

      <DropdownMenu.Portal>
        <DropdownMenu.Content
          className="z-50 min-w-[160px] rounded-md bg-pi-surface border border-pi-border shadow-lg p-1 data-[side=bottom]:animate-in data-[side=left]:animate-in data-[side=right]:animate-in data-[side=top]:animate-in data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2"
          sideOffset={4}
          align="start"
        >
          <DropdownMenu.Item
            onSelect={handleRename}
            className="flex items-center gap-2 px-2 py-1.5 text-sm text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Rename
          </DropdownMenu.Item>

          <DropdownMenu.Item
            onSelect={handleFork}
            className="flex items-center gap-2 px-2 py-1.5 text-sm text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 3v12" />
              <path d="M18 9v12" />
              <path d="M6 15a3 3 0 100-6 3 3 0 000 6z" />
              <path d="M18 9a3 3 0 100-6 3 3 0 000 6z" />
              <path d="M6 15a3 3 0 016 0 3 3 0 01-6 0z" />
              <path d="M12 18a3 3 0 006 0 3 3 0 00-6 0z" />
            </svg>
            Fork
          </DropdownMenu.Item>

          <DropdownMenu.Separator className="my-1 h-px bg-pi-border" />

          <DropdownMenu.Item
            onSelect={handleDelete}
            className="flex items-center gap-2 px-2 py-1.5 text-sm text-pi-error rounded-sm cursor-pointer outline-none hover:bg-pi-error-bg data-[highlighted]:bg-pi-error-bg"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M3 6h18" />
              <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
            </svg>
            Delete
          </DropdownMenu.Item>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}
