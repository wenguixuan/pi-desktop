import { useAgentStore } from '../../stores/agent-store'

/**
 * ModelConfig — model selection and configuration UI.
 *
 * Shows the list of available models from the pi SDK ModelRegistry
 * and lets the user select which one to use for the current session.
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
        <select
          value={currentModelId ?? ''}
          onChange={(e) => setCurrentModelId(e.target.value)}
          className="text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1 text-pi-text max-w-[220px]"
        >
          {availableModels.map((model) => (
            <option key={model.id} value={model.id}>
              {model.name} ({model.provider})
            </option>
          ))}
        </select>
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
