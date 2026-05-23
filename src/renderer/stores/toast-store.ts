import { create } from 'zustand'

/**
 * Toast Notification Store
 *
 * Architecture: Observer pattern. The toast store manages transient
 * notification overlays. It observes the error store (via the bridge
 * in useErrorReporter) and also accepts direct pushes from components.
 *
 * Design decisions:
 * - Toasts are auto-dismissed after a configurable duration per type.
 * - Maximum visible toasts (5) to avoid visual clutter; excess queued.
 * - Deduplication: if the same message appears within 2 seconds, the
 *   existing toast's duration is extended instead of showing a duplicate.
 * - Toasts use `requestAnimationFrame` for smooth React state removal
 *   after the CSS exit animation completes.
 * - Accessibility: toasts are rendered with role="alert" and appropriate
 *   aria-live regions (assertive for errors, polite for others).
 */

// ── Types ──

export type ToastSeverity = 'error' | 'warning' | 'success' | 'info'

export interface ToastAction {
  label: string
  onClick: () => void
}

export interface Toast {
  /** Unique identifier */
  id: string
  /** Severity / visual variant */
  severity: ToastSeverity
  /** Optional bold title */
  title?: string
  /** Body message */
  message: string
  /** Auto-dismiss duration in ms (0 = persistent) */
  duration: number
  /** Optional action button */
  action?: ToastAction
  /** ISO-8601 creation timestamp */
  createdAt: string
  /** Whether the exit animation is playing */
  exiting: boolean
}

export interface ToastState {
  /** Currently visible toast queue */
  toasts: Toast[]
}

export interface ToastActions {
  /** Show a toast notification. Returns the toast id. */
  addToast: (toast: Omit<Toast, 'id' | 'createdAt' | 'exiting'>) => string
  /** Remove a toast by id (triggers exit animation). Returns the id. */
  removeToast: (id: string) => void
  /** Immediately clear all toasts */
  clearToasts: () => void
}

// ── Constants ──

const MAX_VISIBLE_TOASTS = 5
const DEDUP_WINDOW_MS = 2000
const EXIT_ANIMATION_DURATION_MS = 200

/** Default duration per severity (ms) */
export const TOAST_DURATION: Record<ToastSeverity, number> = {
  error: 8000,
  warning: 6000,
  success: 4000,
  info: 5000,
}

let toastCounter = 0

function generateToastId(): string {
  toastCounter += 1
  return `toast-${Date.now()}-${toastCounter}`
}

// ── Store ──

const initialState: ToastState = {
  toasts: [],
}

export const useToastStore = create<ToastState & ToastActions>((set, get) => ({
  ...initialState,

  addToast: (partial) => {
    const state = get()

    // Deduplication: if the same message exists within the dedup window,
    // extend the existing toast's duration instead of creating a new one.
    const now = Date.now()
    const duplicate = state.toasts.find(
      (t) =>
        !t.exiting &&
        t.message === partial.message &&
        t.severity === partial.severity &&
        now - new Date(t.createdAt).getTime() < DEDUP_WINDOW_MS,
    )

    if (duplicate) {
      // Extend the existing toast's duration by the new duration
      set({
        toasts: state.toasts.map((t) =>
          t.id === duplicate.id
            ? { ...t, duration: Math.max(t.duration, partial.duration) }
            : t,
        ),
      })
      return duplicate.id
    }

    const toast: Toast = {
      ...partial,
      id: generateToastId(),
      createdAt: new Date().toISOString(),
      exiting: false,
    }

    set((state) => {
      const toasts = [...state.toasts, toast]

      // If we exceed max visible, dismiss the oldest non-exiting toast
      const visibleToasts = toasts.filter((t) => !t.exiting)
      if (visibleToasts.length > MAX_VISIBLE_TOASTS) {
        const oldest = visibleToasts[0]
        if (oldest) {
          return {
            toasts: toasts.map((t) =>
              t.id === oldest.id ? { ...t, exiting: true } : t,
            ),
          }
        }
      }

      return { toasts }
    })

    // Auto-dismiss after duration (unless duration is 0 = persistent)
    if (partial.duration > 0) {
      setTimeout(() => {
        get().removeToast(toast.id)
      }, partial.duration)
    }

    return toast.id
  },

  removeToast: (id) => {
    // Start exit animation
    set((state) => ({
      toasts: state.toasts.map((t) =>
        t.id === id ? { ...t, exiting: true } : t,
      ),
    }))

    // Remove from DOM after animation completes
    setTimeout(() => {
      set((state) => ({
        toasts: state.toasts.filter((t) => t.id !== id),
      }))
    }, EXIT_ANIMATION_DURATION_MS)
  },

  clearToasts: () => set({ toasts: [] }),
}))
