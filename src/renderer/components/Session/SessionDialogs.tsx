import { useCallback, useEffect, useRef, useState } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import { useSessions } from '../../hooks/useSessions'
import type { SessionInfo } from '../../stores/session-store'

/**
 * RenameSessionDialog — inline Radix Dialog for renaming a session.
 *
 * Validates that the name is non-empty and within a reasonable length.
 * Trims whitespace on submit.
 */

interface RenameSessionDialogProps {
  /** The session to rename, or null to close */
  session: SessionInfo | null
  /** Called after successful rename (or dialog dismissed) */
  onClose: () => void
}

const MAX_SESSION_NAME_LENGTH = 200

export function RenameSessionDialog({
  session,
  onClose,
}: RenameSessionDialogProps): React.ReactElement {
  const { renameSession } = useSessions()
  const [name, setName] = useState(session?.name ?? '')
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  // Reset name when session changes
  useEffect(() => {
    if (session) {
      setName(session.name)
      setError(null)
    }
  }, [session])

  // Auto-focus input when dialog opens
  useEffect(() => {
    if (session) {
      // Use requestAnimationFrame to ensure the dialog is mounted
      requestAnimationFrame(() => {
        inputRef.current?.focus()
        inputRef.current?.select()
      })
    }
  }, [session])

  const handleSubmit = useCallback(async () => {
    const trimmed = name.trim()

    // Validation
    if (!trimmed) {
      setError('Session name cannot be empty.')
      return
    }
    if (trimmed.length > MAX_SESSION_NAME_LENGTH) {
      setError(`Session name must be ${MAX_SESSION_NAME_LENGTH} characters or fewer.`)
      return
    }

    setError(null)
    setIsSubmitting(true)

    try {
      await renameSession(session!.path, trimmed)
      onClose()
    } catch {
      setError('Failed to rename session. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }, [name, session, renameSession, onClose])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !isSubmitting) {
        e.preventDefault()
        handleSubmit()
      }
    },
    [handleSubmit, isSubmitting],
  )

  const open = session !== null

  return (
    <Dialog.Root open={open} onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />

        <Dialog.Content className="fixed z-50 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[90vw] max-w-[400px] rounded-xl border border-pi-border bg-pi-surface shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-bottom-2/50"
          onKeyDown={handleKeyDown}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-pi-border">
            <Dialog.Title className="text-base font-semibold text-pi-text">
              Rename Session
            </Dialog.Title>
            <Dialog.Close className="p-1 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors" aria-label="Cancel rename">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="px-5 py-4 space-y-3">
            <label htmlFor="session-name" className="text-sm font-medium text-pi-text">
              Session Name
            </label>
            <input
              ref={inputRef}
              id="session-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value)
                if (error) setError(null)
              }}
              placeholder="Enter a new name..."
              className={`w-full px-3 py-2 text-sm bg-pi-surface-dim border rounded outline-none text-pi-text placeholder:text-pi-text-muted/50 focus:border-pi-accent ${
                error ? 'border-pi-error' : 'border-pi-border'
              }`}
              maxLength={MAX_SESSION_NAME_LENGTH + 50}
              disabled={isSubmitting}
              autoComplete="off"
            />
            {error && (
              <p className="text-xs text-pi-error" role="alert">
                {error}
              </p>
            )}
            <p className="text-xs text-pi-text-muted">
              {name.length}/{MAX_SESSION_NAME_LENGTH} characters
            </p>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-5 py-3 border-t border-pi-border bg-pi-surface-alt">
            <Dialog.Close className="px-4 py-1.5 text-sm rounded-lg border border-pi-border text-pi-text hover:bg-pi-surface transition-colors">
              Cancel
            </Dialog.Close>
            <button
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="px-4 py-1.5 text-sm rounded-lg bg-pi-accent text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Renaming…' : 'Rename'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

/**
 * DeleteSessionDialog — inline Radix Dialog with irreversible-warning copy
 * for confirming session deletion.
 */

interface DeleteSessionDialogProps {
  /** The session to delete, or null to close */
  session: SessionInfo | null
  /** Called after successful deletion (or dialog dismissed) */
  onClose: () => void
}

export function DeleteSessionDialog({
  session,
  onClose,
}: DeleteSessionDialogProps): React.ReactElement {
  const { deleteSession } = useSessions()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleDelete = useCallback(async () => {
    if (!session) return

    setIsSubmitting(true)
    setError(null)

    try {
      await deleteSession(session.path)
      onClose()
    } catch {
      setError('Failed to delete session. Please try again.')
      setIsSubmitting(false)
    }
  }, [session, deleteSession, onClose])

  const open = session !== null

  return (
    <Dialog.Root open={open} onOpenChange={(open) => { if (!open) onClose() }}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />

        <Dialog.Content className="fixed z-50 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[90vw] max-w-[400px] rounded-xl border border-pi-border bg-pi-surface shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-bottom-2/50">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-pi-border">
            <Dialog.Title className="text-base font-semibold text-pi-text">
              Delete Session
            </Dialog.Title>
            <Dialog.Close className="p-1 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors" aria-label="Cancel deletion">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </Dialog.Close>
          </div>

          {/* Body */}
          <div className="px-5 py-4 space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-pi-error-bg/10 border border-pi-error/20">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-pi-error">
                <path d="M12 9v4M12 17h.01" />
                <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-pi-error">
                  Irreversible Action
                </p>
                <p className="text-xs text-pi-text-muted mt-0.5">
                  This will permanently delete <strong>{session?.name}</strong> and all its messages. This action cannot be undone.
                </p>
              </div>
            </div>

            {error && (
              <p className="text-xs text-pi-error" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 px-5 py-3 border-t border-pi-border bg-pi-surface-alt">
            <Dialog.Close className="px-4 py-1.5 text-sm rounded-lg border border-pi-border text-pi-text hover:bg-pi-surface transition-colors">
              Cancel
            </Dialog.Close>
            <button
              onClick={handleDelete}
              disabled={isSubmitting}
              className="px-4 py-1.5 text-sm rounded-lg bg-pi-error text-white hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
