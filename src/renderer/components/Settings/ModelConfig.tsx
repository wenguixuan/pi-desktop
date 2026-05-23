import * as Select from '@radix-ui/react-select'
import { useAgentStore } from '../../stores/agent-store'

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
 * ModelConfig — model selection and configuration UI.
 *
 * Shows the list of available models from the pi SDK ModelRegistry
 * and lets the user select which one to use for the current session.
 * Uses Radix Select for accessible dropdown behavior.
 */
export function ModelConfig(): React.ReactElement {
  const { availableModels, currentModelId, setCurrentModelId } = useAgentStore()

  if (availableModels.length === 0) {
    return (
      <div className="text-sm text-pi-text-muted py-2">
        <p>No models available.</p>
        <p className="mt-1 text-xs">
          Configure an API key above and restart to see available models.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm text-pi-text">Active Model</label>
        <Select.Root value={currentModelId ?? ''} onValueChange={setCurrentModelId}>
          <Select.Trigger
            className="inline-flex items-center justify-between gap-2 text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text min-w-[180px] max-w-[220px] data-[placeholder]:text-pi-text-muted"
            aria-label="Select AI model"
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
                    className="relative flex items-center pl-6 pr-8 py-1.5 text-sm text-pi-text rounded-sm cursor-pointer outline-none hover:bg-pi-accent-subtle/30 data-[highlighted]:bg-pi-accent-subtle/30 data-[state=checked]:text-pi-accent"
                  >
                    <Select.ItemIndicator className="absolute left-1 inline-flex items-center">
                      <CheckIcon />
                    </Select.ItemIndicator>
                    <Select.ItemText>
                      {model.name} ({model.provider})
                    </Select.ItemText>
                  </Select.Item>
                ))}
              </Select.Viewport>
            </Select.Content>
          </Select.Portal>
        </Select.Root>
      </div>

      <div className="text-xs text-pi-text-muted">
        {availableModels.length} model{availableModels.length !== 1 ? 's' : ''} available
        {currentModelId && (
          <span>
            {' · '}Active: {availableModels.find((m) => m.id === currentModelId)?.name ?? currentModelId}
          </span>
        )}
      </div>
    </div>
  )
}
