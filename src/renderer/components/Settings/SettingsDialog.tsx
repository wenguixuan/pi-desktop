import * as Dialog from '@radix-ui/react-dialog'
import * as Tabs from '@radix-ui/react-tabs'
import { useSettings } from '../../hooks/useSettings'
import { useSettingsStore } from '../../stores/settings-store'
import { ThemeSelector } from './ThemeSelector'
import { ModelConfig } from './ModelConfig'
import { ApiKeys } from './ApiKeys'

/**
 * SettingsDialog — modal settings panel with vertical tabbed layout.
 *
 * Uses Radix Dialog for focus trap, aria-modal, and ESC close behavior.
 * Uses Radix Tabs for the side-navigation layout (Appearance / Model / API Keys).
 *
 * All setting changes (theme, font size, thinking level) are persisted to disk
 * via the useSettings hook, which calls through IPC to the main process.
 */
export function SettingsDialog(): React.ReactElement {
  const { isSettingsOpen, setIsSettingsOpen } = useSettingsStore()
  const { thinkingLevel, setThinkingLevel, fontSize, setFontSize } =
    useSettings()

  return (
    <Dialog.Root open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
      <Dialog.Portal>
        {/* Overlay backdrop */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0" />

        {/* Dialog content */}
        <Dialog.Content className="fixed z-50 top-[50%] left-[50%] translate-x-[-50%] translate-y-[-50%] w-[90vw] max-w-[640px] max-h-[85vh] overflow-hidden rounded-xl border border-pi-border bg-pi-surface shadow-xl data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=open]:slide-in-from-bottom-2/50">
          {/* Header */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-pi-border">
            <Dialog.Title className="text-base font-semibold text-pi-text">
              Settings
            </Dialog.Title>
            <Dialog.Close className="p-1 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors" aria-label="Close settings">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 6L6 18M6 6l12 12" />
              </svg>
            </Dialog.Close>
          </div>

          {/* Tabbed body: vertical tabs on the left, content on the right */}
          <Tabs.Root defaultValue="appearance" orientation="vertical" className="flex h-full max-h-[calc(85vh-57px)]">
            {/* Side navigation */}
            <Tabs.List className="flex flex-col w-[160px] border-r border-pi-border p-2 space-y-1 shrink-0" aria-label="Settings categories">
              <Tabs.Trigger
                value="appearance"
                className="w-full text-left px-3 py-2 text-sm rounded-md text-pi-text-muted hover:bg-pi-accent-subtle/30 hover:text-pi-text transition-colors data-[state=active]:bg-pi-accent-subtle/20 data-[state=active]:text-pi-accent data-[state=active]:font-medium"
              >
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="12" cy="12" r="3" />
                    <path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42" />
                  </svg>
                  Appearance
                </span>
              </Tabs.Trigger>
              <Tabs.Trigger
                value="model"
                className="w-full text-left px-3 py-2 text-sm rounded-md text-pi-text-muted hover:bg-pi-accent-subtle/30 hover:text-pi-text transition-colors data-[state=active]:bg-pi-accent-subtle/20 data-[state=active]:text-pi-accent data-[state=active]:font-medium"
              >
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
                    <path d="M8 21h8M12 17v4" />
                  </svg>
                  Model
                </span>
              </Tabs.Trigger>
              <Tabs.Trigger
                value="api-keys"
                className="w-full text-left px-3 py-2 text-sm rounded-md text-pi-text-muted hover:bg-pi-accent-subtle/30 hover:text-pi-text transition-colors data-[state=active]:bg-pi-accent-subtle/20 data-[state=active]:text-pi-accent data-[state=active]:font-medium"
              >
                <span className="flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.778 7.778 5.5 5.5 0 017.777-7.777zm0 0L15.5 7.5m0 0l3 3L22 7l-3-3m-3.5 3.5L19 4" />
                  </svg>
                  API Keys
                </span>
              </Tabs.Trigger>
            </Tabs.List>

            {/* Tab content panels */}
            <div className="flex-1 px-5 py-4 overflow-y-auto">
              <Tabs.Content value="appearance" className="space-y-6 outline-none">
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
                    Theme
                  </h3>
                  <ThemeSelector />
                </section>

                <div className="border-t border-pi-border" />

                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
                    Font Size
                  </h3>
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-pi-text">Message text size</span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setFontSize(Math.max(12, fontSize - 1))}
                        className="px-2 py-1 text-xs rounded border border-pi-border hover:bg-pi-surface-alt text-pi-text"
                        aria-label="Decrease font size"
                      >
                        A−
                      </button>
                      <span className="text-sm text-pi-text w-8 text-center tabular-nums">{fontSize}</span>
                      <button
                        onClick={() => setFontSize(Math.min(24, fontSize + 1))}
                        className="px-2 py-1 text-xs rounded border border-pi-border hover:bg-pi-surface-alt text-pi-text"
                        aria-label="Increase font size"
                      >
                        A+
                      </button>
                    </div>
                  </div>
                </section>
              </Tabs.Content>

              <Tabs.Content value="model" className="space-y-6 outline-none">
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
                    Model
                  </h3>
                  <ModelConfig />
                </section>

                <div className="border-t border-pi-border" />

                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
                    Thinking Level
                  </h3>
                  <div className="flex items-center justify-between">
                    <label className="text-sm text-pi-text">Reasoning effort</label>
                    <select
                      value={thinkingLevel}
                      onChange={(e) => setThinkingLevel(e.target.value as 'none' | 'low' | 'medium' | 'high')}
                      className="text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text"
                    >
                      <option value="none">None</option>
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <p className="mt-2 text-xs text-pi-text-muted">
                    Higher thinking levels produce more thorough reasoning but use more tokens and take longer.
                  </p>
                </section>
              </Tabs.Content>

              <Tabs.Content value="api-keys" className="space-y-6 outline-none">
                <section>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
                    API Keys
                  </h3>
                  <ApiKeys />
                </section>
              </Tabs.Content>
            </div>
          </Tabs.Root>

          {/* Footer */}
          <div className="flex justify-end px-5 py-3 border-t border-pi-border bg-pi-surface-alt">
            <Dialog.Close className="px-4 py-1.5 text-sm rounded-lg bg-pi-accent text-white hover:opacity-90 transition-opacity">
              Done
            </Dialog.Close>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
