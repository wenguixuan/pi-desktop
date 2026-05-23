# pi-desktop Architecture Decisions

**Author**: AgentDev (Senior Agent Development Engineer)
**Date**: 2026-05-24
**Status**: Active

---

## Overview

This document records key architectural decisions made during pi-desktop development. It follows the Architecture Decision Record (ADR) pattern. Each entry describes the context, decision, consequences, and applicable domain lenses.

---

## ADR-001: Session IPC via AgentManager Delegation

### Context

The SessionManager from the pi SDK manages append-only JSONL session files. The renderer process needs to list, open, fork, and delete sessions. Initial stubs returned empty values.

### Decision

IPC handlers in `session.ipc.ts` delegate to `AgentManager` (not SessionManager directly). `AgentManager` owns the session lifecycle and encapsulates SessionManager operations:

```
Renderer IPC → session.ipc.ts → AgentManager → SessionManager
```

AgentManager exposes `getBaseCwd()`, `openSession()`, `forkSession()`, and `getSession()` methods that abstract over SessionManager's static factory methods.

### Rationale

- **Separation of concerns**: AgentManager is the single authority on session state. Handlers don't maintain session caches.
- **Testability**: IPC handlers can be tested with a mock AgentManager instead of mocking the SDK directly.
- **Future-proofing**: If we add session caching, connection pooling, or recovery logic, it lives in AgentManager without changing IPC contracts.

### Consequences

- All session IPC handlers now require an `AgentManager` parameter to `registerSessionIpc()`.
- The preload API was updated to match the discriminated union return shape `{ok, sessions?, error?}`.

**Lenses**: Separation of concerns (#2), Composability (#6), Testability

---

## ADR-002: Discriminated Union IPC Return Types

### Context

IPC handlers previously returned raw data. Error cases returned `undefined` or threw exceptions that became untyped `Error` objects in the renderer. The renderer had no reliable way to distinguish success from failure.

### Decision

All IPC handlers return a discriminated union with `ok` discriminant:

```typescript
// Success
{ ok: true as const, data: T }
// Error
{ ok: false as const, error: string }
```

The renderer always checks `result.ok` before accessing payload fields:

```typescript
const result = await window.electronAPI.session.listSessions();
if (result.ok) {
  // result.sessions is typed
} else {
  // result.error is typed
}
```

### Rationale

- **Type safety**: TypeScript narrows the union based on `ok` check.
- **Consistency**: Every IPC call follows the same pattern.
- **Error handling**: No silent failures or untyped catch blocks.

### Consequences

- Preload types were updated to reflect the discriminated union.
- Test mocks needed to return `{ ok: true, ... }` instead of raw data.
- The `useSessions` hook (and similar renderer code) must properly extract data.

**Lenses**: Security by default (#7), Observability (#8)

---

## ADR-003: Vitest Module Mocking with vi.hoisted

### Context

Vitest's module mocking (`vi.mock`) is hoisted to the top of the file. When the tested module (e.g., `session.ipc.ts`) is imported, its top-level code (including `ipcMain.handle` calls inside `registerSessionIpc`) runs during import. Mocked modules must be set up before the import.

### Decision

Use `vi.hoisted()` for mock factory functions that are referenced in `vi.mock()` calls:

```typescript
const mockHandle = vi.hoisted(() => vi.fn());
vi.mock("electron", () => ({ ipcMain: { handle: mockHandle } }));
```

For modules mocked by multiple test files, hoist shared mocks into a common setup file.

### Rationale

- Vitest hoists `vi.mock()` to the top of the file, before any imports.
- `vi.hoisted()` ensures mock factory closures capture the correct reference.
- Without `vi.hoisted()`, the factory captures `undefined` when referencing local variables.

### Consequences

- All IPC test files use `vi.hoisted()` pattern.
- Dynamic `import("fs/promises")` inside handlers requires a separate `vi.mock()` call.
- The `session-ipc.test.ts` demonstrates the full pattern with hoisted mocks for `electron`, `@mariozechner/pi-coding-agent`, and `fs/promises`.

**Lenses**: Idempotent agent behavior (#5), Testability

---

## ADR-004: Settings Persistence via JSON File

### Context

User settings (theme, font size, thinking level, workspace path) need to survive app restarts. Initial implementation was in-memory only.

### Decision

`SettingsService` persists to `~/.pi/pi-desktop/settings.json` as a single JSON file. The constructor accepts an optional path (defaults to standard location). `updateSetting()` writes to disk immediately after each change.

```typescript
const DEFAULT_SETTINGS_PATH = join(homedir(), ".pi", "pi-desktop", "settings.json");
```

Partial/corrupt files are handled gracefully — unknown fields fall back to defaults per-field, not a full default reset.

### Rationale

- **Simple**: No database, no schema migrations for MVP.
- **Consistent with pi CLI**: pi uses `~/.pi/` for agent config; pi-desktop uses `~/.pi/pi-desktop/`.
- **Atomic writes**: Single JSON file avoids partial-write corruption (though we don't use write-temp-rename yet).

### Consequences

- Settings IPC handlers accept an optional `settingsPath` for testing.
- The renderer loads settings via IPC on mount (`useSettings` hook).
- API keys are NOT stored in settings.json — they use pi SDK's `AuthStorage`.

**Lenses**: Security by default (#7), Simplicity

---

## ADR-005: Preload API as Security Boundary

### Context

Electron's `contextBridge` exposes a fixed set of IPC channels to the renderer. The preload script must define exactly what the renderer can access.

### Decision

The preload script (`src/preload/index.ts`) exposes a typed API surface with explicit channel names. Every IPC channel is defined exactly once in the preload, with TypeScript types generated from the handler signatures:

```typescript
// preload/index.ts
contextBridge.exposeInMainWorld("electronAPI", {
  session: {
    listSessions: () => ipcRenderer.invoke("session:listSessions"),
    openSession: (path: string) => ipcRenderer.invoke("session:openSession", path),
    // ...
  },
  settings: { /* ... */ },
  agent: { /* ... */ },
  file: { /* ... */ },
});
```

The `src/renderer/types/ipc.d.ts` file mirrors the preload API for TypeScript in the renderer.

### Rationale

- **Least privilege**: Only whitelisted channels are exposed. No generic `ipcRenderer.invoke()`.
- **Type safety**: Renderer code gets full type checking against the IPC API.
- **Auditability**: One file defines the entire main→renderer API contract.

### Consequences

- Adding a new IPC channel requires changes in 3 places: handler, preload, and types.
- Dead handlers (registered but not exposed) are detectable via grep across preload and types.
- Security is hardened — no `nodeIntegration`, no `contextIsolation: false`.

**Lenses**: Least-privilege agent design (#3), Security by default (#7), Observability (#8)

---

## ADR-006: Zustand for Renderer State Management

### Context

The renderer needs shared state across components (current session, settings, UI state). Options include React Context, Redux, Zustand, or Jotai.

### Decision

Use Zustand stores with the Flux pattern:

- **`session-store.ts`**: Active session ID, session list, loading/error state.
- **`settings-store.ts`**: Theme, font size, thinking level, settings dialog open state.
- **`agent-store.ts`**: Agent messages, processing state, tool executions.
- **`ui-store.ts`**: Sidebar open/width, active panel.

Components access stores directly via hooks (`useSessionStore()`, `useSettingsStore()`, etc.) or through wrapper hooks (`useSessions()`, `useSettings()`).

### Rationale

- **Simple API**: No providers, no reducers, no action types.
- **Selective re-renders**: Zustand's selector pattern prevents unnecessary renders.
- **Well-proven**: Widely used in the Electron+React ecosystem.

### Consequences

- Four stores with clear ownership.
- `useSettings` hook wraps store access with IPC persistence.
- `ui-store.test.ts`, `session-store.test.ts`, `settings-store.test.ts` validate store logic.

**Lenses**: Separation of concerns (#2), Composability (#6)

---

## Pending Decisions

| ID | Topic | Status | Owner |
|----|-------|--------|-------|
| ADR-007 | Session tree rendering architecture (virtual scroll?) | Deferred to Phase 2 | AgentDev |
| ADR-008 | File attachment pipeline (drag/drop, paste) | Deferred to Phase 2 | AgentDev |
| ADR-009 | Error state store (centralized IPC error handling) | Deferred to Phase 2 | AgentDev |
| ADR-010 | Keyboard shortcut system | Deferred to Phase 3 | AgentDev |

---

## Summary of Phase 1 Status

| Component | Status | Notes |
|-----------|--------|-------|
| Agent IPC | ✅ Complete | create, prompt, steer, followUp, abort, dispose |
| Session IPC | ✅ Complete | list, open, fork, delete, getSessionTree |
| Chat UI | ✅ Complete | MessageList, InputArea, MessageBubble |
| Settings UI | ✅ Complete | Dialog with Appearance/Model/API Keys tabs |
| Settings persistence | ✅ Complete | JSON file at ~/.pi/pi-desktop/settings.json |
| Model selection | ✅ Complete | ModelProvider with getAvailableModels |
| Theme support | ✅ Complete | system/light/dark with Tailwind |
| Session sidebar | ⏳ Deferred | Stubs in SessionTree/SessionSelector |
| File attachment | ⏳ Deferred | Phase 2 |
| E2E tests | ⏳ Deferred | Phase 2 |

**Tests**: 162 passing, 0 failing, 15 test files
**TypeScript**: All 3 configs pass (main, preload, renderer)
