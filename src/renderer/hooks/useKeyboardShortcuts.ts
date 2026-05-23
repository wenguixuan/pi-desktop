import { useEffect, useCallback, useRef } from "react";
import Mousetrap from "mousetrap";
import { useUiStore } from "../stores/ui-store";
import { useSettingsStore } from "../stores/settings-store";
import { useSessionStore } from "../stores/session-store";
import { useAgentStore } from "../stores/agent-store";

/**
 * useKeyboardShortcuts — centralized keyboard shortcut system.
 *
 * Registers all application-level shortcuts via Mousetrap on mount and
 * cleans up on unmount. Shortcuts are defined per ADR-010 and interact
 * with Zustand stores to trigger application actions.
 *
 * Architecture: The hook is called once from App.tsx. Individual shortcuts
 * are registered with Mousetrap.bind() and torn down on unmount.
 * This keeps shortcut logic in one place rather than scattered across components.
 */
export function useKeyboardShortcuts(): void {
  // Use refs for store accessors to avoid re-registering bindings on every render
  const inputFocusRequestRef = useRef(useUiStore.getState().requestInputFocus);
  const toggleSearchRef = useRef(useUiStore.getState().toggleSearchSessions);
  const setSearchSessionsRef = useRef(useUiStore.getState().setSearchSessions);
  const setSettingsOpenRef = useRef(
    useSettingsStore.getState().setIsSettingsOpen,
  );
  const isSettingsOpenRef = useRef(false);
  const isSearchingRef = useRef(false);

  // Keep refs in sync with latest store values
  useEffect(() => {
    const unsubUi = useUiStore.subscribe((state) => {
      inputFocusRequestRef.current = state.requestInputFocus;
      toggleSearchRef.current = state.toggleSearchSessions;
      setSearchSessionsRef.current = state.setSearchSessions;
      isSearchingRef.current = state.isSearchingSessions;
    });
    const unsubSettings = useSettingsStore.subscribe((state) => {
      setSettingsOpenRef.current = state.setIsSettingsOpen;
      isSettingsOpenRef.current = state.isSettingsOpen;
    });
    return () => {
      unsubUi();
      unsubSettings();
    };
  }, []);

  const handleFocusInput = useCallback(() => {
    inputFocusRequestRef.current();
  }, []);

  const handleToggleSearch = useCallback(() => {
    toggleSearchRef.current();
  }, []);

  const handleOpenSettings = useCallback(() => {
    setSettingsOpenRef.current(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    if (isSettingsOpenRef.current) {
      setSettingsOpenRef.current(false);
      return true; // consumed
    }
    if (isSearchingRef.current) {
      setSearchSessionsRef.current(false);
      return true; // consumed
    }
    return false;
  }, []);

  const handleNewSession = useCallback(async () => {
    try {
      const cwdResult = await window.electronAPI.agent.getBaseCwd();
      if (cwdResult.ok && cwdResult.cwd) {
        const result = await window.electronAPI.agent.createSession({
          cwd: cwdResult.cwd,
        });
        if (result.ok && result.sessionId) {
          useAgentStore.getState().reset();
          useAgentStore.getState().setSessionId(result.sessionId);
          useSessionStore.getState().setActiveSessionId(result.sessionId);
          // Refresh session list
          const sessionsResult =
            await window.electronAPI.session.listSessions();
          if (sessionsResult.ok && sessionsResult.sessions) {
            useSessionStore.getState().setSessions(sessionsResult.sessions);
          }
        }
      }
    } catch {
      // New session creation failed silently
    }
  }, []);

  const handleNavigateBack = useCallback(() => {
    const { sessions, activeSessionId } = useSessionStore.getState();
    if (sessions.length === 0 || !activeSessionId) return;
    const idx = sessions.findIndex((s) => s.id === activeSessionId);
    if (idx > 0) {
      const prev = sessions[idx - 1];
      if (prev) {
        useSessionStore.getState().setActiveSessionId(prev.id);
      }
    }
  }, []);

  const handleNavigateForward = useCallback(() => {
    const { sessions, activeSessionId } = useSessionStore.getState();
    if (sessions.length === 0 || !activeSessionId) return;
    const idx = sessions.findIndex((s) => s.id === activeSessionId);
    if (idx >= 0 && idx < sessions.length - 1) {
      const next = sessions[idx + 1];
      if (next) {
        useSessionStore.getState().setActiveSessionId(next.id);
      }
    }
  }, []);

  useEffect(() => {
    const mousetrap = new Mousetrap();

    // ── Register all shortcuts ──

    // Cmd/Ctrl + K: Focus the chat input
    mousetrap.bind(["mod+k"], () => {
      handleFocusInput();
      return false; // prevent default
    });

    // Cmd/Ctrl + Enter: Submit prompt (alternative to Enter)
    // Focuses the input if not already focused; if the textarea is already
    // focused, the local InputArea keydown handler catches this and submits.
    mousetrap.bind(["mod+enter"], () => {
      handleFocusInput();
      // Don't return false — let the event propagate to the textarea so its
      // local Cmd/Ctrl+Enter handler can submit the current text.
    });

    // Cmd/Ctrl + Shift + F: Toggle session search
    mousetrap.bind(["mod+shift+f"], () => {
      handleToggleSearch();
      return false;
    });

    // Cmd/Ctrl + ,: Open settings
    mousetrap.bind(["mod+,"], () => {
      handleOpenSettings();
      return false;
    });

    // Escape: Close settings or dismiss search
    mousetrap.bind(["esc"], () => {
      const consumed = handleCloseSettings();
      if (consumed) return false;
      return true; // let escape propagate
    });

    // Cmd/Ctrl + Shift + N: New chat session
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    mousetrap.bind(["mod+shift+n"], async () => {
      await handleNewSession();
      return false;
    });

    // Cmd/Ctrl + [: Previous session
    mousetrap.bind(["mod+["], () => {
      handleNavigateBack();
      return false;
    });

    // Cmd/Ctrl + ]: Next session
    mousetrap.bind(["mod+]"], () => {
      handleNavigateForward();
      return false;
    });

    // ── Cleanup on unmount ──
    return () => {
      mousetrap.reset();
    };
  }, [
    handleFocusInput,
    handleToggleSearch,
    handleOpenSettings,
    handleCloseSettings,
    handleNewSession,
    handleNavigateBack,
    handleNavigateForward,
  ]);
}
