import { useCallback, useEffect } from 'react'
import { useSessionStore } from '../stores/session-store'

/**
 * Hook for session management operations.
 *
 * Extracts data from the IPC result discriminated union ({ ok, sessions, error })
 * and updates the session store accordingly.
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

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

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

  return {
    sessions,
    activeSessionId,
    isLoading,
    loadSessions,
    openSession,
    forkSession,
    renameSession,
    deleteSession,
    setActiveSessionId,
  }
}
