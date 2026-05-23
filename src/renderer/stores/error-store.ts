import { create } from 'zustand'

/**
 * Centralized Error Store
 *
 * Architecture: Observer pattern. The error store acts as a single
 * observable collector for all errors across the application (agent,
 * IPC, settings, system). Other stores and UI components observe it
 * to react to errors (e.g., show toasts, update status indicators).
 *
 * Design decisions:
 * - Errors are immutable once added; state transitions (dismiss, resolve)
 *   are tracked via boolean flags to preserve audit trail.
 * - The store caps the error log at 500 entries to prevent memory leaks.
 * - Severity and source dimensions allow granular filtering by consumers.
 */

// ── Types ──

export type ErrorSeverity = 'error' | 'warning' | 'info'

export type ErrorSource =
  | 'agent'       // pi SDK agent errors (LLM failures, tool errors)
  | 'ipc'         // IPC communication failures
  | 'network'     // Network/API connectivity issues
  | 'settings'    // Settings persistence failures
  | 'system'      // App-level system errors (init, file system)
  | 'unknown'     // Uncategorised errors

export interface AppError {
  /** Unique identifier */
  id: string
  /** Severity level */
  severity: ErrorSeverity
  /** Source domain */
  source: ErrorSource
  /** Human-readable error message */
  message: string
  /** Optional detail / stack trace */
  detail?: string
  /** ISO-8601 timestamp */
  timestamp: string
  /** Whether the user has dismissed this error */
  dismissed: boolean
  /** Whether the underlying issue has been resolved */
  resolved: boolean
  /** Optional error code for programmatic handling */
  code?: string
}

export interface ErrorState {
  /** Ordered list of errors (newest first) */
  errors: AppError[]
  /** Total error count (not truncated) for stats display */
  totalCount: number
}

export interface ErrorActions {
  /** Add a new error to the store */
  addError: (error: Omit<AppError, 'id' | 'timestamp' | 'dismissed' | 'resolved'>) => AppError
  /** Mark a specific error as dismissed (by id) */
  dismissError: (id: string) => void
  /** Mark a specific error as resolved */
  markResolved: (id: string) => void
  /** Remove all dismissed errors from the log */
  clearDismissed: () => void
  /** Clear all errors */
  clearAll: () => void
  /** Get errors filtered by source */
  getErrorsBySource: (source: ErrorSource) => AppError[]
  /** Get errors filtered by severity */
  getErrorsBySeverity: (severity: ErrorSeverity) => AppError[]
  /** Get unresolved errors only */
  getUnresolvedErrors: () => AppError[]
}

// ── Constants ──

const MAX_ERROR_LOG = 500

let errorCounter = 0

function generateErrorId(): string {
  errorCounter += 1
  return `error-${Date.now()}-${errorCounter}`
}

// ── Store ──

const initialState: ErrorState = {
  errors: [],
  totalCount: 0,
}

export const useErrorStore = create<ErrorState & ErrorActions>((set, get) => ({
  ...initialState,

  addError: (partial) => {
    const error: AppError = {
      ...partial,
      id: generateErrorId(),
      timestamp: new Date().toISOString(),
      dismissed: false,
      resolved: false,
    }

    set((state) => {
      const errors = [error, ...state.errors].slice(0, MAX_ERROR_LOG)
      return { errors, totalCount: state.totalCount + 1 }
    })

    return error
  },

  dismissError: (id) =>
    set((state) => ({
      errors: state.errors.map((e) =>
        e.id === id ? { ...e, dismissed: true } : e,
      ),
    })),

  markResolved: (id) =>
    set((state) => ({
      errors: state.errors.map((e) =>
        e.id === id ? { ...e, resolved: true } : e,
      ),
    })),

  clearDismissed: () =>
    set((state) => ({
      errors: state.errors.filter((e) => !e.dismissed),
    })),

  clearAll: () => set({ errors: [], totalCount: 0 }),

  getErrorsBySource: (source) =>
    get().errors.filter((e) => e.source === source),

  getErrorsBySeverity: (severity) =>
    get().errors.filter((e) => e.severity === severity),

  getUnresolvedErrors: () =>
    get().errors.filter((e) => !e.resolved && !e.dismissed),
}))
