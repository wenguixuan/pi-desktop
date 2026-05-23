import * as Select from '@radix-ui/react-select'
import { useUiStore } from '../../stores/ui-store'
import { useAgentStore } from '../../stores/agent-store'
import { useSettingsStore } from '../../stores/settings-store'

/**
 * ChevronDown — small chevron icon for the select trigger.
 */
function ChevronDown(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

/**
 * CheckIcon — checkmark for selected items.
 */
function CheckIcon(): React.ReactElement {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20 6L9 17l-5-5" />
    </svg>
  )
}

/**
 * Header — top bar with sidebar toggle, model selector, and window controls area.
 *
 * Architecture: Contains the drag region for the frameless window.
 * Model selector is functional and updates the session's active model.
 * Uses Radix Select for accessible dropdown behavior.
 */
export function Header(): React.ReactElement {
  const { toggleSidebar } = useUiStore()
  const { availableModels, currentModelId, setCurrentModelId, sessionId } = useAgentStore()
  const { setIsSettingsOpen } = useSettingsStore()

  const handleModelChange = async (modelId: string) => {
    setCurrentModelId(modelId)
    if (sessionId) {
      try {
        await window.electronAPI.agent.setModel(sessionId, modelId)
      } catch {
        // Model switch may fail if auth not configured
      }
    }
  }

  return (
    <header className="flex items-center justify-between px-4 py-2 border-b border-pi-border bg-pi-surface select-none drag-region">
      <div className="flex items-center gap-3 no-drag">
        <button
          onClick={toggleSidebar}
          className="p-1 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors"
          aria-label="Toggle sidebar"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M3 12h18M3 6h18M3 18h18" />
          </svg>
        </button>

        <span className="text-sm font-medium text-pi-text">pi-desktop</span>
      </div>

      <div className="flex items-center gap-2 no-drag">
        {availableModels.length > 0 && (
          <Select.Root value={currentModelId ?? ''} onValueChange={handleModelChange}>
            <Select.Trigger
              className="inline-flex items-center justify-between gap-2 text-xs bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text min-w-[140px] max-w-[200px] data-[placeholder]:text-pi-text-muted"
              aria-label="Select model"
            >
              <Select.Value placeholder="Select model..." />
              <Select.Icon>
                <ChevronDown />
              </Select.Icon>
            </Select.Trigger>

            <Select.Portal>
              <Select.Content className="z-50 rounded-md bg-pi-surface border border-pi-border shadow-lg overflow-hidden">
                <Select.Viewport className="p-1">
                  {availableModels.map((model) => (
                    <Select.Item
                      key={model.id}
                      value={model.id}
                      className="relative flex items-center pl-6 pr-8 py-1.5 text-xs text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30 data-[state=checked]:text-pi-accent"
                    >
                      <Select.ItemIndicator className="absolute left-1 inline-flex items-center">
                        <CheckIcon />
                      </Select.ItemIndicator>
                      <Select.ItemText>{model.name}</Select.ItemText>
                    </Select.Item>
                  ))}
                </Select.Viewport>
              </Select.Content>
            </Select.Portal>
          </Select.Root>
        )}

        {/* Settings button */}
        <button
          onClick={() => setIsSettingsOpen(true)}
          className="p-1.5 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors"
          aria-label="Open settings"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 012.83-2.83l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
      </div>
    </header>
  )
}
