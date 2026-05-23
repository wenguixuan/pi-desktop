/**
 * Unit tests for toast-store (useToastStore).
 *
 * Tests cover:
 * - Initial state
 * - addToast — basic add and id generation
 * - addToast — deduplication within window
 * - addToast — max visible toasts (5)
 * - removeToast — marks exiting and removes after animation
 * - clearToasts
 * - TOAST_DURATION constants
 */
import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest'
import { useToastStore, TOAST_DURATION } from '../toast-store'

function getStore() {
  return useToastStore.getState()
}

function resetStore() {
  useToastStore.setState({ toasts: [] })
}

describe('useToastStore', () => {
  beforeEach(() => {
    resetStore()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('initial state', () => {
    it('has empty toasts array', () => {
      expect(getStore().toasts).toEqual([])
    })
  })

  describe('addToast', () => {
    it('adds a toast with generated id, timestamp, and defaults', () => {
      const id = getStore().addToast({
        message: 'Hello toast',
        severity: 'info',
        duration: 5000,
      })

      expect(id).toMatch(/^toast-\d+-\d+$/)

      const toast = getStore().toasts.find((t) => t.id === id)
      expect(toast).toBeDefined()
      expect(toast?.message).toBe('Hello toast')
      expect(toast?.severity).toBe('info')
      expect(toast?.duration).toBe(5000)
      expect(toast?.exiting).toBe(false)
      expect(toast?.createdAt).toBeTruthy()
      expect(new Date(toast!.createdAt).getTime()).not.toBeNaN()
    })

    it('accepts optional title and action', () => {
      const action = { label: 'Retry', onClick: () => {} }
      const id = getStore().addToast({
        message: 'With extras',
        severity: 'error',
        title: 'Oh no!',
        action,
        duration: 8000,
      })

      const toast = getStore().toasts.find((t) => t.id === id)
      expect(toast?.title).toBe('Oh no!')
      expect(toast?.action).toEqual(action)
    })

    it('appends toasts in order', () => {
      const id1 = getStore().addToast({ message: 'First', severity: 'info', duration: 5000 })
      const id2 = getStore().addToast({ message: 'Second', severity: 'info', duration: 5000 })
      const id3 = getStore().addToast({ message: 'Third', severity: 'info', duration: 5000 })

      const toasts = getStore().toasts
      expect(toasts[0]?.id).toBe(id1)
      expect(toasts[1]?.id).toBe(id2)
      expect(toasts[2]?.id).toBe(id3)
    })

    it('auto-dismisses after duration', () => {
      vi.spyOn(global, 'setTimeout')

      getStore().addToast({
        message: 'Auto dismiss',
        severity: 'info',
        duration: 3000,
      })

      expect(setTimeout).toHaveBeenCalledWith(expect.any(Function), 3000)
    })

    it('does NOT auto-dismiss when duration is 0 (persistent)', () => {
      vi.spyOn(global, 'setTimeout')

      getStore().addToast({
        message: 'Persistent',
        severity: 'info',
        duration: 0,
      })

      expect(setTimeout).not.toHaveBeenCalled()
    })
  })

  describe('deduplication', () => {
    it('extends duration of existing toast when same message within window', () => {
      const id1 = getStore().addToast({
        message: 'Duplicate test',
        severity: 'info',
        duration: 3000,
      })

      const id2 = getStore().addToast({
        message: 'Duplicate test',
        severity: 'info',
        duration: 5000,
      })

      // Should return the same id (dedup)
      expect(id2).toBe(id1)

      const toast = getStore().toasts.find((t) => t.id === id1)
      // Duration should be the max (5000)
      expect(toast?.duration).toBe(5000)
      // Only one toast in the list
      expect(getStore().toasts.length).toBe(1)
    })

    it('does NOT deduplicate if severity differs', () => {
      const id1 = getStore().addToast({
        message: 'Same message',
        severity: 'info',
        duration: 5000,
      })

      const id2 = getStore().addToast({
        message: 'Same message',
        severity: 'error',
        duration: 8000,
      })

      expect(id2).not.toBe(id1)
      expect(getStore().toasts.length).toBe(2)
    })

    it('does NOT deduplicate after window expires', () => {
      const id1 = getStore().addToast({
        message: 'Late duplicate',
        severity: 'info',
        duration: 5000,
      })

      // Advance past the 2s dedup window
      vi.advanceTimersByTime(2500)

      const id2 = getStore().addToast({
        message: 'Late duplicate',
        severity: 'info',
        duration: 5000,
      })

      expect(id2).not.toBe(id1)
      expect(getStore().toasts.length).toBe(2)
    })
  })

  describe('max visible toasts', () => {
    it('dismisses oldest toast when exceeding 5 visible toasts', () => {
      // Add 5 toasts
      const ids: string[] = []
      for (let i = 0; i < 5; i++) {
        const id = getStore().addToast({
          message: `Toast ${i}`,
          severity: 'info',
          duration: 10000,
        })
        ids.push(id)
      }

      // All 5 should be visible
      expect(getStore().toasts.length).toBe(5)
      expect(getStore().toasts.every((t) => !t.exiting)).toBe(true)

      // Add 6th toast — oldest should be set to exiting
      const sixthId = getStore().addToast({
        message: 'Toast 6',
        severity: 'info',
        duration: 10000,
      })

      expect(getStore().toasts.length).toBe(6)
      // The first toast should be exiting
      const oldest = getStore().toasts.find((t) => t.id === ids[0])
      expect(oldest?.exiting).toBe(true)
      // The new toast should not be exiting
      const newest = getStore().toasts.find((t) => t.id === sixthId)
      expect(newest?.exiting).toBe(false)
    })
  })

  describe('removeToast', () => {
    it('sets exiting flag immediately', () => {
      const id = getStore().addToast({
        message: 'Remove me',
        severity: 'info',
        duration: 5000,
      })

      getStore().removeToast(id)

      const toast = getStore().toasts.find((t) => t.id === id)
      expect(toast?.exiting).toBe(true)
    })

    it('removes from store after animation timeout', () => {
      const id = getStore().addToast({
        message: 'Animate out',
        severity: 'info',
        duration: 5000,
      })

      getStore().removeToast(id)

      // Before animation completes, toast is still in store (exiting)
      expect(getStore().toasts.find((t) => t.id === id)).toBeDefined()

      // Advance past animation duration (200ms)
      vi.advanceTimersByTime(250)

      expect(getStore().toasts.find((t) => t.id === id)).toBeUndefined()
    })
  })

  describe('clearToasts', () => {
    it('removes all toasts immediately', () => {
      getStore().addToast({ message: 'A', severity: 'info', duration: 5000 })
      getStore().addToast({ message: 'B', severity: 'info', duration: 5000 })

      getStore().clearToasts()

      expect(getStore().toasts).toEqual([])
    })
  })

  describe('TOAST_DURATION constants', () => {
    it('has correct default durations', () => {
      expect(TOAST_DURATION.error).toBe(8000)
      expect(TOAST_DURATION.warning).toBe(6000)
      expect(TOAST_DURATION.success).toBe(4000)
      expect(TOAST_DURATION.info).toBe(5000)
    })
  })
})
