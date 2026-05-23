import { useCallback, useMemo, useRef, useState } from 'react'
import * as Popover from '@radix-ui/react-popover'
import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { useSessions } from '../../hooks/useSessions'
import type { SessionInfo } from '../../stores/session-store'
import { LoadingSpinner } from '../Common/LoadingSpinner'

/**
 * SessionSelector — dropdown/flyout for quick session switching with
 * rename/delete/fork actions on each session item.
 *
 * Provides a searchable list of sessions with keyboard navigation
 * and context-menu actions for session management.
 */

interface SessionSelectorProps {
  /** Called when a session is selected */
  onSelectSession?: (sessionId: string, path: string) => void
  /** Placement of the popover */
  align?: 'start' | 'center' | 'end'
  /** Called when rename is requested for a session */
  onRenameRequest?: (session: SessionInfo) => void
  /** Called when delete is requested for a session */
  onDeleteRequest?: (session: SessionInfo) => void
}

export function SessionSelector({
  onSelectSession,
  align = 'start',
  onRenameRequest,
  onDeleteRequest,
}: SessionSelectorProps): React.ReactElement {
  const { sessions, activeSessionId, isLoading, setActiveSessionId, forkSession } = useSessions()
  const [open, setOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)
  const [focusedIndex, setFocusedIndex] = useState(0)

  // Filter sessions by search query
  const filteredSessions = useMemo(() => {
    if (!searchQuery.trim()) return sessions
    const q = searchQuery.toLowerCase()
    return sessions.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q),
    )
  }, [sessions, searchQuery])

  // Reset search and focus when opening
  const handleOpenChange = useCallback((newOpen: boolean) => {
    setOpen(newOpen)
    if (newOpen) {
      setSearchQuery('')
      setFocusedIndex(0)
      // Focus the input after the popover opens
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [])

  // Handle keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault()
          setFocusedIndex((prev) => Math.min(prev + 1, filteredSessions.length - 1))
          break
        case 'ArrowUp':
          e.preventDefault()
          setFocusedIndex((prev) => Math.max(prev - 1, 0))
          break
        case 'Enter': {
          e.preventDefault()
          const selected = filteredSessions[focusedIndex]
          if (selected) {
            handleSelect(selected.id, selected.path)
          }
          break
        }
        case 'Escape':
          setOpen(false)
          break
      }
    },
    [filteredSessions, focusedIndex],
  )

  // Handle session selection
  const handleSelect = useCallback(
    (sessionId: string, path: string) => {
      setActiveSessionId(sessionId)
      onSelectSession?.(sessionId, path)
      setOpen(false)
    },
    [setActiveSessionId, onSelectSession],
  )

  // Handle fork
  const handleFork = useCallback(
    async (session: SessionInfo) => {
      const newId = await forkSession(session.path)
      if (newId) {
        setActiveSessionId(newId)
      }
      setOpen(false)
    },
    [forkSession, setActiveSessionId],
  )

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          className="flex items-center gap-2 px-3 py-1.5 text-sm text-pi-text-muted hover:text-pi-text hover:bg-pi-surface rounded transition-colors"
          aria-label="Switch session"
          title="Switch session (Ctrl+Shift+S)"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 002 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z" />
            <path d="M12 22V12" />
          </svg>
          <span className="hidden sm:inline">Sessions</span>
        </button>
      </Popover.Trigger>

      <Popover.Portal>
        <Popover.Content
          className="z-50 w-72 rounded-lg bg-pi-surface border border-pi-border shadow-xl p-2 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95"
          sideOffset={4}
          align={align}
          onKeyDown={handleKeyDown}
        >
          {/* Search input */}
          <div className="relative mb-2">
            <input
              ref={inputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setFocusedIndex(0)
              }}
              placeholder="Search sessions..."
              className="w-full px-3 py-1.5 text-sm bg-pi-surface-dim border border-pi-border rounded outline-none focus:border-pi-accent text-pi-text placeholder:text-pi-text-muted/50"
            />
          </div>

          {/* Session list */}
          <div className="max-h-64 overflow-y-auto">
            {isLoading ? (
              <div className="flex justify-center py-4">
                <LoadingSpinner />
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="px-3 py-4 text-center text-sm text-pi-text-muted">
                {searchQuery ? 'No sessions match your search.' : 'No sessions found.'}
              </div>
            ) : (
              <ul className="space-y-0.5" role="listbox">
                {filteredSessions.map((session, index) => {
                  const isActive = session.id === activeSessionId
                  const isFocused = index === focusedIndex

                  return (
                    <li key={session.id} role="option" aria-selected={isActive}>
                      <div className="flex items-center group">
                        <button
                          onClick={() => handleSelect(session.id, session.path)}
                          onMouseEnter={() => setFocusedIndex(index)}
                          className={`
                            flex-1 text-left px-3 py-2 text-sm rounded-l transition-colors
                            ${isActive
                              ? 'bg-pi-accent-subtle/20 text-pi-text font-medium'
                              : isFocused
                                ? 'bg-pi-surface text-pi-text'
                                : 'text-pi-text-muted hover:bg-pi-surface hover:text-pi-text'
                            }
                          `}
                        >
                          <div className="flex items-center justify-between">
                            <span className="truncate block flex-1">{session.name}</span>
                            {isActive && (
                              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 ml-2 text-pi-accent">
                                <path d="M20 6L9 17l-5-5" />
                              </svg>
                            )}
                          </div>
                          <span className="text-xs opacity-60">
                            {session.messageCount} messages
                          </span>
                        </button>

                        {/* Context menu trigger */}
                        <DropdownMenu.Root>
                          <DropdownMenu.Trigger asChild>
                            <button
                              className="shrink-0 px-1.5 py-2 text-pi-text-muted opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-pi-text transition-opacity rounded-r hover:bg-pi-surface"
                              aria-label="Session actions"
                              tabIndex={-1}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                <circle cx="12" cy="5" r="2" />
                                <circle cx="12" cy="12" r="2" />
                                <circle cx="12" cy="19" r="2" />
                              </svg>
                            </button>
                          </DropdownMenu.Trigger>

                          <DropdownMenu.Portal>
                            <DropdownMenu.Content
                              className="z-[60] min-w-[140px] rounded-md bg-pi-surface border border-pi-border shadow-lg p-1 data-[side=bottom]:animate-in data-[side=left]:animate-in data-[side=right]:animate-in data-[side=top]:animate-in"
                              sideOffset={4}
                              align="end"
                            >
                              <DropdownMenu.Item
                                onSelect={() => onRenameRequest?.(session)}
                                className="flex items-center gap-2 px-2 py-1.5 text-sm text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                                  <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                                </svg>
                                Rename
                              </DropdownMenu.Item>

                              <DropdownMenu.Item
                                onSelect={() => handleFork(session)}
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
                                onSelect={() => onDeleteRequest?.(session)}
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
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>

          {/* Footer */}
          <div className="mt-2 pt-2 border-t border-pi-border text-[10px] text-pi-text-muted/50 text-center">
            {sessions.length} total sessions
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
