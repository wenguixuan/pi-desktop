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

---

## ADR-007: Session Tree Virtual Scroll Rendering

### Context

The session tree (`SessionTree.tsx`) is currently a stub returning `null`. The IPC handler for `session:getSessionTree` now returns fully serialized tree data with entries (messages, branch points, model changes). The tree can grow deep for long sessions with many forking branches.

### Decision

Use `@tanstack/react-virtual` (already in dependencies — used by the Chat UI) for virtual scrolling of the session tree. Each `SerializedTreeNode` renders as a single row with:

- **Indentation** based on `parentId` chain depth (computed by traversing the tree into a flat list with depth metadata).
- **Expandable branches**: nodes with children render a collapse/expand toggle.
- **Entry icons**: differentiated by `type` (message, branch_summary, model_change, etc.).
- **Summary text**: the `summary` field (already computed on the main process side via `getEntrySummary()`).

```typescript
// Flatten tree into a virtual-scrollable list
interface FlatTreeItem {
  id: string;
  depth: number;
  summary: string;
  type: string;
  timestamp: string;
  hasChildren: boolean;
  isExpanded: boolean;
}
```

### Rationale

- **Performance**: Virtual scrolling prevents DOM bloat for sessions with hundreds of entries.
- **Consistency**: Same library as the message list — one virtual scroll pattern.
- **Simpler than canvas**: React-virtual's variable-height mode handles rich summary text without custom layout.

### Alternatives considered

- **Canvas-based tree** (e.g., react-arborist): more dependencies, overkill for linear tree + expand/contract.
- **Recursive component without virtual**: fine for small trees, but sessions can have 500+ entries.
- **Plain flat list without tree**: loses the branching structure that makes session trees useful.

### Consequences

- `SessionTree.tsx` will need a tree→flat-list transform with depth tracking.
- `isExpanded` state lives in the component (no store coupling).
- Tests must verify the flatten function, collapse/expand toggling, and icon rendering.

**Lenses**: Simplicity (#3), Incremental delivery (#7)

---

## ADR-008: File Attachment via Drag-and-Drop

### Context

The `InputArea` component accepts plain text only. The `file:readFile` and `file:readFileBase64` IPC handlers already exist in the preload. Users need to attach images and documents to agent prompts.

### Decision

Implement drag-and-drop and paste-based file attachment in `InputArea.tsx`:

1. **Drag-and-drop**: HTML5 `onDrop`/`onDragOver` handlers on the input container.
2. **Paste**: `onPaste` handler that extracts `DataTransfer.files` from clipboard.
3. **Previews**: Thumbnails for images, file icon + name for documents, shown above the input.
4. **Upload via IPC**: Read file content as base64 via `window.electronAPI.file.readFileBase64()`, attach as `{type: "image", source: {type: "base64", media_type: "…", data: "…"}}` in the agent message content block.

### File size limit

- Images: warn at >10MB, block at >20MB.
- Documents: warn at >5MB, block at >10MB.

### Rationale

- **Minimal new deps**: No file-upload library needed — native HTML5 APIs suffice.
- **Existing IPC**: The `file:readFileBase64` handler is already wired in the preload.
- **Agent API alignment**: pi SDK's agent prompt accepts `{type: "image", source: {type: "base64", …}}` natively.

### Consequences

- `InputArea` grows a `useFileUpload` hook managing file state (files, previews, removal).
- Image attachments are sent inline in the prompt message; document files are placed in the workspace and referenced by path.

**Lenses**: Cost of complexity (#3), Incremental delivery (#7)

---

## ADR-009: Centralized Error State Store

### Context

All IPC handlers return discriminated unions (`{ok: true, data}` or `{ok: false, error}`). The renderer currently handles errors ad-hoc per hook/component — some surfacing to the user, some silently caught. There is no global error notification system.

### Decision

Create an `error-store.ts` Zustand store that collects IPC errors and exposes them as a notification queue:

```typescript
interface ErrorEntry {
  id: string;
  source: string;        // e.g., "session:listSessions", "agent:prompt"
  message: string;
  timestamp: number;
  severity: "error" | "warning" | "info";
  dismissed: boolean;
}

interface ErrorState {
  errors: ErrorEntry[];
  addError: (entry: Omit<ErrorEntry, "id" | "timestamp" | "dismissed">) => void;
  dismissError: (id: string) => void;
  clearAll: () => void;
}
```

### Scoped error boundary

Add a React error boundary at the `App.tsx` level that catches render crashes and logs them to the error store.

### Toast notification component

Create a `Toast` component that renders the most recent non-dismissed `error`-severity entry. Auto-dismiss after 8 seconds for transient errors.

### Rationale

- **Centralized UX**: One place to see all failures (sidebar notification badge, toast popup).
- **Separation of concerns**: Hooks dispatch errors to the store instead of handling UI presentation themselves.
- **Observability**: The store can be extended to send errors to remote logging later.

### Consequences

- All hooks that call IPC should `addError()` on failure instead of `console.error`.
- Error boundary added as wrapper in App.tsx.
- Toast component renders conditionally in the layout.

**Lenses**: Observability (#6), Quality (#5)

---

## ADR-010: Keyboard Shortcut System

### Context

Power users need keyboard shortcuts for common actions. There is currently no shortcut system.

### Decision

Use `mousetrap` (lightweight, no React deps) for keyboard shortcut registration. Centralize all shortcuts in a `useKeyboardShortcuts` hook called from `App.tsx`:

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + K` | Focus input / new session |
| `Cmd/Ctrl + Shift + F` | Search sessions |
| `Cmd/Ctrl + ,` | Open settings |
| `Cmd/Ctrl + Enter` | Submit prompt (alternative to Enter) |
| `Escape` | Close settings / dismiss toast |
| `Cmd/Ctrl + Shift + N` | New chat session |
| `Cmd/Ctrl + [` | Back to previous session |
| `Cmd/Ctrl + ]` | Forward to next session |

### Rationale

- **Minimal dependency**: `mousetrap` is ~3KB, no React hooks needed.
- **Decoupled**: The hook is a side-effect that calls store actions — no component coupling.
- **Accessibility**: Shortcuts complement (not replace) keyboard navigation.

### Consequences

- Shortcuts are registered once in `useKeyboardShortcuts`, called from `App.tsx` `useEffect`.
- Conflict checking is manual (no shortcut registry yet).
- Shortcuts can be disabled via settings in Phase 3.

**Lenses**: Cost of complexity (#3), Quality (#5)

---

## Phase 2 Status

| Component | Status | Notes |
|-----------|--------|-------|
| Session Tree Virtual Scroll | 🔧 In Development | ADR-007 |
| File Attachment (drag/drop, paste) | 🔧 In Development | ADR-008 |
| Centralized Error Store + Toast | 🔧 In Development | ADR-009 |
| Keyboard Shortcut System | 🔧 In Development | ADR-010 |
| Session CRUD Context Menu | 🔧 In Development | Rename dialog, delete confirm, fork |
| E2E Smoke Tests | 🔧 In Development | Playwright-based electron smoke tests |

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
| Session sidebar | ⏳ Phase 2 | SessionTree virtual scroll |
| File attachment | ⏳ Phase 2 | Drag/drop + paste |
| E2E tests | ⏳ Phase 2 | Electron smoke tests |

**Tests**: 162 passing (Phase 1) → target: 180+ (Phase 2)
**TypeScript**: All 3 configs pass (main, preload, renderer)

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
