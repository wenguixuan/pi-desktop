import { create } from 'zustand'
import type { SerializedTreeNode } from '../types/ipc'

/**
 * Session state store — manages the session tree and session list.
 */

export interface SessionInfo {
  id: string
  name: string
  path: string
  lastModified: number
  messageCount: number
}

export interface SessionState {
  sessions: SessionInfo[]
  activeSessionId: string | null
  isLoading: boolean
  /** Tree data for the active session (null while loading, undefined if not loaded) */
  sessionTree: SerializedTreeNode[] | null | undefined
  /** Set of expanded node IDs in the tree */
  expandedNodeIds: Set<string>
  /** Whether the tree is currently being fetched */
  isTreeLoading: boolean
  /** Error message from tree fetch, if any */
  treeError: string | null
}

export interface SessionActions {
  setSessions: (sessions: SessionInfo[]) => void
  setActiveSessionId: (id: string | null) => void
  setIsLoading: (isLoading: boolean) => void
  setSessionTree: (tree: SerializedTreeNode[] | null | undefined) => void
  setExpandedNodeIds: (ids: Set<string>) => void
  toggleNodeExpanded: (nodeId: string) => void
  expandAll: () => void
  collapseAll: () => void
  setIsTreeLoading: (loading: boolean) => void
  setTreeError: (error: string | null) => void
}

export const useSessionStore = create<SessionState & SessionActions>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  isLoading: false,
  sessionTree: undefined,
  expandedNodeIds: new Set<string>(),
  isTreeLoading: false,
  treeError: null,

  setSessions: (sessions) => set({ sessions }),
  setActiveSessionId: (activeSessionId) => {
    const prev = get().activeSessionId
    set({ activeSessionId })
    // Clear tree when switching sessions
    if (activeSessionId !== prev) {
      set({ sessionTree: undefined, treeError: null })
    }
  },
  setIsLoading: (isLoading) => set({ isLoading }),
  setSessionTree: (sessionTree) => set({ sessionTree, treeError: null }),
  setExpandedNodeIds: (expandedNodeIds) => set({ expandedNodeIds }),
  toggleNodeExpanded: (nodeId) => {
    const current = get().expandedNodeIds
    const next = new Set(current)
    if (next.has(nodeId)) {
      next.delete(nodeId)
    } else {
      next.add(nodeId)
    }
    set({ expandedNodeIds: next })
  },
  expandAll: () => {
    // Collect all node IDs that have children
    const collectIds = (nodes: SerializedTreeNode[]): string[] => {
      const ids: string[] = []
      for (const node of nodes) {
        if (node.children.length > 0) {
          ids.push(node.id)
          ids.push(...collectIds(node.children))
        }
      }
      return ids
    }
    const tree = get().sessionTree
    if (tree) {
      set({ expandedNodeIds: new Set(collectIds(tree)) })
    }
  },
  collapseAll: () => set({ expandedNodeIds: new Set<string>() }),
  setIsTreeLoading: (isTreeLoading) => set({ isTreeLoading }),
  setTreeError: (treeError) => set({ treeError }),
}))
