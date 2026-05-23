/**
 * Unit tests for error-store (useErrorStore).
 *
 * Tests cover:
 * - Initial state
 * - addError — basic add and id generation
 * - addError — severity and source tracking
 * - addError — max log cap (500)
 * - dismissError — single and multiple
 * - markResolved
 * - clearDismissed
 * - clearAll
 * - totalCount tracking
 * - getErrorsBySource
 * - getErrorsBySeverity
 * - getUnresolvedErrors
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { useErrorStore } from '../error-store'

function getStore() {
  return useErrorStore.getState()
}

function resetStore() {
  useErrorStore.setState({
    errors: [],
    totalCount: 0,
  })
}

describe('useErrorStore', () => {
  beforeEach(() => {
    resetStore()
  })

  describe('initial state', () => {
    it('has default values', () => {
      const state = getStore()
      expect(state.errors).toEqual([])
      expect(state.totalCount).toBe(0)
    })
  })

  describe('addError', () => {
    it('adds an error with generated id, timestamp, and defaults', () => {
      const error = getStore().addError({
        message: 'Something went wrong',
        severity: 'error',
        source: 'agent',
      })

      expect(error.id).toMatch(/^error-\d+-\d+$/)
      expect(error.timestamp).toBeTruthy()
      expect(new Date(error.timestamp).getTime()).not.toBeNaN()
      expect(error.dismissed).toBe(false)
      expect(error.resolved).toBe(false)
      expect(error.message).toBe('Something went wrong')
      expect(error.severity).toBe('error')
      expect(error.source).toBe('agent')
    })

    it('accepts optional fields (detail, code)', () => {
      const error = getStore().addError({
        message: 'Details test',
        severity: 'warning',
        source: 'ipc',
        detail: 'Stack trace line 1',
        code: 'IPC_TIMEOUT',
      })

      expect(error.detail).toBe('Stack trace line 1')
      expect(error.code).toBe('IPC_TIMEOUT')
    })

    it('prepends errors (newest first)', () => {
      const e1 = getStore().addError({ message: 'First', severity: 'error', source: 'agent' })
      const e2 = getStore().addError({ message: 'Second', severity: 'error', source: 'agent' })

      const errors = getStore().errors
      expect(errors[0]?.id).toBe(e2.id)
      expect(errors[1]?.id).toBe(e1.id)
    })

    it('increments totalCount with each error', () => {
      getStore().addError({ message: 'E1', severity: 'error', source: 'agent' })
      expect(getStore().totalCount).toBe(1)

      getStore().addError({ message: 'E2', severity: 'error', source: 'agent' })
      expect(getStore().totalCount).toBe(2)
    })

    it('caps the error log at 500 entries', () => {
      for (let i = 0; i < 505; i++) {
        getStore().addError({
          message: `Error ${i}`,
          severity: 'error',
          source: 'agent',
        })
      }

      expect(getStore().errors.length).toBe(500)
      expect(getStore().totalCount).toBe(505)
      // The newest errors should be kept
      expect(getStore().errors[0]?.message).toBe('Error 504')
    })
  })

  describe('dismissError', () => {
    it('marks a single error as dismissed', () => {
      const error = getStore().addError({
        message: 'Dismiss me',
        severity: 'error',
        source: 'agent',
      })

      getStore().dismissError(error.id)

      const found = getStore().errors.find((e) => e.id === error.id)
      expect(found?.dismissed).toBe(true)
    })

    it('does nothing for non-existent id', () => {
      getStore().addError({
        message: 'Keep me',
        severity: 'error',
        source: 'agent',
      })

      getStore().dismissError('non-existent')
      expect(getStore().errors[0]?.dismissed).toBe(false)
    })
  })

  describe('markResolved', () => {
    it('marks a single error as resolved', () => {
      const error = getStore().addError({
        message: 'Fix me',
        severity: 'error',
        source: 'agent',
      })

      getStore().markResolved(error.id)

      const found = getStore().errors.find((e) => e.id === error.id)
      expect(found?.resolved).toBe(true)
    })
  })

  describe('clearDismissed', () => {
    it('removes all dismissed errors', () => {
      const e1 = getStore().addError({ message: 'A', severity: 'error', source: 'agent' })
      const e2 = getStore().addError({ message: 'B', severity: 'error', source: 'agent' })
      const e3 = getStore().addError({ message: 'C', severity: 'error', source: 'agent' })

      getStore().dismissError(e1.id)
      getStore().dismissError(e3.id)
      getStore().clearDismissed()

      const ids = getStore().errors.map((e) => e.id)
      expect(ids).toContain(e2.id)
      expect(ids).not.toContain(e1.id)
      expect(ids).not.toContain(e3.id)
    })

    it('keeps all errors when none are dismissed', () => {
      getStore().addError({ message: 'A', severity: 'error', source: 'agent' })
      getStore().addError({ message: 'B', severity: 'error', source: 'agent' })

      getStore().clearDismissed()

      expect(getStore().errors.length).toBe(2)
    })
  })

  describe('clearAll', () => {
    it('removes all errors and resets count', () => {
      getStore().addError({ message: 'A', severity: 'error', source: 'agent' })
      getStore().addError({ message: 'B', severity: 'error', source: 'agent' })

      getStore().clearAll()

      expect(getStore().errors).toEqual([])
      expect(getStore().totalCount).toBe(0)
    })
  })

  describe('getErrorsBySource', () => {
    it('filters errors by source', () => {
      getStore().addError({ message: 'Agent err', severity: 'error', source: 'agent' })
      getStore().addError({ message: 'IPC err', severity: 'error', source: 'ipc' })
      getStore().addError({ message: 'Net err', severity: 'error', source: 'network' })

      const ipcErrors = getStore().getErrorsBySource('ipc')
      expect(ipcErrors.length).toBe(1)
      expect(ipcErrors[0]?.message).toBe('IPC err')
    })
  })

  describe('getErrorsBySeverity', () => {
    it('filters errors by severity', () => {
      getStore().addError({ message: 'Error', severity: 'error', source: 'agent' })
      getStore().addError({ message: 'Warn', severity: 'warning', source: 'agent' })
      getStore().addError({ message: 'Info', severity: 'info', source: 'system' })

      const warnings = getStore().getErrorsBySeverity('warning')
      expect(warnings.length).toBe(1)
      expect(warnings[0]?.message).toBe('Warn')
    })
  })

  describe('getUnresolvedErrors', () => {
    it('returns only unresolved and non-dismissed errors', () => {
      const e1 = getStore().addError({ message: 'Active', severity: 'error', source: 'agent' })
      const e2 = getStore().addError({ message: 'Dismissed', severity: 'error', source: 'agent' })
      const e3 = getStore().addError({ message: 'Resolved', severity: 'error', source: 'agent' })

      getStore().dismissError(e2.id)
      getStore().markResolved(e3.id)

      const unresolved = getStore().getUnresolvedErrors()
      expect(unresolved.length).toBe(1)
      expect(unresolved[0]?.id).toBe(e1.id)
    })
  })
})
