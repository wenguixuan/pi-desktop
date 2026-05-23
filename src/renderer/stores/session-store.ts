import { create } from 'zustand'

/**
 * Session state store — manages the session tree and session list.
 */

export interface SessionInfo {
  id: string
  name: string
  path: string
  lastModified: number
  messageCount: number
}

export interface SessionState {
  sessions: SessionInfo[]
  activeSessionId: string | null
  isLoading: boolean
}

export interface SessionActions {
  setSessions: (sessions: SessionInfo[]) => void
  setActiveSessionId: (id: string | null) => void
  setIsLoading: (isLoading: boolean) => void
}

export const useSessionStore = create<SessionState & SessionActions>((set) => ({
  sessions: [],
  activeSessionId: null,
  isLoading: false,

  setSessions: (sessions) => set({ sessions }),
  setActiveSessionId: (activeSessionId) => set({ activeSessionId }),
  setIsLoading: (isLoading) => set({ isLoading }),
}))
