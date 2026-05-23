import { useSettingsStore } from '../../stores/settings-store'
import { ThemeSelector } from './ThemeSelector'
import { ModelConfig } from './ModelConfig'
import { ApiKeys } from './ApiKeys'

/**
 * SettingsDialog — modal/pane for editing application settings.
 *
 * Architecture: Dialog pattern with overlay backdrop. Uses the settings store
 * for open/close state. Contains nested settings panels for theme, model config,
 * API keys, and thinking level.
 */
export function SettingsDialog(): React.ReactElement | null {
  const { isSettingsOpen, setIsSettingsOpen, thinkingLevel, setThinkingLevel, fontSize, setFontSize } =
    useSettingsStore()

  if (!isSettingsOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50"
      onClick={(e) => {
        // Close on backdrop click
        if (e.target === e.currentTarget) setIsSettingsOpen(false)
      }}
    >
      <div className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-xl border border-pi-border bg-pi-surface shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-pi-border">
          <h2 className="text-base font-semibold text-pi-text">Settings</h2>
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="p-1 rounded hover:bg-pi-surface-alt text-pi-text-muted hover:text-pi-text transition-colors"
            aria-label="Close settings"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="px-5 py-4 space-y-6">

          {/* Theme */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
              Appearance
            </h3>
            <div className="space-y-3">
              <ThemeSelector />

              {/* Font Size */}
              <div className="flex items-center justify-between">
                <label className="text-sm text-pi-text">Font Size</label>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFontSize(Math.max(12, fontSize - 1))}
                    className="px-2 py-1 text-xs rounded border border-pi-border hover:bg-pi-surface-alt text-pi-text"
                  >
                    A-
                  </button>
                  <span className="text-sm text-pi-text w-8 text-center tabular-nums">{fontSize}</span>
                  <button
                    onClick={() => setFontSize(Math.min(24, fontSize + 1))}
                    className="px-2 py-1 text-xs rounded border border-pi-border hover:bg-pi-surface-alt text-pi-text"
                  >
                    A+
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* Divider */}
          <div className="border-t border-pi-border" />

          {/* Model & Thinking */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
              Model
            </h3>
            <ModelConfig />

            {/* Thinking Level */}
            <div className="mt-3 flex items-center justify-between">
              <label className="text-sm text-pi-text">Thinking Level</label>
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
          </section>

          {/* Divider */}
          <div className="border-t border-pi-border" />

          {/* API Keys */}
          <section>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-pi-text-muted mb-3">
              API Keys
            </h3>
            <ApiKeys />
          </section>

        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3 border-t border-pi-border bg-pi-surface-alt">
          <button
            onClick={() => setIsSettingsOpen(false)}
            className="px-4 py-1.5 text-sm rounded-lg bg-pi-accent text-white hover:opacity-90 transition-opacity"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
