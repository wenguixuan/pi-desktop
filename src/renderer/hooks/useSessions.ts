import { useCallback } from 'react'
import { useSessionStore } from '../stores/session-store'

/**
 * Hook for session management operations.
 *
 * Extracts data from the IPC result discriminated union ({ ok, sessions, error })
 * and updates the session store accordingly.
 *
 * NOTE: Does NOT auto-load sessions on mount. Initial session loading is
 * handled by App.tsx to avoid infinite re-render loops when multiple
 * components using this hook are conditionally rendered based on isLoading.
 */
export function useSessions() {
  const { sessions, activeSessionId, isLoading, setSessions, setActiveSessionId, setIsLoading } = useSessionStore()

  const loadSessions = useCallback(async () => {
    setIsLoading(true)
    try {
      const result = await window.electronAPI.session.listSessions()
      if (result.ok && result.sessions) {
        setSessions(result.sessions)
      } else {
        setSessions([])
      }
    } catch {
      setSessions([])
    } finally {
      setIsLoading(false)
    }
  }, [setSessions, setIsLoading])

  const openSession = useCallback(async (path: string) => {
    try {
      const result = await window.electronAPI.session.openSession(path)
      if (result.ok && result.sessionId) {
        setActiveSessionId(result.sessionId)
        return result.sessionId
      }
      return null
    } catch {
      return null
    }
  }, [setActiveSessionId])

  const forkSession = useCallback(async (entryId: string) => {
    try {
      const result = await window.electronAPI.session.forkSession(entryId)
      if (result.ok && result.sessionId) {
        setActiveSessionId(result.sessionId)
        return result.sessionId
      }
      return null
    } catch {
      return null
    }
  }, [setActiveSessionId])

  const renameSession = useCallback(async (path: string, newName: string) => {
    try {
      await window.electronAPI.session.renameSession(path, newName)
      await loadSessions()
    } catch {
      // Silently fail
    }
  }, [loadSessions])

  const deleteSession = useCallback(async (path: string) => {
    try {
      await window.electronAPI.session.deleteSession(path)
      await loadSessions()
    } catch {
      // Silently fail
    }
  }, [loadSessions])

  const createNewSession = useCallback(async () => {
    try {
      const cwdResult = await window.electronAPI.agent.getBaseCwd()
      if (!cwdResult.ok || !cwdResult.cwd) return null

      const result = await window.electronAPI.agent.createSession({
        cwd: cwdResult.cwd,
      })
      if (result.ok && result.sessionId) {
        const { reset, setSessionId } = await import('../stores/agent-store').then((m) => m.useAgentStore.getState())
        reset()
        setSessionId(result.sessionId)
        setActiveSessionId(result.sessionId)
        // Refresh session list
        await loadSessions()
        return result.sessionId
      }
      return null
    } catch {
      return null
    }
  }, [setActiveSessionId, loadSessions])

  return {
    sessions,
    activeSessionId,
    isLoading,
    loadSessions,
    openSession,
    forkSession,
    renameSession,
    deleteSession,
    createNewSession,
    setActiveSessionId,
  }
}
