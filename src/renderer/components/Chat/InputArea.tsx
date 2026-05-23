import { useCallback, useEffect, useRef, useState } from 'react'
import { useUiStore } from '../../stores/ui-store'

interface InputAreaProps {
  onSend: (text: string) => void
  onAbort: () => void
  isProcessing: boolean
}

/**
 * InputArea — text input with send/abort controls.
 *
 * Supports Enter or Cmd/Ctrl+Enter to send (Shift+Enter for newline)
 * and visual feedback while the agent is processing.
 * Responds to global focus requests from the keyboard shortcut system.
 */
export function InputArea({ onSend, onAbort, isProcessing }: InputAreaProps): React.ReactElement {
  const [text, setText] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const inputFocusRequest = useUiStore((s) => s.inputFocusRequest)

  /** Respond to global focus requests (e.g., Cmd/Ctrl+K) */
  useEffect(() => {
    if (inputFocusRequest > 0 && textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [inputFocusRequest])

  const handleSend = useCallback(() => {
    if (!text.trim() || isProcessing) return
    onSend(text)
    setText('')
    // Reset textarea height after clearing content
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }, [text, isProcessing, onSend])

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      // Enter (without Shift) to send
      if (e.key === 'Enter' && !e.shiftKey && !(e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        handleSend()
      }
      // Cmd/Ctrl + Enter as alternative send
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        handleSend()
      }
    },
    [handleSend],
  )

  const handleInput = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setText(e.target.value)
    // Auto-resize
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`
    }
  }, [])

  return (
    <div className="border-t border-pi-border bg-pi-surface px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          placeholder="Type a message... (Enter to send, Shift+Enter for newline)"
          rows={1}
          className="flex-1 resize-none rounded-lg border border-pi-border bg-pi-surface-alt px-3 py-2 text-sm text-pi-text placeholder-pi-text-muted outline-none focus:border-pi-accent"
          disabled={isProcessing}
        />
        {isProcessing ? (
          <button
            onClick={onAbort}
            className="flex items-center gap-1.5 rounded-lg bg-red-500 px-3 py-2 text-sm text-white hover:bg-red-600 transition-colors"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="6" width="12" height="12" rx="2" />
            </svg>
            Stop
          </button>
        ) : (
          <button
            onClick={handleSend}
            disabled={!text.trim()}
            className="flex items-center gap-1.5 rounded-lg bg-pi-accent px-3 py-2 text-sm text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 2L11 13" />
              <path d="M22 2L15 22L11 13L2 9L22 2Z" />
            </svg>
            Send
          </button>
        )}
      </div>
    </div>
  )
}
