import * as Tooltip from '@radix-ui/react-tooltip'
import type { ButtonHTMLAttributes } from 'react'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  /**
   * Side of the tooltip relative to the trigger.
   * @default "bottom"
   */
  tooltipSide?: 'top' | 'right' | 'bottom' | 'left'
}

/**
 * IconButton — a round icon button with a Radix Tooltip.
 *
 * Uses the global Tooltip.Provider (wrapped in App.tsx) and wraps the button
 * in a Tooltip.Root so every icon-only action has an accessible description
 * visible on hover/focus. Falls back to aria-label for screen readers.
 */
export function IconButton({
  label,
  children,
  className = '',
  tooltipSide = 'bottom',
  ...props
}: IconButtonProps): React.ReactElement {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <button
          aria-label={label}
          className={`p-1.5 rounded-md hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors ${className}`}
          {...props}
        >
          {children}
        </button>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          side={tooltipSide}
          sideOffset={4}
          className="z-50 rounded-sm bg-pi-text px-2 py-1 text-xs text-pi-text-inverse shadow-md animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {label}
          <Tooltip.Arrow className="fill-pi-text" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
