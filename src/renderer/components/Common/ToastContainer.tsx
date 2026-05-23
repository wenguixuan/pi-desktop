import { useToastStore, type ToastSeverity } from '../../stores/toast-store'

/**
 * ToastContainer — renders a non-blocking toast notification stack.
 *
 * Architecture: Rendering-only component. Reads from the toast store
 * and renders toasts as a fixed-position stack at the top-right of
 * the viewport. Each toast animates in (slide from right) and out
 * (fade + slide right) using CSS transitions driven by the `exiting`
 * flag on the toast state.
 *
 * Accessibility:
 * - Container has role="region" and aria-label="Notifications"
 * - Each toast has role="alert" with appropriate aria-live
 *   (assertive for errors, polite for others)
 * - Interactive elements (close button, action button) are focusable
 *
 * Design decisions:
 * - Toasts stack bottom-to-top so the newest is most visible.
 * - Icons use simple SVG paths (no icon library dependency).
 * - Close button is always visible for keyboard/screen-reader users.
 * - Action button triggers the callback and then dismisses the toast.
 */

// ── Icon components (inline SVG, no external dependency) ──

function ErrorIcon(): React.ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="15" y1="9" x2="9" y2="15" />
      <line x1="9" y1="9" x2="15" y2="15" />
    </svg>
  )
}

function WarningIcon(): React.ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
}

function SuccessIcon(): React.ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
      <polyline points="22 4 12 14.01 9 11.01" />
    </svg>
  )
}

function InfoIcon(): React.ReactElement {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  )
}

function CloseIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  )
}

// ── Severity config ──

interface SeverityConfig {
  bgClass: string
  borderClass: string
  textClass: string
  icon: React.ReactElement
  ariaLive: 'assertive' | 'polite'
}

const severityConfig: Record<ToastSeverity, SeverityConfig> = {
  error: {
    bgClass: 'bg-pi-error-bg',
    borderClass: 'border-pi-error',
    textClass: 'text-pi-error',
    icon: <ErrorIcon />,
    ariaLive: 'assertive',
  },
  warning: {
    bgClass: 'bg-pi-warning-bg',
    borderClass: 'border-pi-warning',
    textClass: 'text-pi-warning',
    icon: <WarningIcon />,
    ariaLive: 'polite',
  },
  success: {
    bgClass: 'bg-pi-success-bg',
    borderClass: 'border-pi-success',
    textClass: 'text-pi-success',
    icon: <SuccessIcon />,
    ariaLive: 'polite',
  },
  info: {
    bgClass: 'bg-pi-info-bg',
    borderClass: 'border-pi-info',
    textClass: 'text-pi-info',
    icon: <InfoIcon />,
    ariaLive: 'polite',
  },
}

// ── Single Toast Item ──

function ToastItem({ toast }: { toast: ReturnType<typeof useToastStore.getState>['toasts'][number] }): React.ReactElement {
  const removeToast = useToastStore((s) => s.removeToast)
  const config = severityConfig[toast.severity]

  const handleDismiss = () => {
    removeToast(toast.id)
  }

  const handleAction = () => {
    toast.action?.onClick()
    removeToast(toast.id)
  }

  return (
    <div
      role="alert"
      aria-live={config.ariaLive}
      className={`
        flex items-start gap-3 w-full max-w-sm rounded-pi-lg border-l-4
        ${config.bgClass} ${config.borderClass}
        shadow-pi-lg px-4 py-3
        transition-all duration-pi-normal ease-pi-default
        ${toast.exiting ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}
      `}
    >
      {/* Severity icon */}
      <span className={`flex-shrink-0 mt-0.5 ${config.textClass}`} aria-hidden="true">
        {config.icon}
      </span>

      {/* Content */}
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-pi-sm font-medium text-pi-text truncate">
            {toast.title}
          </p>
        )}
        <p className="text-pi-xs text-pi-text-secondary">
          {toast.message}
        </p>
      </div>

      {/* Action button */}
      {toast.action && (
        <button
          onClick={handleAction}
          className="flex-shrink-0 text-pi-xs font-medium text-pi-accent hover:text-pi-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-border-focus rounded-pi-sm px-1"
          type="button"
        >
          {toast.action.label}
        </button>
      )}

      {/* Close button */}
      <button
        onClick={handleDismiss}
        className="flex-shrink-0 text-pi-text-muted hover:text-pi-text transition-colors duration-pi-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pi-border-focus rounded-pi-sm"
        aria-label="Dismiss notification"
        type="button"
      >
        <CloseIcon />
      </button>
    </div>
  )
}

// ── Container ──

export function ToastContainer(): React.ReactElement | null {
  const toasts = useToastStore((s) => s.toasts)

  if (toasts.length === 0) return null

  return (
    <div
      role="region"
      aria-label="Notifications"
      className="fixed top-4 right-4 z-pi-toast flex flex-col-reverse items-end gap-2 pointer-events-none"
    >
      {toasts.map((toast) => (
        <div key={toast.id} className="pointer-events-auto">
          <ToastItem toast={toast} />
        </div>
      ))}
    </div>
  )
}
