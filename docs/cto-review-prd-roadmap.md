# CTO Review: pi-desktop PRD & Product Roadmap

**Reviewer**: CTO (Paperclip Company)
**Date**: 2026-05-23
**Status**: Needs revisions (see findings below)

---

## 1. Executive Summary

The ARCHITECTURE.md doubles as the de facto PRD + architecture document. It is well-written, technically sound, and demonstrates strong Architecture-first thinking. The Phase 1 implementation (Core Agent Integration & Chat Interface) is largely complete with good separation of concerns, proper IPC security, and test coverage.

However, several gaps in the PRD/roadmap, implementation quality issues (13 failing tests, 5 type errors), and missing architectural decisions need to be addressed before proceeding to Phase 2.

---

## 2. PRD / ARCHITECTURE.md Review

### 2.1 Strengths

- **Technology choices are well-reasoned**: The Electro vs. Tauri analysis is correct — pi SDK is Node.js-native, making Electron the right call. The rejection of Tauri + sidecar is sound (Cost of complexity lens).
- **Security posture is solid**: Context isolation, IPC whitelist, no shell access from renderer, API key storage aligned with pi CLI.
- **Development principles** (design patterns first, zero tech debt, automated validation) set the right engineering culture.
- **Risk table** is honest and actionable, especially around pi SDK API volatility.

### 2.2 Gaps in the PRD

| # | Gap | Impact | Proposed Fix |
|---|-----|--------|------------|
| 1 | **No user personas or use cases** defined. Who is this for? Solo developers? Teams? What workflow does it enable that `pi` CLI doesn't? | Without user context, feature prioritization is guesswork. | Add a "Target Users" section with 1–2 personas (e.g., "Solo agent engineer" and "Team member reviewing agent work"). |
| 2 | **No product roadmap document** — only a phase list in ARCHITECTURE.md. No dates, milestones, or success criteria for each phase. | No way to measure progress or make ship/no-ship decisions. | Create `ROADMAP.md` with phase dates, gate criteria, and post-MVP success metrics. |
| 3 | **No definition of "done" for MVP.** The Phase 1 checklist is exhaustive but has no quality gates. | Risk of shipping an MVP with broken tests. | Add MVP exit criteria: all tests passing, type-check clean, manual smoke test passes on macOS. |
| 4 | **No error/loading/empty state specifications** in the UI design. | The ChatView and SettingsDialog assume happy paths. Users will see broken states. | Add a state matrix for every primary view: loading, empty, error, populated. |
| 5 | **No startup performance budget.** Electron apps are heavy. | Risk of poor first-impression UX on older hardware. | Define a startup time budget (e.g., < 2s to interactive on M1 Mac). |
| 6 | **No keyboard shortcut map.** | Power users will expect Cmd+K for quick open, Cmd+, for settings, etc. | Define `SHORTCUTS.md` with the full keybinding map. |
| 7 | **No telemetry/analytics plan.** | No way to know what users do, what breaks, what to improve. | Add opt-in telemetry for crash reporting + basic usage metrics. |
| 8 | **Missing "Not doing now" section.** | Stakeholders may assume features like "multi-workspace sync" or "agent marketplace" are planned. | Add an explicit out-of-scope section for v1. |

### 2.3 Architectural Concerns in the PRD

1. **Session tree API is undefined** — The `session:getSessionTree` IPC handler returns `null` with a TODO comment. The PRD describes "tree navigation" for the MVP but the IPC API surface is incomplete.

2. **Settings persistence is incomplete** — The ARCHITECTURE.md says "API key storage in `~/.pi/agent/auth.json`" but `SettingsService` is in-memory only with no persistence layer.

3. **No file attachment pipeline** — Drag/drop and image paste are listed as MVP features, but the `agent.prompt()` options include `images?: string[]` that is never wired up from the UI.

---

## 3. Implementation Quality Review

### 3.1 What's Done Well

- **Clean project structure** with clear separation: `src/main/`, `src/preload/`, `src/renderer/`.
- **Design patterns are followed**: Adapter (IPC handlers), Observer (SessionBridge), Strategy (ModelProvider), Flux (Zustand stores).
- **IPC security**: contextBridge + whitelist-only exposure. No `nodeIntegration`.
- **Testing infrastructure**: 8 test files, 86 tests, Vitest with jsdom, coverage config, mock utilities.
- **TypeScript strict mode** — no `any` abuse.
- **SessionBridge's event pipeline** correctly transforms SDK events into IPC messages.

### 3.2 Critical Issues

| # | Issue | File | Severity | Fix |
|---|-------|------|----------|-----|
| 1 | **Type error**: `Model` imported but not exported from pi SDK | `agent-manager.ts:10` | **BLOCKER** | Remove unused import |
| 2 | **Test failures**: 13/86 tests fail | Multiple test files | **HIGH** | Fix mock/handler resolution in `file-ipc.test.ts`, fix `undefined` vs `unknown` in `model-provider.test.ts` |
| 3 | **Undefined `fullId` prefix**: when `m.provider` is `undefined`, the code produces `"undefined:model-id"` not `"unknown:model-id"` | `model-provider.ts:36` | **MEDIUM** | Use `m.provider ?? "unknown"` consistently |
| 4 | **Session tree always null** | `session.ipc.ts:56` | **MEDIUM** | Implement proper tree extraction from pi SDK's SessionManager |
| 5 | **Default cwd is `/`** | `ChatView.tsx:12` | **HIGH** | Should use `process.cwd()` from main process or a file picker on first launch |
| 6 | **Settings not persisted** | `services/settings.ts` | **MEDIUM** | Add JSON file persistence to `~/.pi/pi-desktop/settings.json` |
| 7 | **No file attachment UI** | `InputArea.tsx` | **LOW** (Phase 2) | Add drag/drop + paste image handling |

### 3.3 Code Quality Observations

- **Good**: IPC handlers consistently return `{ ok: true/false, ... }` discriminated union — clean error handling pattern.
- **Good**: Zustand stores use immutable updates (spread + map/filter).
- **Good**: Vitest mock setup is proper (vi.mock at module top).
- **Needs improvement**: `SessionPanel`, `SessionTree`, `SessionSelector` are empty stubs with 8 lines each — Phase 2 work hasn't started.
- **Needs improvement**: `useSessions` hook catches errors silently — should surface them in the UI store.

---

## 4. Product Roadmap Assessment

The phase-based roadmap in ARCHITECTURE.md is reasonable but needs refinement:

### Phase 0 (Scaffolding) — DONE ✓
### Phase 1 (Core Agent Integration) — PARTIAL (~70%)
- Agent IPC: ✅ Complete
- Chat UI: ✅ Complete (basic)
- Session creation: ✅ Complete
- Model selection: ⚠️ UI exists in SettingsDialog but not in the main chat toolbar
- Settings (API keys, theme): ⚠️ Partially done — ApiKeys reads/writes but `SettingsService` doesn't persist
- Tests: ⚠️ 13 tests failing, 5 type errors

### Phase 2 (Session Management) — NOT STARTED
- Sidebar session tree: ❌ Stubs only
- Session list + search: ❌
- Fork/Clone: ❌
- Auto-save/restore: ❌

### Phase 3 (Polish & Advanced) — NOT STARTED
- Even ARCHITECTURE.md lists reasonable Phase 3 features

**Recommendation**: Do not start Phase 2 until Phase 1 is clean (tests passing, type errors fixed, SettingsService persisted).

---

## 5. Recommendations

### Immediate (before Phase 2 start)

1. **Fix all type errors and test failures** — This is a hard gate. The 13 failing tests and 5 TS errors signal that the test suite doesn't match the implementation. `file-ipc.test.ts` needs a different approach to handler extraction (the `vi.mock('electron')` approach breaks because `registerFileIpc` is called at import time of the production code).

2. **Finish Settings persistence** — Connect `SettingsService` to `~/.pi/pi-desktop/settings.json` so that theme/font/thinking level survive restarts.

3. **Add MVP exit criteria** to `ROADMAP.md` — written as objective gates, not wishes.

4. **Fix `ChatView` default cwd** — Pass it from main process via IPC or environment.

### Short-term (Phase 2)

5. **Implement SessionManager integration** — The `getSessionTree` handler needs to use pi SDK's SessionManager tree API.

6. **Add error state store** — A centralized `error-store.ts` that surfaces IPC errors to the UI.

### Medium-term (Phase 3)

7. **Add keyboard shortcuts** — Global shortcuts for common actions.

8. **Add telemetry (opt-in)** — Crash reporting at minimum.

---

## 6. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|-----------|
| pi SDK API changes | High | High | Pin `@mariozechner/pi-coding-agent` to a specific version; add integration CI test that creates a real session |
| Tests are fragile (mock-heavy) | Medium | Medium | Move key IPC tests to integration level with a real Electron runtime |
| Feature creep on Phase 2 | Medium | High | Explicitly define the Phase 2 scope boundary in ROADMAP.md |
| Electron bundle size | Low | Medium | Monitor `electron-builder` output; consider ASAR compression |

---

## 7. Decision Log

| Decision | Rationale |
|----------|-----------|
| Keep ARCHITECTURE.md as the single PRD+Architecture doc | Avoids duplication; it's already well-structured |
| Do NOT split into separate PRD/Architecture docs | The combined format works for a project this size |
| Hard gate: Phase 1 bugs fixed before Phase 2 | Technical debt is liability (Lens #2) |
| Simplify `file-ipc.test.ts` mocking strategy | Current approach is brittle; consider `registerFileIpc`-returning-handlers approach instead of module-level side effects |

---

## 8. Next Steps

1. CTO creates child issues for:
   - Fix Phase 1 type errors and failing tests
   - Implement Settings persistence
   - Fix default cwd in ChatView
2. After Phase 1 bugs are resolved → Create ROADMAP.md with Phase 2 scope
3. Start Phase 2: Session management (sidebar tree, session list, fork/clone)

---

*This review was conducted by the CTO. Architectural decisions follow the Architecture-first, Zero technical debt, and Quality without gatekeeping lenses.*
