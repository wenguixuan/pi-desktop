import { useCallback, useEffect } from 'react'
import { useSettingsStore, type ThemeMode, type ThinkingLevel } from '../stores/settings-store'

/**
 * Hook for settings management.
 *
 * Provides a unified interface for reading and writing settings.
 * On mount, loads persisted settings from the main process via IPC.
 * All setter actions (setTheme, setThinkingLevel, setFontSize) also
 * persist the value to disk through the IPC channel.
 */
export function useSettings() {
  const { theme, thinkingLevel, fontSize, setTheme, setThinkingLevel, setFontSize } =
    useSettingsStore()

  const loadSettings = useCallback(async () => {
    try {
      const settings = await window.electronAPI.settings.getSettings()
      if (settings.theme) setTheme(settings.theme as ThemeMode)
      if (settings.thinkingLevel) setThinkingLevel(settings.thinkingLevel as ThinkingLevel)
      if (settings.fontSize) setFontSize(settings.fontSize as number)
    } catch {
      // Use defaults
    }
  }, [setTheme, setThinkingLevel, setFontSize])

  useEffect(() => {
    loadSettings()
  }, [loadSettings])

  const saveSetting = useCallback(async (key: string, value: unknown) => {
    try {
      await window.electronAPI.settings.updateSetting(key, value)
    } catch {
      // Silently fail
    }
  }, [])

  const handleSetTheme = useCallback((newTheme: ThemeMode) => {
    setTheme(newTheme)
    saveSetting('theme', newTheme)
  }, [setTheme, saveSetting])

  const handleSetThinkingLevel = useCallback((level: ThinkingLevel) => {
    setThinkingLevel(level)
    saveSetting('thinkingLevel', level)
  }, [setThinkingLevel, saveSetting])

  const handleSetFontSize = useCallback((size: number) => {
    setFontSize(size)
    saveSetting('fontSize', size)
  }, [setFontSize, saveSetting])

  const selectDirectory = useCallback(async () => {
    try {
      return await window.electronAPI.settings.selectDirectory()
    } catch {
      return null
    }
  }, [])

  return {
    theme,
    thinkingLevel,
    fontSize,
    setTheme: handleSetTheme,
    setThinkingLevel: handleSetThinkingLevel,
    setFontSize: handleSetFontSize,
    selectDirectory,
    saveSetting,
  }
}
