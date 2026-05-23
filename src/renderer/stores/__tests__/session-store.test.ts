/**
 * Unit tests for session-store tree state management.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { useSessionStore } from '../session-store'
import type { SerializedTreeNode } from '../../types/ipc'

describe('session-store tree actions', () => {
  beforeEach(() => {
    useSessionStore.setState({
      sessions: [],
      activeSessionId: null,
      isLoading: false,
      sessionTree: undefined,
      expandedNodeIds: new Set<string>(),
      isTreeLoading: false,
      treeError: null,
    })
  })

  describe('setSessionTree', () => {
    it('stores tree data and clears any previous error', () => {
      const tree: SerializedTreeNode[] = [
        {
          id: 'root',
          parentId: null,
          type: 'message',
          timestamp: '2025-01-01T00:00:00Z',
          summary: 'test',
          label: undefined,
          labelTimestamp: undefined,
          children: [],
        },
      ]

      // Set an error first, then tree
      useSessionStore.getState().setTreeError('Previous error')
      expect(useSessionStore.getState().treeError).toBe('Previous error')

      useSessionStore.getState().setSessionTree(tree)
      expect(useSessionStore.getState().sessionTree).toEqual(tree)
      expect(useSessionStore.getState().treeError).toBeNull()
    })

    it('accepts null for empty sessions', () => {
      useSessionStore.getState().setSessionTree(null)
      expect(useSessionStore.getState().sessionTree).toBeNull()
    })

    it('accepts undefined for initial/reset state', () => {
      useSessionStore.getState().setSessionTree(undefined)
      expect(useSessionStore.getState().sessionTree).toBeUndefined()
    })
  })

  describe('toggleNodeExpanded', () => {
    it('expands a collapsed node', () => {
      useSessionStore.getState().toggleNodeExpanded('node-1')
      expect(useSessionStore.getState().expandedNodeIds.has('node-1')).toBe(true)
    })

    it('collapses an expanded node', () => {
      useSessionStore.getState().setExpandedNodeIds(new Set(['node-1']))
      useSessionStore.getState().toggleNodeExpanded('node-1')
      expect(useSessionStore.getState().expandedNodeIds.has('node-1')).toBe(false)
    })

    it('does not affect other nodes', () => {
      useSessionStore.getState().setExpandedNodeIds(new Set(['node-a', 'node-b']))
      useSessionStore.getState().toggleNodeExpanded('node-a')
      expect(useSessionStore.getState().expandedNodeIds.has('node-b')).toBe(true)
    })
  })

  describe('expandAll / collapseAll', () => {
    it('expandAll expands all nodes with children', () => {
      const tree: SerializedTreeNode[] = [
        {
          id: 'a',
          parentId: null,
          type: 'message',
          timestamp: '',
          summary: '',
          label: undefined,
          labelTimestamp: undefined,
          children: [
            {
              id: 'b',
              parentId: 'a',
              type: 'message',
              timestamp: '',
              summary: '',
              label: undefined,
              labelTimestamp: undefined,
              children: [],
            },
            {
              id: 'c',
              parentId: 'a',
              type: 'branch_summary',
              timestamp: '',
              summary: '',
              label: undefined,
              labelTimestamp: undefined,
              children: [
                {
                  id: 'd',
                  parentId: 'c',
                  type: 'message',
                  timestamp: '',
                  summary: '',
                  label: undefined,
                  labelTimestamp: undefined,
                  children: [],
                },
              ],
            },
          ],
        },
      ]

      useSessionStore.getState().setSessionTree(tree)
      useSessionStore.getState().expandAll()

      const expanded = useSessionStore.getState().expandedNodeIds
      expect(expanded.has('a')).toBe(true) // has children
      expect(expanded.has('b')).toBe(false) // no children
      expect(expanded.has('c')).toBe(true) // has children
      expect(expanded.has('d')).toBe(false) // no children
    })

    it('collapseAll clears all expanded nodes', () => {
      useSessionStore.getState().setExpandedNodeIds(new Set(['a', 'b', 'c']))
      useSessionStore.getState().collapseAll()
      expect(useSessionStore.getState().expandedNodeIds.size).toBe(0)
    })
  })

  describe('setActiveSessionId with tree clearing', () => {
    it('clears the tree when switching sessions', () => {
      useSessionStore.getState().setSessionTree([
        {
          id: 'old',
          parentId: null,
          type: 'message',
          timestamp: '',
          summary: '',
          label: undefined,
          labelTimestamp: undefined,
          children: [],
        },
      ])
      useSessionStore.setState({ activeSessionId: 'session-1' })
      useSessionStore.getState().setActiveSessionId('session-2')

      expect(useSessionStore.getState().sessionTree).toBeUndefined()
    })
  })

  describe('tree error state', () => {
    it('setTreeError sets the error message', () => {
      useSessionStore.getState().setTreeError('Something went wrong')
      expect(useSessionStore.getState().treeError).toBe('Something went wrong')
    })

    it('setTreeError(null) clears the error', () => {
      useSessionStore.getState().setTreeError('Error')
      useSessionStore.getState().setTreeError(null)
      expect(useSessionStore.getState().treeError).toBeNull()
    })
  })

  describe('isTreeLoading', () => {
    it('setIsTreeLoading tracks loading state', () => {
      useSessionStore.getState().setIsTreeLoading(true)
      expect(useSessionStore.getState().isTreeLoading).toBe(true)

      useSessionStore.getState().setIsTreeLoading(false)
      expect(useSessionStore.getState().isTreeLoading).toBe(false)
    })
  })
})
