import type { ButtonHTMLAttributes } from 'react'

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

/**
 * IconButton — a round icon button with tooltip-like aria label.
 */
export function IconButton({ label, children, className = '', ...props }: IconButtonProps): React.ReactElement {
  return (
    <button
      aria-label={label}
      title={label}
      className={`p-1.5 rounded-md hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors ${className}`}
      {...props}
    >
      {children}
    </button>
  )
}
