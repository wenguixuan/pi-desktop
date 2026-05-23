import { useCallback, useEffect, useState } from 'react'

/**
 * API key providers configuration.
 */
const API_KEY_PROVIDERS = [
  { id: 'anthropic', name: 'Anthropic', keyEnv: 'ANTHROPIC_API_KEY', url: 'https://console.anthropic.com/' },
  { id: 'openai', name: 'OpenAI', keyEnv: 'OPENAI_API_KEY', url: 'https://platform.openai.com/api-keys' },
  { id: 'deepseek', name: 'DeepSeek', keyEnv: 'DEEPSEEK_API_KEY', url: 'https://platform.deepseek.com/api_keys' },
  { id: 'google', name: 'Google Gemini', keyEnv: 'GOOGLE_API_KEY', url: 'https://aistudio.google.com/apikey' },
  { id: 'xai', name: 'xAI Grok', keyEnv: 'XAI_API_KEY', url: 'https://console.x.ai/' },
]

/**
 * ApiKeys — manages API keys for different model providers.
 *
 * Architecture: Simple list with inline editing. Reads and writes keys
 * via the settings IPC channel, which delegates to AuthStorage.
 */
export function ApiKeys(): React.ReactElement {
  const [keys, setKeys] = useState<Record<string, string>>({})
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editValue, setEditValue] = useState('')
  const [showKey, setShowKey] = useState<Record<string, boolean>>({})

  // Load existing keys on mount
  useEffect(() => {
    window.electronAPI.settings.getApiKeys().then((storedKeys) => {
      setKeys(storedKeys)
    }).catch(() => {
      // Keys may not be set up yet
    })
  }, [])

  const handleStartEdit = useCallback((provider: string) => {
    setEditingKey(provider)
    setEditValue(keys[provider] ?? '')
  }, [keys])

  const handleSave = useCallback(async (providerId: string) => {
    try {
      await window.electronAPI.settings.setApiKey(providerId, editValue)
      setKeys((prev) => ({ ...prev, [providerId]: editValue }))
      setEditingKey(null)
      setEditValue('')
    } catch {
      // Silently fail
    }
  }, [editValue])

  const handleCancel = useCallback(() => {
    setEditingKey(null)
    setEditValue('')
  }, [])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleCancel()
    }
  }, [handleCancel])

  const toggleShowKey = useCallback((providerId: string) => {
    setShowKey((prev) => ({ ...prev, [providerId]: !prev[providerId] }))
  }, [])

  return (
    <div className="space-y-3">
      {API_KEY_PROVIDERS.map((provider) => {
        const hasKey = !!keys[provider.id]
        const isEditing = editingKey === provider.id

        return (
          <div key={provider.id} className="rounded-lg border border-pi-border p-3">
            <div className="flex items-center justify-between mb-1">
              <span className="text-sm font-medium text-pi-text">{provider.name}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded ${
                hasKey ? 'bg-green-500/10 text-green-600' : 'bg-yellow-500/10 text-yellow-600'
              }`}>
                {hasKey ? 'Configured' : 'Not set'}
              </span>
            </div>

            <div className="text-xs text-pi-text-muted mb-2">
              Env: <code className="bg-pi-surface-alt px-1 rounded">{provider.keyEnv}</code>
            </div>

            {isEditing ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type={showKey[provider.id] ? 'text' : 'password'}
                    value={editValue}
                    onChange={(e) => setEditValue(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={provider.keyEnv}
                    className="flex-1 text-sm bg-pi-surface-alt border border-pi-border rounded px-2 py-1.5 text-pi-text placeholder-pi-text-muted outline-none focus:border-pi-accent"
                    autoFocus
                  />
                  <button
                    onClick={() => toggleShowKey(provider.id)}
                    className="p-1.5 rounded hover:bg-pi-surface-alt text-pi-text-muted"
                    aria-label={showKey[provider.id] ? 'Hide key' : 'Show key'}
                  >
                    {showKey[provider.id] ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
                        <path d="M1 1l22 22" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSave(provider.id)}
                    disabled={!editValue.trim()}
                    className="text-xs px-3 py-1 rounded bg-pi-accent text-white hover:opacity-90 disabled:opacity-40 transition-opacity"
                  >
                    Save
                  </button>
                  <button
                    onClick={handleCancel}
                    className="text-xs px-3 py-1 rounded border border-pi-border text-pi-text hover:bg-pi-surface-alt transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => handleStartEdit(provider.id)}
                  className="text-xs px-3 py-1 rounded bg-pi-surface-alt border border-pi-border text-pi-text hover:bg-pi-surface transition-colors"
                >
                  {hasKey ? 'Change' : 'Set Key'}
                </button>
                {hasKey && (
                  <button
                    onClick={() => {
                      window.electronAPI.settings.setApiKey(provider.id, '').then(() => {
                        setKeys((prev) => {
                          const next = { ...prev }
                          delete next[provider.id]
                          return next
                        })
                      })
                    }}
                    className="text-xs px-3 py-1 rounded border border-red-500/30 text-red-500 hover:bg-red-500/10 transition-colors"
                  >
                    Remove
                  </button>
                )}
                <a
                  href={provider.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs px-3 py-1 rounded border border-pi-border text-pi-text-muted hover:text-pi-text transition-colors ml-auto"
                >
                  Get key ↗
                </a>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
