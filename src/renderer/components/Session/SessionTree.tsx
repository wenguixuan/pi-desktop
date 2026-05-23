import { useCallback, useMemo, useRef } from 'react'
import { useVirtualizer } from '@tanstack/react-virtual'
import { useSessionTree } from '../../hooks/useSessionTree'
import { LoadingSpinner } from '../Common/LoadingSpinner'
import type { FlattenedTreeNode, SerializedTreeNode } from '../../types/ipc'

/**
 * SessionTree — renders a tree view of session entries (messages + forks)
 * with virtual scrolling for performance with large trees.
 *
 * Phase 2: Virtual scrolling via @tanstack/react-virtual.
 */

// ── Icon components for entry types ──

function UserMessageIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-pi-accent">
      <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z" />
    </svg>
  )
}

function AssistantMessageIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-emerald-500">
      <path d="M12 2a4 4 0 014 4c0 2-2 3-4 5-2-2-4-3-4-5a4 4 0 014-4z" />
      <path d="M4 22v-2a4 4 0 014-4h8a4 4 0 014 4v2" />
    </svg>
  )
}

function BranchIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-amber-500">
      <path d="M6 3v12" />
      <path d="M18 9v12" />
      <path d="M6 15a3 3 0 100-6 3 3 0 000 6z" />
      <path d="M18 9a3 3 0 100-6 3 3 0 000 6z" />
      <path d="M6 15a3 3 0 016 0 3 3 0 01-6 0z" />
      <path d="M12 18a3 3 0 006 0 3 3 0 00-6 0z" />
    </svg>
  )
}

function CompactionIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-purple-500">
      <rect x="3" y="3" width="18" height="18" rx="2" />
      <path d="M3 9h18" />
      <path d="M9 21V9" />
    </svg>
  )
}

function ModelChangeIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-sky-500">
      <rect x="2" y="3" width="20" height="14" rx="2" />
      <path d="M8 21h8" />
      <path d="M12 17v4" />
    </svg>
  )
}

function ThinkingLevelIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-rose-500">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z" />
    </svg>
  )
}

function CustomEntryIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-gray-400">
      <circle cx="12" cy="12" r="10" />
      <path d="M12 16v-4" />
      <path d="M12 8h.01" />
    </svg>
  )
}

function LabelIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-yellow-500">
      <path d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
    </svg>
  )
}

function ExpandChevron({ isExpanded }: { isExpanded: boolean }): React.ReactElement {
  return (
    <svg
      width="12"
      height="12"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      className={`shrink-0 transition-transform ${isExpanded ? 'rotate-90' : ''}`}
    >
      <path d="M9 18l6-6-6-6" />
    </svg>
  )
}

// ── Entry type icon map ──

const entryIcons: Record<string, React.ReactElement> = {
  branch_summary: <BranchIcon />,
  compaction: <CompactionIcon />,
  model_change: <ModelChangeIcon />,
  thinking_level_change: <ThinkingLevelIcon />,
  session_info: <CustomEntryIcon />,
  custom: <CustomEntryIcon />,
  custom_message: <CustomEntryIcon />,
  label: <LabelIcon />,
}

function getEntryIcon(type: string, role?: string): React.ReactElement {
  if (type === 'message') {
    return role === 'user' ? <UserMessageIcon /> : <AssistantMessageIcon />
  }
  return entryIcons[type] ?? <CustomEntryIcon />
}

// ── Tree flattening ──

/**
 * Flatten a tree of SerializedTreeNode into a flat array for virtual scrolling.
 * Respects expanded state — collapsed nodes' children are excluded.
 */
function flattenTree(
  nodes: SerializedTreeNode[],
  expandedIds: Set<string>,
  depth: number = 0,
): FlattenedTreeNode[] {
  const result: FlattenedTreeNode[] = []

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    const isLastChild = i === nodes.length - 1
    const hasChildren = node.children.length > 0
    const isExpanded = expandedIds.has(node.id)

    result.push({
      id: node.id,
      parentId: node.parentId,
      type: node.type,
      timestamp: node.timestamp,
      summary: node.summary,
      label: node.label,
      depth,
      isExpanded: hasChildren && isExpanded,
      hasChildren,
      isLastChild,
    })

    if (hasChildren && isExpanded) {
      result.push(...flattenTree(node.children, expandedIds, depth + 1))
    }
  }

  return result
}

// ── Component ──

interface SessionTreeProps {
  /** Callback when a node is clicked. Receives the entry id for navigation. */
  onNodeClick?: (entryId: string) => void
  /** Callback when user requests to fork from a node */
  onFork?: (entryId: string) => void
  /** Maximum height of the tree container (default: '100%') */
  maxHeight?: string | number
  /** Currently active/selected entry ID */
  activeEntryId?: string | null
}

export function SessionTree({
  onNodeClick,
  onFork,
  maxHeight = '100%',
  activeEntryId,
}: SessionTreeProps): React.ReactElement | null {
  const {
    activeSessionId,
    sessionTree,
    isTreeLoading,
    treeError,
    expandedNodeIds,
    toggleNodeExpanded,
    expandAll,
    collapseAll,
    fetchTree,
  } = useSessionTree()

  const parentRef = useRef<HTMLDivElement>(null)

  // Flatten tree for virtual scrolling
  const flatNodes = useMemo(() => {
    if (!sessionTree || sessionTree.length === 0) return []
    return flattenTree(sessionTree, expandedNodeIds)
  }, [sessionTree, expandedNodeIds])

  // Virtualizer
  const rowVirtualizer = useVirtualizer({
    count: flatNodes.length,
    getScrollElement: () => parentRef.current,
    estimateSize: useCallback(() => 36, []),
    overscan: 10,
  })

  // ── Empty / loading / error states ──

  if (!activeSessionId) {
    return (
      <div className="px-4 py-8 text-center text-sm text-pi-text-muted">
        <p>No session selected.</p>
        <p className="mt-1">Open a session to view its tree.</p>
      </div>
    )
  }

  if (isTreeLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <LoadingSpinner />
      </div>
    )
  }

  if (treeError) {
    return (
      <div className="px-4 py-8 text-center text-sm text-pi-error">
        <p>Failed to load session tree.</p>
        <p className="mt-1 text-xs opacity-80">{treeError}</p>
        <button
          onClick={fetchTree}
          className="mt-2 text-xs underline hover:no-underline"
        >
          Retry
        </button>
      </div>
    )
  }

  if (!sessionTree || sessionTree.length === 0) {
    return (
      <div className="px-4 py-8 text-center text-sm text-pi-text-muted">
        <p>No entries in this session.</p>
      </div>
    )
  }

  // ── Main render ──

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-1 px-2 py-1 border-b border-pi-border">
        <button
          onClick={expandAll}
          className="px-2 py-0.5 text-xs text-pi-text-muted hover:text-pi-text hover:bg-pi-surface rounded transition-colors"
          title="Expand all"
        >
          Expand all
        </button>
        <button
          onClick={collapseAll}
          className="px-2 py-0.5 text-xs text-pi-text-muted hover:text-pi-text hover:bg-pi-surface rounded transition-colors"
          title="Collapse all"
        >
          Collapse all
        </button>
      </div>

      {/* Virtual list */}
      <div
        ref={parentRef}
        className="flex-1 overflow-y-auto"
        style={{ maxHeight }}
      >
        <div
          className="relative w-full"
          style={{ height: `${rowVirtualizer.getTotalSize()}px` }}
        >
          {rowVirtualizer.getVirtualItems().map((virtualItem) => {
            const node = flatNodes[virtualItem.index]
            if (!node) return null

            return (
              <TreeRow
                key={node.id}
                node={node}
                index={virtualItem.index}
                isActive={node.id === activeEntryId}
                onToggle={() => toggleNodeExpanded(node.id)}
                onClick={() => onNodeClick?.(node.id)}
                onFork={() => onFork?.(node.id)}
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '100%',
                  height: `${virtualItem.size}px`,
                  transform: `translateY(${virtualItem.start}px)`,
                }}
              />
            )
          })}
        </div>
      </div>

      {/* Count footer */}
      <div className="px-3 py-1 text-xs text-pi-text-muted border-t border-pi-border">
        {flatNodes.length} {flatNodes.length === 1 ? 'entry' : 'entries'} ·{' '}
        {sessionTree.length} root {sessionTree.length === 1 ? 'branch' : 'branches'}
      </div>
    </div>
  )
}

// ── TreeRow sub-component ──

interface TreeRowProps {
  node: FlattenedTreeNode
  index: number
  isActive: boolean
  onToggle: () => void
  onClick: () => void
  onFork: () => void
  style: React.CSSProperties
}

function TreeRow({
  node,
  index,
  isActive,
  onToggle,
  onClick,
  onFork,
  style,
}: TreeRowProps): React.ReactElement {
  // Extract role from summary for message entries
  const role = node.summary.startsWith('You:')
    ? 'user'
    : node.summary.startsWith('Assistant:')
      ? 'assistant'
      : undefined

  // Format the display text from summary
  const displayText = useMemo(() => {
    if (node.type === 'message') {
      // Strip the "You: " or "Assistant: " prefix for the tree
      return node.summary.replace(/^(You|Assistant):\s*/, '')
    }
    return node.summary
  }, [node.type, node.summary])

  const isMessage = node.type === 'message'
  const rowLabel = node.label

  return (
    <div
      style={style}
      className={`
        flex items-center gap-1 px-2 text-sm cursor-pointer select-none
        transition-colors group
        ${isActive
          ? 'bg-pi-accent-subtle/20 text-pi-text font-medium'
          : 'text-pi-text-muted hover:bg-pi-surface hover:text-pi-text'
        }
      `}
      onClick={onClick}
      data-index={index}
      data-entry-id={node.id}
      data-entry-type={node.type}
    >
      {/* Indentation + expand chevron */}
      <div className="flex items-center shrink-0" style={{ paddingLeft: `${node.depth * 16}px` }}>
        {node.hasChildren ? (
          <button
            onClick={(e) => {
              e.stopPropagation()
              onToggle()
            }}
            className="w-4 h-4 flex items-center justify-center hover:bg-pi-surface rounded transition-colors"
            tabIndex={-1}
            aria-label={node.isExpanded ? 'Collapse branch' : 'Expand branch'}
          >
            <ExpandChevron isExpanded={node.isExpanded} />
          </button>
        ) : (
          <span className="w-4 h-4 block" />
        )}
      </div>

      {/* Entry type icon */}
      <span className="shrink-0">
        {getEntryIcon(node.type, role)}
      </span>

      {/* Summary text */}
      <span className="flex-1 truncate text-xs">
        {displayText}
      </span>

      {/* Label badge */}
      {rowLabel && (
        <span className="shrink-0 text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/10 text-yellow-600 border border-yellow-500/20">
          {rowLabel}
        </span>
      )}

      {/* Fork button */}
      {isMessage && (
        <button
          onClick={(e) => {
            e.stopPropagation()
            onFork()
          }}
          className="shrink-0 w-5 h-5 flex items-center justify-center opacity-30 hover:opacity-100 hover:bg-pi-surface rounded transition-all"
          tabIndex={-1}
          title="Fork from here"
          aria-label="Fork from this entry"
          data-testid="fork-button"
        >
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M6 3v12" />
            <path d="M18 9v12" />
            <path d="M6 15a3 3 0 100-6 3 3 0 000 6z" />
            <path d="M18 9a3 3 0 100-6 3 3 0 000 6z" />
          </svg>
        </button>
      )}
    </div>
  )
}
