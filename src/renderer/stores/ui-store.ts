import { create } from 'zustand'

/**
 * UI state store — manages transient UI state (panels, dialogs, etc.).
 */

export interface UiState {
  sidebarOpen: boolean
  sidebarWidth: number
  activePanel: 'chat' | 'settings' | 'terminal'
}

export interface UiActions {
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setSidebarWidth: (width: number) => void
  setActivePanel: (panel: UiState['activePanel']) => void
}

export const useUiStore = create<UiState & UiActions>((set) => ({
  sidebarOpen: true,
  sidebarWidth: 280,
  activePanel: 'chat',

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
  setActivePanel: (activePanel) => set({ activePanel }),
}))
