/**
 * Unit tests for SessionTree.
 *
 * We mock @tanstack/react-virtual's useVirtualizer to return all items
 * since jsdom cannot properly calculate layout dimensions.
 * We control the test via IPC mock resolution rather than pre-setting store state,
 * because useSessionTree's useEffect immediately overrides the store on mount.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { useSessionStore } from '../../../stores/session-store'
import { SessionTree } from '../SessionTree'
import type { SerializedTreeNode } from '../../../types/ipc'

// ── Mock @tanstack/react-virtual ──

vi.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: ({ count, estimateSize }: { count: number; estimateSize: () => number }) => {
    const items = Array.from({ length: count }, (_, index) => ({
      index,
      key: index,
      start: index * estimateSize(),
      size: estimateSize(),
      end: (index + 1) * estimateSize(),
      lane: 0,
    }))
    return {
      getVirtualItems: () => items,
      getTotalSize: () => count * estimateSize(),
      scrollToIndex: vi.fn(),
      scrollToOffset: vi.fn(),
      scrollDirection: 'forward' as const,
      range: { startIndex: 0, endIndex: count - 1, overscan: 0 },
    }
  },
}))

// ── Factory: build mock tree data ──

function msg(
  id: string,
  parentId: string | null,
  role: 'user' | 'assistant',
  text: string,
  children: SerializedTreeNode[] = [],
): SerializedTreeNode {
  return {
    id,
    parentId,
    type: 'message',
    timestamp: '2025-01-01T00:00:00Z',
    summary: `${role === 'user' ? 'You' : 'Assistant'}: ${text}`,
    label: undefined,
    labelTimestamp: undefined,
    children,
  }
}

function branch(
  id: string,
  parentId: string | null,
  summary: string,
  children: SerializedTreeNode[] = [],
): SerializedTreeNode {
  return {
    id,
    parentId,
    type: 'branch_summary',
    timestamp: '2025-01-01T00:00:00Z',
    summary: `📂 Branch: ${summary}`,
    label: undefined,
    labelTimestamp: undefined,
    children,
  }
}

function compact(
  id: string,
  parentId: string | null,
  summary: string,
): SerializedTreeNode {
  return {
    id,
    parentId,
    type: 'compaction',
    timestamp: '2025-01-01T00:00:00Z',
    summary: `📦 Compaction: ${summary}`,
    label: undefined,
    labelTimestamp: undefined,
    children: [],
  }
}

// ── Sample tree ──
// m1 ─┬─ m2 ── m3 ── m4
//     └─ b1 ── m5 ── m6 ── c1

const sampleTree: SerializedTreeNode[] = [
  msg('m1', null, 'user', 'Hello, how do I start a project?', [
    msg('m2', 'm1', 'assistant', 'Let me help you set up a new project.', [
      msg('m3', 'm2', 'user', 'Great, what tools do I need?', [
        msg('m4', 'm3', 'assistant', 'You need Node.js, git, and a code editor.', []),
      ]),
    ]),
    branch('b1', 'm1', 'Alternative approach using Docker', [
      msg('m5', 'b1', 'user', 'Can I use Docker instead?', [
        msg('m6', 'm5', 'assistant', 'Yes, Docker is a great choice.', [
          compact('c1', 'm6', 'Summarized Docker discussion'),
        ]),
      ]),
    ]),
  ]),
]

// ── Helpers ──

function setActiveSession(id: string, tree: SerializedTreeNode[] = []) {
  useSessionStore.setState({
    activeSessionId: id,
    sessions: [{ id, name: 'Test', path: '/tmp/test', lastModified: 0, messageCount: tree.length }],
    isLoading: false,
    sessionTree: undefined,
    expandedNodeIds: new Set<string>(),
    isTreeLoading: false,
    treeError: null,
  })
}

/**
 * Render SessionTree and wait for the async useSessionTree effect to settle.
 * The IPC mock controls what data arrives.
 */
async function renderTree(props?: React.ComponentProps<typeof SessionTree>) {
  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(<SessionTree {...props} />)
  })
  // Wait for loading to finish (IPC resolve / reject)
  await waitFor(() => {
    expect(useSessionStore.getState().isTreeLoading).toBe(false)
  })
  return result
}

describe('SessionTree', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('static states (no IPC fetch triggered)', () => {
    beforeEach(() => {
      // activeSessionId is null so useSessionTree skips fetch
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

    it('shows "No session selected" when no active session', async () => {
      render(<SessionTree />)
      expect(screen.getByText('No session selected.')).toBeInTheDocument()
    })
  })

  describe('loading state', () => {
    it('shows loading spinner', async () => {
      // Never-resolving promise so loading stays true
      vi.mocked(window.electronAPI.session.getSessionTree).mockReturnValue(
        new Promise(() => {}) as never,
      )
      setActiveSession('session-1')

      const { container } = render(<SessionTree />)

      await waitFor(() => {
        expect(container.querySelector('.animate-spin')).toBeInTheDocument()
      })
    })
  })

  describe('error state', () => {
    it('shows error message with retry', async () => {
      vi.mocked(window.electronAPI.session.getSessionTree).mockRejectedValue(
        new Error('Network error'),
      )
      setActiveSession('session-1')

      await renderTree()

      expect(screen.getByText('Failed to load session tree.')).toBeInTheDocument()
      expect(screen.getByText(/Network error/)).toBeInTheDocument()
      expect(screen.getByText('Retry')).toBeInTheDocument()
    })
  })

  describe('empty tree state', () => {
    it('shows empty state when tree has no entries', async () => {
      vi.mocked(window.electronAPI.session.getSessionTree).mockResolvedValue({
        ok: true,
        tree: [],
      } as never)
      setActiveSession('session-1', [])

      await renderTree()

      expect(screen.getByText('No entries in this session.')).toBeInTheDocument()
    })
  })

  describe('tree rendering', () => {
    beforeEach(() => {
      vi.mocked(window.electronAPI.session.getSessionTree).mockResolvedValue({
        ok: true,
        tree: sampleTree,
      } as never)
      setActiveSession('session-1', sampleTree)
    })

    it('shows root nodes when nothing is expanded', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set<string>() })
      await renderTree()
      // Root nodes are always visible
      expect(screen.getByText('Hello, how do I start a project?')).toBeInTheDocument()
      // Children of root are hidden
      expect(screen.queryByText('Let me help you set up a new project.')).not.toBeInTheDocument()
    })

    it('renders tree nodes when expanded', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set(['m1']) })
      await renderTree()
      expect(screen.getByText('Let me help you set up a new project.')).toBeInTheDocument()
    })

    it('renders deeply nested nodes when all ancestors expanded', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'm2', 'm3']) })
      await renderTree()
      expect(screen.getByText('You need Node.js, git, and a code editor.')).toBeInTheDocument()
    })

    it('renders branch nodes', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'b1', 'm5']) })
      await renderTree()
      expect(screen.getByText('Yes, Docker is a great choice.')).toBeInTheDocument()
    })

    it('calls onNodeClick when a row is clicked', async () => {
      const onNodeClick = vi.fn()
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'm2', 'm3']) })
      await renderTree({ onNodeClick })

      fireEvent.click(screen.getByText('You need Node.js, git, and a code editor.'))
      expect(onNodeClick).toHaveBeenCalledWith('m4')
    })

    it('calls onFork when fork button is clicked', async () => {
      const onFork = vi.fn()
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'm2', 'm3']) })
      await renderTree({ onFork })

      // First verify the tree rendered
      await waitFor(() => {
        expect(screen.getByText('You need Node.js, git, and a code editor.')).toBeInTheDocument()
      })

      // Then find fork buttons (rendered inside message rows)
      const forkButtons = screen.getAllByTestId('fork-button')
      expect(forkButtons.length).toBeGreaterThan(0)
      fireEvent.click(forkButtons[0])
      expect(onFork).toHaveBeenCalled()
    })

    it('shows expand all and collapse all toolbar buttons', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set<string>() })
      await renderTree()
      expect(screen.getByTitle('Expand all')).toBeInTheDocument()
      expect(screen.getByTitle('Collapse all')).toBeInTheDocument()
    })

    it('shows entry count in footer', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'm2', 'm3', 'b1', 'm5']) })
      await renderTree()
      expect(screen.getByText(/entries?/)).toBeInTheDocument()
      expect(screen.getByText(/root branch/)).toBeInTheDocument()
    })

    it('highlights the active entry', async () => {
      useSessionStore.setState({ expandedNodeIds: new Set(['m1', 'm2', 'm3']) })
      await renderTree({ activeEntryId: 'm4' })

      await waitFor(() => {
        const rows = document.querySelectorAll('[data-entry-id="m4"]')
        expect(rows.length).toBeGreaterThan(0)
        expect((rows[0] as HTMLElement).className).toContain('font-medium')
      })
    })

    it('shows label badges on tree nodes', async () => {
      vi.mocked(window.electronAPI.session.getSessionTree).mockResolvedValue({
        ok: true,
        tree: [
          {
            ...msg('m1', null, 'user', 'Important question', []),
            label: 'bookmark',
            labelTimestamp: '2025-01-01T00:00:00Z',
          },
        ],
      } as never)
      useSessionStore.setState({ expandedNodeIds: new Set<string>() })
      await renderTree()
      expect(screen.getByText('bookmark')).toBeInTheDocument()
    })
  })
})
