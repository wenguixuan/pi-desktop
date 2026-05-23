import { useEffect, useCallback, useRef } from 'react'
import { useErrorStore, type ErrorSeverity, type ErrorSource } from '../stores/error-store'
import { useToastStore, type ToastSeverity, TOAST_DURATION } from '../stores/toast-store'
import { useAgentStore } from '../stores/agent-store'

/**
 * useErrorReporter — bridge between error sources and the centralized
 * error store + toast notification store.
 *
 * Architecture: Facade + Observer pattern. Provides a clean API for
 * any component or hook to report errors. Also bridges the agent-store's
 * error state to the error store automatically.
 *
 * Usage:
 * ```ts
 * const { reportError } = useErrorReporter()
 *
 * try {
 *   await someRiskyOperation()
 * } catch (err) {
 *   reportError(err, { source: 'ipc', showToast: true })
 * }
 * ```
 *
 * The hook also automatically subscribes to agent-store error events
 * and forwards them to the error store + toast on mount.
 */

// ── Severity mapping ──

const SEVERITY_TOAST_MAP: Record<ErrorSeverity, ToastSeverity> = {
  error: 'error',
  warning: 'warning',
  info: 'info',
}

// ── Hook ──

export interface ReportErrorOptions {
  /** Error source domain (default: 'unknown') */
  source?: ErrorSource
  /** Severity level (default: 'error') */
  severity?: ErrorSeverity
  /** Whether to also show a toast notification (default: true for error/warning) */
  showToast?: boolean
  /** Override toast duration (default: based on severity) */
  toastDuration?: number
  /** Optional error code for programmatic handling */
  code?: string
  /** Optional detail / stack trace */
  detail?: string
  /** Optional toast title (overrides default derived from source) */
  toastTitle?: string
}

export interface ErrorReporter {
  /** Report an error from any source */
  reportError: (error: unknown, options?: ReportErrorOptions) => string
  /** Dismiss a specific error */
  dismissError: (id: string) => void
  /** Mark an error as resolved */
  markResolved: (id: string) => void
  /** Get all unresolved errors */
  getUnresolvedErrors: () => ReturnType<typeof useErrorStore.getState>['errors']
}

// ── Source display names for toast titles ──

const SOURCE_TITLES: Record<ErrorSource, string> = {
  agent: 'Agent Error',
  ipc: 'Communication Error',
  network: 'Network Error',
  settings: 'Settings Error',
  system: 'System Error',
  unknown: 'Error',
}

export function useErrorReporter(): ErrorReporter {
  const addError = useErrorStore((s) => s.addError)
  const dismissError = useErrorStore((s) => s.dismissError)
  const markResolved = useErrorStore((s) => s.markResolved)
  const getUnresolvedErrors = useErrorStore((s) => s.getUnresolvedErrors)
  const addToast = useToastStore((s) => s.addToast)

  // Ref to prevent stale closure issues in the agent-store subscription
  const addErrorRef = useRef(addError)
  const addToastRef = useRef(addToast)
  addErrorRef.current = addError
  addToastRef.current = addToast

  /**
   * Bridge: agent-store error → error store + toast
   *
   * Subscribes to agent-store error changes. When the agent encounters
   * an error (LLM failure, tool failure, etc.), it gets forwarded to
   * the centralized error store and shown as a toast.
   */
  useEffect(() => {
    const unsub = useAgentStore.subscribe((state, prevState) => {
      // Only react when error transitions from null/string to a new string
      if (state.error && state.error !== prevState.error) {
        addErrorRef.current({
          message: state.error,
          severity: 'error',
          source: 'agent',
          detail: 'Error during agent processing',
        })

        addToastRef.current({
          message: state.error,
          severity: 'error',
          title: SOURCE_TITLES.agent,
          duration: TOAST_DURATION.error,
        })
      }
    })

    return () => {
      unsub()
    }
  }, [])

  const reportError = useCallback(
    (error: unknown, options?: ReportErrorOptions): string => {
      const {
        source = 'unknown',
        severity = 'error',
        showToast = severity === 'error' || severity === 'warning',
        toastDuration,
        code,
        detail,
        toastTitle,
      } = options ?? {}

      // Normalize error to string
      const message = normalizeErrorMessage(error)

      // Add to error store
      const appError = addError({
        message,
        severity,
        source,
        code,
        detail: detail ?? (error instanceof Error ? error.stack : undefined),
      })

      // Optionally show toast
      if (showToast) {
        addToast({
          message,
          severity: SEVERITY_TOAST_MAP[severity],
          title: toastTitle ?? SOURCE_TITLES[source],
          duration: toastDuration ?? TOAST_DURATION[SEVERITY_TOAST_MAP[severity]],
        })
      }

      return appError.id
    },
    [addError, addToast],
  )

  return {
    reportError,
    dismissError,
    markResolved,
    getUnresolvedErrors,
  }
}

// ── Helpers ──

function normalizeErrorMessage(error: unknown): string {
  if (typeof error === 'string') return error
  if (error instanceof Error) return error.message
  if (error && typeof error === 'object') {
    // Handle IpcResultErr shape
    const obj = error as Record<string, unknown>
    if (typeof obj.error === 'string') return obj.error
    if (typeof obj.message === 'string') return obj.message
  }
  try {
    return JSON.stringify(error)
  } catch {
    return String(error)
  }
}
