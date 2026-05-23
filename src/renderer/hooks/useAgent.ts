import { useCallback, useEffect } from "react";
import { useAgentStore } from "../stores/agent-store";

/**
 * Hook for agent interaction.
 *
 * Encapsulates session creation, message sending, event subscription,
 * model/thinking level control. Abstracts IPC details from UI components.
 */
export function useAgent() {
  const {
    sessionId,
    isProcessing,
    messages,
    toolExecutions,
    availableModels,
    currentModelId,
    error,
    setSessionId,
    setIsProcessing,
    addMessage,
    setAvailableModels,
    setCurrentModelId,
    setError,
    handleAgentEvent,
  } = useAgentStore();

  /** Subscribe to agent events on mount */
  useEffect(() => {
    const unsub = window.electronAPI.agent.onAgentEvent((event) => {
      handleAgentEvent(event);
    });
    return () => {
      unsub();
    };
  }, [handleAgentEvent]);

  const createSession = useCallback(
    async (options: { cwd: string; modelId?: string }) => {
      try {
        const result = await window.electronAPI.agent.createSession(options);
        if (result.ok && result.sessionId) {
          setSessionId(result.sessionId);
          // Refresh the session list in the session store so the sidebar
          // picks up the newly created persisted session immediately.
          try {
            const listResult = await window.electronAPI.session.listSessions();
            if (listResult.ok && listResult.sessions) {
              const { useSessionStore } = await import('../stores/session-store');
              useSessionStore.getState().setSessions(listResult.sessions);
            }
          } catch {
            // Silently fail — the sidebar will refresh on next mount
          }
          return result.sessionId;
        }
        setError(result.error ?? "Failed to create session");
        return null;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to create session",
        );
        return null;
      }
    },
    [setSessionId, setError],
  );

  const sendMessage = useCallback(
    async (text: string) => {
      if (!sessionId || !text.trim()) return;

      const userMessage = {
        id: `msg-${Date.now()}`,
        role: "user" as const,
        content: text,
        timestamp: Date.now(),
      };
      addMessage(userMessage);
      setIsProcessing(true);
      setError(null);

      try {
        const result = await window.electronAPI.agent.prompt(
          sessionId,
          text,
        );
        if (!result.ok) {
          setError(result.error ?? "Failed to send message");
        }
        // NOTE: isProcessing is managed by IPC events (agent_start/agent_end).
        // Do NOT reset it here — the finally block would race the streaming events
        // and turn off the processing indicator while the agent is still running.
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to send message",
        );
      }
    },
    [sessionId, addMessage, setIsProcessing, setError],
  );

  const loadModels = useCallback(async () => {
    try {
      const result = await window.electronAPI.agent.getModels();
      if (result.ok && result.models) {
        setAvailableModels(result.models);
        if (result.models.length > 0 && !currentModelId) {
          setCurrentModelId(result.models[0].fullId);
        }
      }
    } catch {
      // Models not available yet, silently ignore
    }
  }, [setAvailableModels, setCurrentModelId, currentModelId]);

  const abort = useCallback(async () => {
    if (!sessionId) return;
    try {
      await window.electronAPI.agent.abort(sessionId);
    } finally {
      setIsProcessing(false);
    }
  }, [sessionId, setIsProcessing]);

  const setModel = useCallback(
    async (modelId: string) => {
      if (!sessionId) return;
      try {
        const result = await window.electronAPI.agent.setModel(
          sessionId,
          modelId,
        );
        if (result.ok) {
          setCurrentModelId(modelId);
        }
      } catch {
        // Model switch failed silently
      }
    },
    [sessionId, setCurrentModelId],
  );

  return {
    sessionId,
    isProcessing,
    messages,
    toolExecutions,
    availableModels,
    currentModelId,
    error,
    createSession,
    sendMessage,
    loadModels,
    abort,
    setCurrentModelId: setModel,
  };
}
