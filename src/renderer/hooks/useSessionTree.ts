import { useCallback, useEffect } from 'react'
import { useSessionStore } from '../stores/session-store'
import type { SerializedTreeNode } from '../types/ipc'

/**
 * Hook for fetching and managing the session tree data.
 *
 * Automatically fetches the tree when activeSessionId changes.
 */
export function useSessionTree() {
  const {
    activeSessionId,
    sessionTree,
    isTreeLoading,
    treeError,
    setSessionTree,
    setIsTreeLoading,
    setTreeError,
    expandedNodeIds,
    toggleNodeExpanded,
    expandAll,
    collapseAll,
  } = useSessionStore()

  const fetchTree = useCallback(async () => {
    if (!activeSessionId) {
      setSessionTree(null)
      return
    }

    setIsTreeLoading(true)
    setTreeError(null)

    try {
      const result = await window.electronAPI.session.getSessionTree(activeSessionId)
      if (result.ok && result.tree) {
        setSessionTree(result.tree as SerializedTreeNode[])
      } else {
        setSessionTree(null)
        if (result.error) {
          setTreeError(result.error)
        }
      }
    } catch (err) {
      setSessionTree(null)
      setTreeError(String(err))
    } finally {
      setIsTreeLoading(false)
    }
  }, [activeSessionId, setSessionTree, setIsTreeLoading, setTreeError])

  useEffect(() => {
    fetchTree()
  }, [fetchTree])

  return {
    activeSessionId,
    sessionTree,
    isTreeLoading,
    treeError,
    expandedNodeIds,
    toggleNodeExpanded,
    expandAll,
    collapseAll,
    fetchTree,
  }
}
