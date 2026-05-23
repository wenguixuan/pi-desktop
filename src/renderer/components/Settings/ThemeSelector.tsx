import * as Select from '@radix-ui/react-select'
import { useSettings } from '../../hooks/useSettings'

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
 * ThemeSelector — theme selection control (system/light/dark).
 *
 * Uses Radix Select for accessible dropdown behavior.
 */
export function ThemeSelector(): React.ReactElement {
  const { theme, setTheme } = useSettings()

  const themeOptions = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ] as const

  return (
    <div className="flex items-center gap-2">
      <label className="text-sm text-pi-text">Theme:</label>
      <Select.Root value={theme} onValueChange={(val) => setTheme(val as 'system' | 'light' | 'dark')}>
        <Select.Trigger
          className="inline-flex items-center justify-between gap-2 text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text min-w-[120px] data-[placeholder]:text-pi-text-muted"
          aria-label="Select theme"
        >
          <Select.Value placeholder="Select theme..." />
          <Select.Icon>
            <ChevronDown />
          </Select.Icon>
        </Select.Trigger>

        <Select.Portal>
          <Select.Content className="z-50 rounded-md bg-pi-surface border border-pi-border shadow-lg overflow-hidden">
            <Select.Viewport className="p-1">
              {themeOptions.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="relative flex items-center pl-6 pr-8 py-1.5 text-sm text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30 data-[state=checked]:text-pi-accent"
                >
                  <Select.ItemIndicator className="absolute left-1 inline-flex items-center">
                    <CheckIcon />
                  </Select.ItemIndicator>
                  <Select.ItemText>{option.label}</Select.ItemText>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  )
}
