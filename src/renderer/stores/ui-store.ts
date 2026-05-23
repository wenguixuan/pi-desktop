import { create } from 'zustand'

/**
 * UI state store — manages transient UI state (panels, dialogs, etc.).
 */

export interface UiState {
  sidebarOpen: boolean
  sidebarWidth: number
  activePanel: 'chat' | 'settings' | 'terminal'
  /** Incremented to trigger InputArea focus from keyboard shortcuts */
  inputFocusRequest: number
  /** Toggled when Cmd/Ctrl+Shift+F is pressed for session searching */
  isSearchingSessions: boolean
}

export interface UiActions {
  toggleSidebar: () => void
  setSidebarOpen: (open: boolean) => void
  setSidebarWidth: (width: number) => void
  setActivePanel: (panel: UiState['activePanel']) => void
  /** Request focus on the chat input textarea */
  requestInputFocus: () => void
  /** Toggle session search mode */
  toggleSearchSessions: () => void
  setSearchSessions: (active: boolean) => void
}

export const useUiStore = create<UiState & UiActions>((set) => ({
  sidebarOpen: true,
  sidebarWidth: 280,
  activePanel: 'chat',
  inputFocusRequest: 0,
  isSearchingSessions: false,

  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
  setSidebarWidth: (sidebarWidth) => set({ sidebarWidth }),
  setActivePanel: (activePanel) => set({ activePanel }),
  requestInputFocus: () =>
    set((state) => ({ inputFocusRequest: state.inputFocusRequest + 1 })),
  toggleSearchSessions: () =>
    set((state) => ({ isSearchingSessions: !state.isSearchingSessions })),
  setSearchSessions: (isSearchingSessions) => set({ isSearchingSessions }),
}))
