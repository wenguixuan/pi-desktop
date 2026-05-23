import { useUiStore } from '../../stores/ui-store'
import { SessionPanel } from '../Session/SessionPanel'

/**
 * Sidebar — left panel containing session navigation and management.
 *
 * Collapsible via the UI store. Uses a fixed width that can be resized in later iterations.
 */
export function Sidebar(): React.ReactElement | null {
  const { sidebarOpen, sidebarWidth } = useUiStore()

  if (!sidebarOpen) return null

  return (
    <aside
      className="flex flex-col border-r border-pi-border bg-pi-surface-alt"
      style={{ width: sidebarWidth }}
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-pi-border">
        <h2 className="text-sm font-semibold text-pi-text">Sessions</h2>
      </div>
      <div className="flex-1 overflow-y-auto">
        <SessionPanel />
      </div>
    </aside>
  )
}
