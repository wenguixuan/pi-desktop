import { useCallback, useEffect } from 'react'
import { useSessionStore } from '../stores/session-store'

/**
 * Hook for session management operations.
 */
export function useSessions() {
  const { sessions, activeSessionId, isLoading, setSessions, setActiveSessionId, setIsLoading } = useSessionStore()

  const loadSessions = useCallback(async () => {
    setIsLoading(true)
    try {
      const list = await window.electronAPI.session.listSessions()
      setSessions(list)
    } catch {
      // Sessions may not be available yet
    } finally {
      setIsLoading(false)
    }
  }, [setSessions, setIsLoading])

  useEffect(() => {
    loadSessions()
  }, [loadSessions])

  const openSession = useCallback(async (path: string) => {
    try {
      const id = await window.electronAPI.session.openSession(path)
      setActiveSessionId(id)
      return id
    } catch {
      return null
    }
  }, [setActiveSessionId])

  const forkSession = useCallback(async (entryId: string) => {
    try {
      const id = await window.electronAPI.session.forkSession(entryId)
      setActiveSessionId(id)
      return id
    } catch {
      return null
    }
  }, [setActiveSessionId])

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
    deleteSession,
    setActiveSessionId,
  }
}
