import { create } from 'zustand'

/**
 * Settings state store — manages application settings.
 */

export type ThemeMode = 'system' | 'light' | 'dark'
export type ThinkingLevel = 'none' | 'low' | 'medium' | 'high'

export interface SettingsState {
  theme: ThemeMode
  thinkingLevel: ThinkingLevel
  fontSize: number
  isSettingsOpen: boolean
}

export interface SettingsActions {
  setTheme: (theme: ThemeMode) => void
  setThinkingLevel: (level: ThinkingLevel) => void
  setFontSize: (size: number) => void
  setIsSettingsOpen: (open: boolean) => void
}

export const useSettingsStore = create<SettingsState & SettingsActions>((set) => ({
  theme: 'system',
  thinkingLevel: 'medium',
  fontSize: 14,
  isSettingsOpen: false,

  setTheme: (theme) => set({ theme }),
  setThinkingLevel: (thinkingLevel) => set({ thinkingLevel }),
  setFontSize: (fontSize) => set({ fontSize }),
  setIsSettingsOpen: (isSettingsOpen) => set({ isSettingsOpen }),
}))
