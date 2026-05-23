import { useSettings } from '../../hooks/useSettings'

/**
 * ThemeSelector — theme selection control (system/light/dark).
 *
 * Phase 1+ feature; minimal implementation for the scaffolding phase.
 */
export function ThemeSelector(): React.ReactElement {
  const { theme, setTheme } = useSettings()

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-pi-text">Theme:</label>
      <select
        value={theme}
        onChange={(e) => setTheme(e.target.value as 'system' | 'light' | 'dark')}
        className="text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text"
      >
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </div>
  )
}
