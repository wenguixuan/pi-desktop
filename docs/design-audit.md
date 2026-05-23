# Pi Desktop — Design Audit Report

> Audit date: 2026-05-23
> Auditor: CTO (Paperclip Company)
> Context: Phase 1 codebase, pre-design-system

---

## Priority Legend

| Priority | Meaning | Action |
|----------|---------|--------|
| **P0** | Accessibility failure blocking use | Must fix before next release |
| **P1** | Visual inconsistency / missing design | Fix in current iteration |
| **P2** | Enhancement / polish | Schedule for next iteration |
| **P3** | Future improvement | Track for later |

---

## 1. App.tsx — Root Layout

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 1.1 | Hardcoded gray colors in root layout | **P1** | `bg-gray-50 text-gray-900 dark:bg-gray-950 dark:text-gray-100` bypasses design system | Replace with `bg-pi-surface text-pi-text` — tailwind config maps these to design tokens |
| 1.2 | Floating settings button bottom-right | **P1** | Fixed bottom-right circle button (`h-10 w-10 bg-gray-800`) overlaps StatusBar and uses hardcoded colors | Move settings trigger to Header gear icon (already exists there); remove floating button |
| 1.3 | No focus ring on root | **P2** | App root has no `focus-visible` style propagation | Ensure `:focus-visible` cascade works through shadow DOM / Electron |
| 1.4 | Two settings triggers | **P2** | Settings can be opened from Header gear AND floating button — duplicate affordance | Keep only Header trigger; remove floating button (see 1.2) |

---

## 2. Header

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 2.1 | Native `<select>` for model switcher | **P1** | Uses `<select>` element with no accessible label, inconsistent styling | Replace with `@radix-ui/react-select` — styled trigger with icon |
| 2.2 | No ARIA role on model select | **P1** | `<select>` has `title` attribute but no `aria-label` | Add `aria-label="Select AI model"` |
| 2.3 | Drag region covers entire header | **P2** | `.drag-region` class on entire header — interactive elements inside need `.no-drag` | Already partially handled; verify all buttons have `.no-drag` |
| 2.4 | No visual active state on sidebar toggle | **P2** | Button has hover state but no active/pressed visual feedback | Add `active:scale-95` or `active:bg-pi-surface-hover` transition |

---

## 3. Sidebar

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 3.1 | No resize handle | **P2** | Width is fixed via `sidebarWidth` store; no drag handle | Add resize handle on right edge (future iteration) |
| 3.2 | No keyboard navigation in session list | **P1** | Session items are `<button>` elements but no arrow key navigation | Add `role="listbox"` and arrow key handlers, or use Radix collection |
| 3.3 | Empty state has no icon | **P3** | "No sessions yet" is text-only | Add a small empty-state icon (folder + plus) |

---

## 4. ChatView

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 4.1 | No scroll-to-bottom on new messages | **P1** | `MessageList` only auto-scrolls if "near bottom" — if user scrolled up they miss updates | Always auto-scroll during streaming; respect manual scroll position after streaming ends |
| 4.2 | Error banner uses hardcoded red-500 | **P2** | `bg-red-500/10 border-red-500/20 text-red-600` — should use semantic tokens | Replace with `bg-pi-error-bg border-pi-error/20 text-pi-error` |
| 4.3 | Welcome screen is minimal | **P2** | "Welcome to pi-desktop" with no branding or quick actions | Add "New Session" and "Open Session" action buttons, keyboard shortcut hints |
| 4.4 | No loading/skeleton state | **P1** | No skeleton during session creation / model loading | Add `SkeletonLoading` component with pulse animation |

---

## 5. MessageBubble

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 5.1 | User messages use accent bg with no contrast check | **P1** | `bg-pi-accent text-white` — verify indigo-600 on white text passes 3:1 contrast for large text | Already likely fine, but add `contrast-ratio` check to CI |
| 5.2 | No timestamp | **P2** | Messages have no timestamp shown | Add `text-pi-text-xs text-pi-text-disabled` timestamp at top/bottom of each bubble |
| 5.3 | No role label | **P2** | No "You" / "Assistant" label on messages | Add subtle role label above bubble (e.g., "You" right-aligned, "Assistant" left-aligned) |
| 5.4 | "Thinking..." state is bare text | **P2** | A single `<div>` with pulsing dot and "Thinking..." | Use structured skeleton: 2-3 pulsing lines matching message body width |

---

## 6. InputArea

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 6.1 | No `aria-label` on textarea | **P1** | Textarea has `placeholder` but no `aria-label` | Add `aria-label="Chat message input"` |
| 6.2 | No character limit / rate limit feedback | **P3** | No indication of message length limits | Optional: add char counter when approaching limit |
| 6.3 | Send button disabled state uses only `opacity-40` | **P1** | `disabled:opacity-40` insufficient — also set `cursor-not-allowed` and `aria-disabled` | Add `cursor-not-allowed aria-disabled="true"` |
| 6.4 | No multi-line shortcut hint visible | **P3** | Shift+Enter hint only in placeholder text | Add subtle "⌘↵ to send · ⇧↵ for newline" under textarea |

---

## 7. CodeBlock

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 7.1 | Hardcoded dark background | **P1** | `bg-[#1e1e1e]` and toolbar `bg-[#2d2d2d]` — these don't change in light mode | Use semantic code block surface: `bg-pi-surface-alt` in light, `bg-[#1e1e1e]` in dark. Or always dark (terminal aesthetic) — but document the choice |
| 7.2 | Copy button text is small and low contrast | **P2** | `text-xs text-gray-400` on `bg-[#2d2d2d]` — may fail 3:1 contrast | Use `text-gray-300` minimum; add hover/focus ring |
| 7.3 | No language icon | **P3** | Language label is just text | Add small color dot per language family (e.g., blue for Python, yellow for JS) |
| 7.4 | No line numbers | **P3** | Long code blocks hard to reference | Add optional line numbers (toggle via settings) |
| 7.5 | No word-wrap toggle | **P3** | `overflow-x-auto` can hide long lines | Add horizontal scroll + optional word-wrap toggle |

---

## 8. ToolCallCard

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 8.1 | No keyboard expand/collapse | **P1** | Header is a `<button>` but no `aria-expanded` attribute | Add `aria-expanded={expanded}` and `aria-controls="output-{id}"` |
| 8.2 | Output area has no accessible identifier | **P1** | The expanded output `<pre>` has no `id` matching `aria-controls` | Add `id="tool-output-{exec.id}"` linked via `aria-controls` |
| 8.3 | Status icons lack accessible labels | **P1** | Inline SVGs with no `aria-label` or `role="img"` | Add `role="img" aria-label="Running"` etc. |
| 8.4 | Color-only status differentiation | **P2** | Only color distinguishes running/completed/failed — colorblind users can't tell | Add text label next to icon (e.g., "Running", "Done", "Failed") |
| 8.5 | Output max-height with no scroll indicator | **P2** | `max-h-48` with no gradient fade at bottom | Add CSS gradient overlay at bottom of collapsed output to indicate scrollability |

---

## 9. StatusBar

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 9.1 | "Processing" state uses pulse animation | **P2** | Has `animate-pulse` on a 8px dot — subtle but no text change | Add animated gradient bar across StatusBar during processing |
| 9.2 | No error state | **P1** | StatusBar shows nothing on error — errors only appear in ChatView banner | Add error icon + message in StatusBar muted style |
| 9.3 | Session count is static | **P3** | "N sessions" doesn't update live | Already reactive via Zustand — verify store updates work |

---

## 10. SessionPanel

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 10.1 | No keyboard navigation (listbox pattern) | **P1** | `<button>` items but no roving tabindex | Add `role="listbox"` with arrow key navigation |
| 10.2 | Active session indicator too subtle | **P2** | Active item just has `bg-pi-surface text-pi-text font-medium` — barely visible against alt bg | Add left border accent (`border-l-2 border-pi-accent`) |
| 10.3 | No session rename/delete actions | **P2** | Right-click or "..." menu missing | Add inline "..." button on hover/active, show dropdown menu |
| 10.4 | Loading state spinner is tiny | **P3** | `LoadingSpinner` centered with `py-8` — fine for now | Consider full-height skeleton |

---

## 11. SettingsDialog

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 11.1 | Not using Radix Dialog | **P1** | Custom overlay with `onClick` backdrop close — no focus trap, no Escape handler | Replace with `@radix-ui/react-dialog` for accessibility (focus trap, aria-modal, Escape) |
| 11.2 | No focus trap | **P0** | Clicking backdrop closes, but tabbing outside dialog is possible | Radix Dialog handles this |
| 11.3 | No `aria-modal="true"` | **P0** | Screen readers can access content behind dialog | Radix Dialog adds this automatically |
| 11.4 | Sections use hardcoded `<section>` with `<h3>` | **P2** | Fine semantically but no ARIA landmarks | Add `aria-labelledby` on sections with `id` on h3 |
| 11.5 | No keyboard shortcut for close | **P2** | Escape is handled by custom overlay onClose; no explicit listener | Radix Dialog provides built-in Escape close |
| 11.6 | Font size controls are basic | **P3** | A- / A+ buttons work but no preview | Add live preview area showing sample text at current font size |

---

## 12. ModelConfig

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 12.1 | Native `<select>` without Radix | **P1** | Same issue as Header model selector | Replace with `@radix-ui/react-select` |
| 12.2 | Empty state has no retry action | **P2** | "No models available" text with no trigger to reload | Add "Refresh models" button that calls `getModels()` again |
| 12.3 | Model info shows provider as text | **P3** | "name (provider)" in select options | Add provider icon/color badge beside model name |

---

## 13. ApiKeys

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 13.1 | No `aria-label` on show/hide toggle | **P1** | Toggle button has `aria-label` from state, but SVGs have no `role="img"` | Add `role="img"` to eye icon SVGs |
| 13.2 | Save/Cancel buttons use text-only | **P2** | No icons on action buttons | Minor — text is fine for accessibility |
| 13.3 | Remove key button uses color-only indicator | **P1** | `border-red-500/30 text-red-500` — color-only for "danger" semantics | Add icon (trash can) or prefix "Remove" with consistent pattern |
| 13.4 | Inline edit state lacks cancel on Escape | **P1** | Input auto-focuses but no Escape handler | Add `onKeyDown` handler: Escape cancels, Enter saves |
| 13.5 | No "key saved" confirmation | **P2** | After save, only the status badge changes with no toast | Add brief success feedback (inline green checkmark or toast) |

---

## 14. ThemeSelector

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 14.1 | Native `<select>` without Radix | **P1** | Replace with `@radix-ui/react-select` | Consistent select pattern |
| 14.2 | No live preview | **P2** | Theme change is instant but no preview card | Add mini preview showing light/dark color samples |
| 14.3 | "System" option doesn't show current state | **P2** | When "System" is selected, user doesn't know if they're in light or dark | Add helper text "(currently light/dark)" based on `matchMedia('prefers-color-scheme')` |

---

## 15. MarkdownRenderer

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 15.1 | Inline code uses hardcoded gray colors | **P1** | `bg-gray-100 dark:bg-gray-800` — bypasses token system | Replace with `bg-pi-surface-alt` |
| 15.2 | No `aria-label` on rendered content | **P2** | Markdown content role is native — screen readers get raw text | Add `role="region" aria-label="Assistant message"` |
| 15.3 | Images lack alt text enforcement | **P3** | `react-markdown` doesn't enforce `alt` on images | Add custom image component that warns on missing alt |

---

## 16. IconButton

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 16.1 | Uses `title` instead of proper tooltip | **P1** | `title` attr is not accessible on all devices | Use `@radix-ui/react-tooltip` wrapper for icon-only buttons |
| 16.2 | No `type="button"` default | **P2** | Button defaults to `type="submit"` inside forms | Add `type="button"` to prevent accidental form submission |
| 16.3 | Focus ring conflicts with custom BG | **P2** | Focus-visible ring may be clipped by rounded corners | Ensure `outline-offset` accounts for `rounded-md` |

---

## 17. LoadingSpinner

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 17.1 | No `aria-label` during loading | **P1** | Spinner has no `role="status"` or `aria-label="Loading"` | Add `role="status" aria-label="Loading"` |
| 17.2 | No reduced-motion support | **P1** | `animate-spin` has no `prefers-reduced-motion` fallback | Add CSS: `@media (prefers-reduced-motion) { .animate-spin { animation: none; } }` |
| 17.3 | Size is fixed | **P3** | Always 20px (`w-5 h-5`) | Accept `size` prop for sm/md/lg variants |

---

## 18. Cross-Cutting Issues

| # | Issue | Priority | Details | Fix Direction |
|---|-------|----------|---------|---------------|
| 18.1 | No transition on theme switch | **P1** | Dark/light switch is instant with no transition | Add `transition-colors duration-pi-normal` at the `:root`/`.dark` level |
| 18.2 | No `prefers-reduced-motion` support | **P1** | All animations (spin, pulse, transitions) run regardless | Add CSS media query: `@media (prefers-reduced-motion: reduce) { * { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; } }` |
| 18.3 | No font-size scaling | **P2** | FontSize setting in store not applied to CSS | Apply `font-size: var(--pi-font-size, 14px)` to `body` from settings store |
| 18.4 | No keyboard shortcut documentation | **P3** | No visible keyboard shortcut help | Add `?` button → shortcut cheat sheet overlay |

---

## Summary by Priority

| Priority | Count | Key Actions |
|----------|-------|-------------|
| **P0** | 3 | Focus trap (SettingsDialog), aria-modal, reduced-motion (loading) |
| **P1** | 17 | Radix Dialog/Select/Tooltip migrations, aria-labels, semantic tokens |
| **P2** | 12 | Animations, visual polish, keyboard nav, timestamps |
| **P3** | 7 | Nice-to-haves (line numbers, icons, char counter) |

---

## Quick-Win Fixes (do first)

1. Replace App.tsx `bg-gray-50` with `bg-pi-surface`
2. Install Radix UI packages
3. Replace SettingsDialog with Radix Dialog (fixes 3 P0 items at once)
4. Replace native `<select>` elements with Radix Select
5. Add missing `aria-label` attributes (P1 items in ApiKeys, CodeBlock, ToolCallCard)
6. Add `prefers-reduced-motion` media query
7. Add theme transition on `body`
