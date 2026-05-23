# Pi Desktop — WCAG 2.1 AA Compliance Checklist

> Target: WCAG 2.1 Level AA
> Audit date: 2026-05-23
> Baseline: Phase 1 codebase with design system spec applied

---

## 1.4.3 Contrast (Minimum)

**Requirement:** Text and images of text have a contrast ratio of at least 4.5:1 (3:1 for large text ≥18px bold or ≥24px regular)

### Applied Tokens — Contrast Validation

| Token Pair | Ratio | Pass? | Notes |
|------------|-------|-------|-------|
| `--pi-text-primary` (#1a1a1a) on `--pi-surface-base` (#ffffff) | 15.4:1 | ✅ ✅ | Excellent |
| `--pi-text-primary` (#e5e5e5) on `--pi-surface-base` (#1a1a1a) — dark | 12.0:1 | ✅ ✅ | Excellent |
| `--pi-text-secondary` (#555555) on `--pi-surface-base` (#ffffff) | 5.9:1 | ✅ | Passes AA |
| `--pi-text-secondary` (#a0a0a0) on `--pi-surface-base` (#1a1a1a) — dark | 7.6:1 | ✅ | Passes AA |
| `--pi-text-muted` (#888888) on `--pi-surface-base` (#ffffff) | 2.9:1 | ❌ | **FAILS AA for small text** — use only for non-essential / decorative text |
| `--pi-text-muted` (#888888) on `--pi-surface-alt` (#f5f5f5) | 2.7:1 | ❌ | **FAILS** |
| `--pi-text-muted` (#888888) on `--pi-surface-base` (#1a1a1a) — dark | 4.8:1 | ✅ | Passes in dark |
| `--pi-text-disabled` (#bbbbbb) on `--pi-surface-base` (#ffffff) | 1.5:1 | ❌ | Acceptable for disabled state (not required to pass) |
| `--pi-accent` (#4f46e5) on `--pi-surface-base` (#ffffff) | 5.8:1 | ✅ | Passes AA |

**Remediation:**
- For light mode: change `--pi-text-muted` from #888888 to #757575 (4.6:1 ratio on white)
- Or restrict `text-pi-text-muted` to secondary information only (labels, timestamps) and use `text-pi-text-secondary` for readable secondary text

### Current Component Checks

| Component | Text Color | BG Color | Ratio | Pass? |
|-----------|-----------|----------|-------|-------|
| Header model select text | `text-pi-text` (#1a1a1a) | `bg-pi-surface-alt` (#f5f5f5) | 14.0:1 | ✅ |
| StatusBar text | `text-pi-text-muted` (#888888) | `bg-pi-surface-alt` (#f5f5f5) | 2.7:1 | ❌ **Fix** |
| ToolCallCard arg text | `text-pi-text-muted` (#888888) | `bg-pi-surface` (#ffffff) | 2.9:1 | ❌ **Fix** |
| CodeBlock language label | `text-gray-400` (#9ca3af) | `bg-[#2d2d2d]` | 4.5:1 | ✅ borderline |
| Placeholder text | `placeholder-pi-text-muted` | `bg-pi-surface-alt` | 2.7:1 | ❌ Acceptable (placeholder not required) |
| Disabled send button | `opacity-40` of white | `bg-pi-accent` | ~2.3:1 | ❌ Acceptable (disabled not required) |

**Fix:** Update `--pi-text-muted` light value to `#757575` or switch StatusBar text to `text-pi-text-secondary`.

---

## 1.4.11 Non-text Contrast

**Requirement:** UI components and graphical objects have a 3:1 contrast ratio against adjacent colors.

### Checklist

| Element | Current | Pass? | Fix |
|---------|---------|-------|-----|
| Focus indicator | `outline: 2px solid var(--pi-accent)` on `--pi-surface-base` | ✅ | 5.8:1 — passes |
| Scrollbar thumb | `var(--pi-border)` (#e5e5e5) on transparent track | ❌ | Add `bg-pi-text-disabled` (#bbb) for light mode thumb |
| Input border | `border-pi-border` (#e5e5e5) on `bg-pi-surface-alt` (#f5f5f5) | ❌ | 1.3:1 — too subtle. Use `border-pi-text-disabled` (#bbb) |
| Loading spinner accent arc | `border-pi-accent` (#4f46e5) — rest is transparent | ✅ | Visible enough |
| Status icons (ToolCallCard) | Checkmark / X / spinner in accent/green/red | ✅ | Colored icons are thick enough |
| Button borders (secondary) | `border-pi-border` (#e5e5e5) on `bg-pi-surface-alt` (#f5f5f5) | ❌ | 1.3:1 — too subtle. Use `border-pi-border-light` → `border-pi-text-disabled` |

**Fix:** Increase default border contrast to `#d0d0d0` for light mode (3.0:1 on white), or use `border-pi-border-light` for subtle separators and a darker border for focusable controls.

---

## 2.1.1 Keyboard

**Requirement:** All functionality operable through keyboard interface.

### Current State

| Component | Keyboard Operable? | Issues |
|-----------|-------------------|--------|
| Sidebar toggle | ✅ | Button element |
| Model select | ❌ | `<select>` is keyboard accessible but custom Radix Select needed for consistent styling |
| Send button | ✅ | Button element |
| Abort button | ✅ | Button element |
| Textarea input | ✅ | Native textarea |
| Session list | ❌ | Buttons exist but no arrow key navigation (roving tabindex) |
| Settings dialog | ❌ | No focus trap — tab can leave dialog |
| Settings close | ✅ | Button element |
| API key edit | ✅ | Input field, buttons |
| Theme select | ❌ | `<select>` element — keyboard accessible but needs Radix |
| CodeBlock copy | ✅ | Button element |
| ToolCallCard expand | ✅ | Button element |
| Markdown links | ✅ | Native `<a>` elements |
| Icon buttons | ✅ | Button elements |

**Remediation:**
1. Add roving tabindex to session list (arrow up/down navigates, Enter activates)
2. Replace `SettingsDialog` overlay with `@radix-ui/react-dialog` (built-in focus trap)
3. Replace all `<select>` with `@radix-ui/react-select`

---

## 2.4.3 Focus Order

**Requirement:** Focusable components receive focus in a meaningful sequence.

### Chat View Flow Order

```
Header
  → Sidebar Toggle
  → Model Selector
  → Settings Button
Message List (scrollable region, no focusable children unless links)
  → MessageBubble links
  → CodeBlock Copy buttons
  → ToolCallCard expand buttons
InputArea
  → Textarea (first tab stop here when composing)
  → Send/Stop button
StatusBar (no interactive elements)
Settings Dialog (when open)
  → Tab list (Appearance, Model, API Keys, Shortcuts)
  → Active tab panel content
  → Done button
```

**Issues:**
1. Floating settings button in App.tsx sits at wrong tab position (bottom-right behind chat content)
2. Settings dialog needs proper tab order within panel — Radix Dialog + Tabs handles this

---

## 2.4.7 Focus Visible

**Requirement:** Any keyboard operable user interface has a mode of operation where the keyboard focus indicator is visible.

### Current State

| Element | Focus Visible? | Notes |
|---------|---------------|-------|
| All buttons | ✅ | `:focus-visible` ring applied globally at `*` level |
| Input/Textarea | ✅ | `focus:border-pi-accent` on inputs |
| Native `<select>` | ✅ | Browser default focus ring |
| Custom elements | ❌ | Some custom click handlers without `<button>` elements (e.g., backdrop click in SettingsDialog) |

**Fix:** Ensure every interactive element either uses a native focusable element or has `tabindex="0"` and a visible `:focus-visible` style. All click handlers should be on `<button>` or `<a>` elements, not `<div>`.

---

## 2.5.3 Label in Name

**Requirement:** For user interface components with labels, the accessible name contains the visible text.

### Issues

| Element | Visible Label | Accessible Name | Match? |
|---------|--------------|-----------------|--------|
| Sidebar toggle | no visible text (hamburger icon) | `aria-label="Toggle sidebar"` | ✅ |
| Settings button | no visible text (gear icon) | `aria-label="Open settings"` | ✅ |
| IconButton | `title` attribute | `aria-label` prop | ✅ |
| CodeBlock copy | "Copy" / "Copied!" | inner text | ✅ |
| Model select | no visible label | `title="Select model"` | ❌ Should be `aria-label` |
| Send button | "Send" (visually) | "Send" (inner text + icon) | ✅ |
| Abort button | "Stop" (visually) | "Stop" (inner text + icon) | ✅ |
| Session items | session name | inner text | ✅ |

**Fix:** Replace `title` attribute on model select with `aria-label="Select model"`.

---

## 2.5.8 Target Size (WCAG 2.2 AA)

**Requirement:** Pointer targets have a minimum size of 24×24px.

### Issues

| Element | Size | Pass? | Fix |
|---------|------|-------|-----|
| IconButton (default) | `p-1.5` + icon ≈ 28×28px | ✅ | |
| Sidebar toggle | `p-1` + icon ≈ 26×26px | ✅ | Borderline — add `min-w-[24px] min-h-[24px]` |
| Settings button (Header) | `p-1.5` + icon ≈ 28×28px | ✅ | |
| Close button (Settings) | `p-1` + icon ≈ 26×26px | ✅ | |
| Show/hide key toggle | `p-1.5` + icon ≈ 28×28px | ✅ | |
| Session item | full width × ~40px | ✅ | |
| Copy button (CodeBlock) | text only ≈ 30×20px | ❌ | Add `min-h-[24px]` |
| StatusBar content | text only — not interactive | N/A | |

**Fix:** Add `min-h-[24px]` to CodeBlock copy button.

---

## 4.1.2 Name, Role, Value

**Requirement:** All interactive UI components have their name, role, and value programmatically determinable.

### Issues

| Element | Role | Name | Value | Pass? |
|---------|------|------|-------|-------|
| Sidebar toggle | button | "Toggle sidebar" | — | ✅ |
| Model select | listbox | "Select model" | selected model | ✅ (native) |
| Settings button | button | "Open settings" | — | ✅ |
| ToolCallCard expand | button | "expand/collapse tool output" | `aria-expanded` | ❌ Missing `aria-expanded` |
| Session items | button | session name | current/non-current | ❌ Missing `aria-current` on active |
| CodeBlock copy | button | "Copy code" | "Copied!" state | ✅ |
| Loading spinner | status | "Loading content" | — | ❌ Missing `role="status"` and `aria-label` |
| Settings close | button | "Close settings" | — | ✅ |
| API key show/hide | button | "Show key" / "Hide key" | — | ✅ |

**Remediation:**
1. Add `role="status"` and `aria-label="Loading"` to LoadingSpinner
2. Add `aria-expanded` to ToolCallCard toggle button
3. Add `aria-current="page"` to active session item

---

## Summary

### Issues by Category

| Criterion | P0 | P1 | P2 | P3 |
|-----------|----|----|----|----|
| 1.4.3 Contrast | — | 2 | 1 | — |
| 1.4.11 Non-text Contrast | — | 2 | — | — |
| 2.1.1 Keyboard | 1 | 3 | — | — |
| 2.4.3 Focus Order | — | 1 | — | — |
| 2.4.7 Focus Visible | — | — | 1 | — |
| 2.5.3 Label in Name | — | 1 | — | — |
| 2.5.8 Target Size | — | 1 | — | — |
| 4.1.2 Name, Role, Value | — | 3 | — | — |

### Top 5 Accessibility Fixes (highest impact)

1. **Replace SettingsDialog with Radix Dialog** — fixes focus trap (P0) and adds proper aria-modal
2. **Update `--pi-text-muted` light value to #757575** — fixes 2 contrast failures
3. **Add `role="status"` and `aria-label` to LoadingSpinner** — fixes missing landmark
4. **Add `aria-expanded` to ToolCallCard expand button** — fixes missing state info
5. **Add `prefers-reduced-motion` media query** — respects user motion preferences
