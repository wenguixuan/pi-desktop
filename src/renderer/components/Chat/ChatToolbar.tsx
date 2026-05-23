import { useCallback } from 'react'
import * as Tooltip from '@radix-ui/react-tooltip'

// ═══════════════════════════════════════════════════════════════════
//  Icons (co-located for self-contained rendering)
// ═══════════════════════════════════════════════════════════════════

export function PaperclipIcon(): React.ReactElement {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
    </svg>
  )
}

export function FolderIcon(): React.ReactElement {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 19a2 2 0 01-2 2H4a2 2 0 01-2-2V5a2 2 0 012-2h5l2 3h9a2 2 0 012 2z" />
    </svg>
  )
}

export function XIcon(): React.ReactElement {
  return (
    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 6L6 18" />
      <path d="M6 6l12 12" />
    </svg>
  )
}

export function FileIcon(): React.ReactElement {
  return (
    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
      <polyline points="14 2 14 8 20 8" />
    </svg>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  Types
// ═══════════════════════════════════════════════════════════════════

export interface AttachedFile {
  /** Display name shown in the pill */
  name: string
  /** Full path used for removal / upload */
  path: string
  /** Optional byte count for human-readable size hint */
  size?: number
}

// ═══════════════════════════════════════════════════════════════════
//  Compound sub-components
// ═══════════════════════════════════════════════════════════════════

// ── ToolStrip.Button ──────────────────────────────────────────────
// Uses Radix Tooltip, consistent with IconButton in the design system.

export interface ChatToolbarButtonProps {
  label: string
  onClick: () => void
  disabled?: boolean
  children: React.ReactNode
}

function ToolStripButton({ label, onClick, disabled, children }: ChatToolbarButtonProps): React.ReactElement {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          type="button"
          aria-label={label}
          disabled={disabled}
          onClick={onClick}
          className="flex items-center justify-center w-7 h-7 rounded-md
                     text-pi-text-muted hover:text-pi-text
                     hover:bg-pi-surface-hover
                     disabled:opacity-30 disabled:cursor-not-allowed disabled:hover:bg-transparent
                     transition-colors duration-pi-fast"
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={4}
          className="z-pi-tooltip rounded-sm bg-pi-text px-2 py-1 text-xs text-pi-text-inverse shadow-pi-sm
                     animate-in fade-in-0 zoom-in-95
                     data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {label}
          <Tooltip.Arrow className="fill-pi-text" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

// ── ToolStrip.Separator ───────────────────────────────────────────

function ToolStripSeparator(): React.ReactElement {
  return (
    <div className="w-px h-4 bg-pi-border shrink-0" role="separator" aria-orientation="vertical" />
  )
}

// ── ToolStrip.Spacer ──────────────────────────────────────────────
// Pushes sibling elements to the right. Useful for right-aligning
// secondary controls (e.g. overflow menu, status indicator).

function ToolStripSpacer(): React.ReactElement {
  return <div className="flex-1" />
}

// ── ToolStrip.FilePill ────────────────────────────────────────────
// Renders a single attached file as a removable pill.

export interface ChatToolbarFilePillProps {
  file: AttachedFile
  onRemove: (path: string) => void
  disabled?: boolean
}

function ToolStripFilePill({ file, onRemove, disabled }: ChatToolbarFilePillProps): React.ReactElement {
  const handleRemove = useCallback(() => {
    onRemove(file.path)
  }, [onRemove, file.path])

  const sizeLabel = file.size != null
    ? file.size > 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(file.size / 1024)} KB`
    : undefined

  return (
    <span
      className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md
                 bg-pi-accent-subtle/60 text-pi-accent text-xs
                 border border-pi-accent-soft/50
                 max-w-[160px] group"
    >
      <FileIcon />

      {/* Filename */}
      <span className="truncate" title={file.path}>
        {file.name}
      </span>

      {/* Size hint */}
      {sizeLabel && (
        <span className="text-[10px] text-pi-accent/60 hidden group-hover:inline shrink-0">
          {sizeLabel}
        </span>
      )}

      {/* Remove button */}
      <button
        type="button"
        aria-label={`Remove ${file.name}`}
        disabled={disabled}
        onClick={handleRemove}
        className="flex items-center justify-center w-3.5 h-3.5 rounded-sm
                   text-pi-accent/50 hover:text-pi-error hover:bg-pi-error-bg
                   disabled:opacity-30 disabled:cursor-not-allowed
                   transition-colors duration-pi-fast shrink-0"
      >
        <XIcon />
      </button>
    </span>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  ChatToolbar container
// ═══════════════════════════════════════════════════════════════════

export interface ChatToolbarContainerProps {
  /** Contents — compose with ChatToolbar.Button, .Separator, .FilePill, .Spacer */
  children: React.ReactNode
  /** aria-label for the toolbar (default: "Message tools") */
  ariaLabel?: string
}

/**
 * ChatToolbar — thin toolbar between the message list and the input area.
 * Provides a horizontal tool strip layout with compound sub-components.
 *
 * ### Usage
 *
 * ```tsx
 * <ChatToolbar>
 *   <ChatToolbar.Button label="Attach file" onClick={handleFile}>
 *     <PaperclipIcon />
 *   </ChatToolbar.Button>
 *   <ChatToolbar.Separator />
 *   {files.map(f => (
 *     <ChatToolbar.FilePill key={f.path} file={f} onRemove={handleRemove} />
 *   ))}
 *   <ChatToolbar.Spacer />
 * </ChatToolbar>
 * ```
 *
 * ### Design rationale
 *
 * **Recognition over Recall:**
 *   Icons + tooltips let users recognize functions without memorising
 *   keyboard shortcuts. Every button has an aria-label for screen readers.
 *
 * **Fitts's Law:**
 *   Buttons are 28×28px with generous internal padding, exceeding the
 *   WCAG 2.5.5 minimum target (24×24). The strip is narrow (40px) so
 *   the vertical travel from the input textarea to any button is minimal.
 *
 * **Gestalt — Proximity:**
 *   Placed immediately above the InputArea, separated only by a hairline
 *   border. File pills sit here, grouping attachments with the send action.
 *
 * **Progressive Disclosure:**
 *   The default state shows only the core actions (attach file, attach
 *   folder). Advanced tool configuration belongs in a future overflow
 *   dropdown, not in the main strip.
 *
 * **Serial Position (Von Restorff variant):**
 *   The leftmost (primary) action is the most common secondary action.
 *   Less common actions sit to the right.
 *
 * **Accessibility — WCAG POUR:**
 *   - Perceivable: Icons + tooltips + aria-labels cover all modalities.
 *   - Operable: All buttons are keyboard-focusable by default (<button>).
 *   - Understandable: Plain-language tooltip text.
 *   - Robust: Semantic HTML with role="separator" for dividers.
 *
 * **Visual quality:**
 *   - Height is intentional pi-space-10 (40px) — roomy but compact.
 *   - Children are centered via flex + items-center.
 *   - Hover + disabled states are explicitly styled, not left to defaults.
 *   - File pills use accent color for affordance of "these are attached."
 */
function ChatToolbarContainer({ children, ariaLabel = 'Message tools' }: ChatToolbarContainerProps): React.ReactElement {
  return (
    <div
      className="flex items-center gap-1.5 px-3 h-10
                 bg-pi-surface
                 border-t border-pi-border"
      role="toolbar"
      aria-label={ariaLabel}
    >
      {children}
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════════
//  Attach compound sub-components to the container
// ═══════════════════════════════════════════════════════════════════

export const ChatToolbar = Object.assign(ChatToolbarContainer, {
  Button: ToolStripButton,
  Separator: ToolStripSeparator,
  Spacer: ToolStripSpacer,
  FilePill: ToolStripFilePill,
})
