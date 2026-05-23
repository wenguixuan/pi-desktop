# Pi Desktop — MVP High-Fidelity Wireframes

> Status: Design specification (not implemented)
> Token system reference: [design-system.md](./design-system.md)
> Component tokens used: `--pi-*` CSS variables and `pi-*` Tailwind classes

---

## Flow 1: Chat Flow

### 1.1 Welcome / Empty State

```
┌──────────────────────────────────────────────────┐
│  [☰] pi-desktop          [claude-3.5] [⚙]      │ ← Header
├──────────────────────────────────────────────────┤
│                                                  │
│                    ┌──────┐                      │
│                    │  🎯  │                      │ ← Icon (128px)
│                    └──────┘                      │
│             Welcome to pi-desktop                 │ ← text-xl, font-semibold
│                                                   │
│     Your AI coding partner, powered by pi.        │ ← text-sm, text-pi-text-secondary
│                                                   │
│        [Start new conversation]                   │ ← bg-pi-accent, px-4 py-2, rounded-md
│                                                   │
│     ⌘N  New session  ·  ⌘,  Settings              │ ← text-xs, text-pi-text-muted
│                                                   │
│                    │                               │
│                    │ ← vertically centered          │
│                    │                               │
├──────────────────────────────────────────────────┤
│  ◉ Processing    Session active   3 sessions     │ ← StatusBar
└──────────────────────────────────────────────────┘
```

**Tokens used:**
- Header: `bg-pi-surface`, `border-b border-pi-border`
- Icon: `text-pi-accent` or custom SVG logo
- Welcome text: `text-pi-text`, `text-pi-lg`, `font-semibold`
- Subtitle: `text-pi-sm`, `text-pi-text-secondary`
- CTA button: `bg-pi-accent text-white hover:bg-pi-accent-hover`, `rounded-lg`, `px-6 py-2`
- Shortcuts: `text-pi-xs`, `text-pi-text-muted`
- StatusBar: `bg-pi-surface-alt`, `border-t border-pi-border`, `text-pi-xs text-pi-text-muted`

### 1.2 Active Chat (Mixed Messages)

```
┌──────────────────────────────────────────────────┐
│  [☰] pi-desktop              [claude-3.5] [⚙]   │
├──────────────────────────────────────────────────┤
│  ┌────────────────────────────────────────────┐  │
│  │  You                          12:30 PM     │  │ ← text-pi-xs text-pi-text-muted (timestamp)
│  │  ┌──────────────────────────────────────┐  │  │
│  │  │ Write a Python function to...       │  │  │ ← max-w-[80%], bg-pi-accent, text-white
│  │  └──────────────────────────────────────┘  │  │   rounded-lg px-4 py-2.5, right-aligned
│  │                                     →      │  │
│  │  Assistant                      12:30 PM   │  │
│  │  ┌──────────────────────────────────────┐  │  │
│  │  │ Here's a well-documented Python      │  │  │ ← bg-pi-surface-alt, border border-pi-border
│  │  │ function that...                     │  │  │   text-pi-text, left-aligned
│  │  │                                      │  │  │
│  │  │ ┌──────────────────────────────────┐ │  │  │
│  │  │ │ python  [Copy ──> Copied!]      │ │  │  │ ← CodeBlock: bg-pi-surface-alt light /
│  │  │ │ def fibonacci(n):               │ │  │  │   bg-[#1e1e1e] dark, rounded-md
│  │  │ │     if n <= 1:                  │ │  │  │
│  │  │ │         return n                 │ │  │  │
│  │  │ │     return fibonacci(n-1) + ... │ │  │  │
│  │  │ └──────────────────────────────────┘ │  │  │
│  │  └──────────────────────────────────────┘  │  │
│  │                                            │  │
│  │  ┌─ Tool Call ──────────────────────────┐  │  │
│  │  │ ✅  bash  ls -la src/               │  │  │ ← ToolCallCard (completed)
│  │  │ │ total 24                           │  │  │
│  │  │ │ drwxr-xr-x   src/                 │  │  │
│  │  │ └────────────────────────────────┘   │  │  │
│  │  └──────────────────────────────────────┘  │  │
│  │                                            │  │
│  │  ┌─ Tool Call ──────────────────────────┐  │  │
│  │  │ ◉  bash  grep -r "TODO" src/        │  │  │ ← ToolCallCard (running, spinning)
│  │  │ │ Running...                          │  │  │
│  │  │ └────────────────────────────────┘   │  │  │
│  │  └──────────────────────────────────────┘  │  │
│  └────────────────────────────────────────────┘  │
│                                                  │
├──────────────────────────────────────────────────┤
│ ┌─────────────────────────────────┐              │
│ │ Type a message...              │ [Send] [●]  │ ← InputArea
│ └─────────────────────────────────┘              │
│  ⌘↵ send  ·  ⇧↵ new line                        │ ← text-pi-xs text-pi-text-muted
└──────────────────────────────────────────────────┘
```

**States:**
1. **User message**: Right-aligned, accent bg, white text, with timestamp and "You" label
2. **Assistant message**: Left-aligned, alt bg, border, markdown rendered, with timestamp and "Assistant" label
3. **Streaming message**: Pulse animation on last line; incrementally rendered markdown
4. **Tool call running**: Accent border, spinning icon, collapsible output
5. **Tool call completed**: Green border, check icon
6. **Tool call failed**: Red border, X icon, error output visible

### 1.3 Streaming Response Animation

```
Initial:         1 line:    2 lines:         Complete:
┌───────┐       ┌───────┐  ┌───────┐       ┌───────┐
│ ◉     │       │ █     │  │ █     │       │ Text  │
│ Think │       │ █     │  │ █     │       │ Text  │
│ ing…  │       │ ◼     │  │ █     │       │       │
└───────┘       └───────┘  │ ◼     │       │ Done  │
 0.5s pulse     (fade in)  └───────┘       └───────┘
```

**Implementation:**
- "Thinking..." → pulsing dot animation for 300-500ms
- First word appears → starts assembling message bubble
- Each subsequent chunk fades in (`animate-fadeIn` custom keyframe)
- Typing indicator (cursor blink) at end of incomplete text
- On completion: cursor removed, timestamp appears

---

## Flow 2: Session Management

### 2.1 Sidebar with Session Tree

```
┌──────────┬───────────────────────────────────────┐
│ Sessions  │                                       │
│ ────────  │          (main content)               │
│           │                                       │
│ 🔍 Search│  ← text-sm, bg-pi-surface-alt,        │
│           │     border, rounded-md                │
│           │                                       │
│ 📁 Today  │                                       │
│  ├─ 🔵 Fix login bug   ← active: border-l-2,    │
│  │        │    bg-pi-surface-hover               │
│  ├─ ⚪ Refactor auth   │                          │
│  │        │                                       │
│ 📁 Yesterday           │                          │
│  ├─ ⚪ Add tests       │                          │
│  │        │                                       │
│  ├─ ⚪ Setup CI        │                          │
│     │     │                                       │
│     └─ 🔄 Fork: Setup  │                          │
│          CI v2          │                          │ ← fork indicator
│           │             │                          │
│  [+] New Session       │                          │ ← button at bottom or in header
├──────────┴───────────────────────────────────────┤
│  ◉ Processing                                    │
└──────────────────────────────────────────────────┘
```

**Key elements:**
- **Search bar**: `border border-pi-border`, `bg-pi-surface-alt`, `rounded-md`, search icon left
- **Date grouping**: Section headers `text-pi-xs text-pi-text-muted uppercase tracking-wider`
- **Session item**: `text-pi-sm`, hover: `bg-pi-surface-hover`
- **Active indicator**: `border-l-2 border-pi-accent`, `bg-pi-surface`
- **Fork indicator**: Indented, icon showing fork (↪ or git-branch icon)
- **New session**: `text-pi-accent`, `[+]` icon prefix
- **Sidebar width**: Default 260px, resizable via drag handle

### 2.2 Session Context Menu

```
┌──────────┐
│ Rename   │  ← dropdown-menu item
│ Duplicate│
│ Fork     │
│ ──────── │  ← separator
│ Delete   │  ← text-pi-error
└──────────┘
```

- Trigger: Right-click on session item OR "..." button on hover
- Using `@radix-ui/react-dropdown-menu`
- "Delete" item: red text, shows confirmation dialog before deleting

### 2.3 Fork Visualization

```
Original Session:
   m1 ── m2 ── m3 ── m4 ── m5
                      │
                      └── Fork @ m4
                           m4 ── m6 ── m7
```

In the UI:
- Forked sessions appear as children of the fork point message in the tree
- Indented with branch icon (git-branch)
- Active fork is highlighted
- User can switch between forks via tree navigation

---

## Flow 3: Settings

### 3.1 Settings Dialog Layout

```
┌──────────────────────────────────────────────────┐
│ Settings                                      [✕] │ ← Radix Dialog, max-w-lg, rounded-xl
├────────────┬─────────────────────────────────────┤
│            │                                     │
│ Apperance  │  Theme: [System ▾]                  │ ← Radix Tabs vertical layout
│ Model      │  Font Size: [A-] 14 [A+]            │
│ API Keys   │  ┌─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐   │
│ Shortcuts  │  │  Sample text at current      │   │ ← font-size preview
│            │  │  font size for preview        │   │
│            │  └─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘   │
│            │                                     │
│            │──────────────────────────────────── │
│            │  Model: [claude-3.5-sonnet ▾]       │ ← Radix Select
│            │  Thinking: [Medium ▾]               │
│            │                                     │
│            │──────────────────────────────────── │
│            │  API Keys                            │
│            │  ┌─ Anthropic ───── Configured ──┐ │ │
│            │  │  Env: ANTHROPIC_API_KEY       │ │ │
│            │  │  [Change] [Remove] [Get key ↗]│ │ │
│            │  └───────────────────────────────┘ │ │
│            │  ┌─ OpenAI ──────── Not set ────┐ │ │
│            │  │  Env: OPENAI_API_KEY         │ │ │
│            │  │  [Set Key]        [Get key ↗]│ │ │
│            │  └───────────────────────────────┘ │ │
│            │                                     │
│            │──────────────────────────────────── │
│            │  Keyboard Shortcuts                  │
│            │  ⌘N  New session                    │ │
│            │  ⌘W  Close session                  │ │
│            │  ⌘,  Open settings                  │ │
│            │                                     │
│            │              [Done]                  │ ← bg-pi-accent, right-aligned
├────────────┴─────────────────────────────────────┤
└──────────────────────────────────────────────────┘
```

### 3.2 Radix Tabs Sidebar Navigation

The left sidebar in Settings uses `@radix-ui/react-tabs` in vertical orientation:
- Tab triggers: `flex-col`, `items-start`, `w-36`
- Active tab: `bg-pi-surface-hover text-pi-text font-medium`, left border accent
- Inactive tab: `text-pi-text-muted hover:text-pi-text hover:bg-pi-surface-hover`

### 3.3 API Key Input States

**Not set:**
```
┌─ OpenAI ──────── Not set ────────┐
│  Env: OPENAI_API_KEY             │
│  [Set Key]              [Get key ↗]│
└───────────────────────────────────┘
```

**Editing:**
```
┌─ OpenAI ──────── Not set ────────┐
│  Env: OPENAI_API_KEY             │
│  ┌─────────────────────────┐ [👁]│ ← input type="password" or "text"
│  │ sk-...                  │    │
│  └─────────────────────────┘    │
│  [Save] [Cancel]                │
└───────────────────────────────────┘
```

**Configured:**
```
┌─ OpenAI ──────── ✅ Configured ──┐
│  Env: OPENAI_API_KEY             │
│  [Change] [Remove]    [Get key ↗]│
└───────────────────────────────────┘
```

### 3.4 Theme Selector with Preview

```
Theme: [System ▾]
┌──────────────────────────┐
│  ┌─────┐  ┌─────┐       │
│  │ ☀️  │  │ 🌙  │       │ ← light/dark mini preview cards
│  │Light│  │Dark │       │    48x48px, rounded-md, border
│  └─────┘  └─────┘       │    Light: white bg / dark: dark bg
│  Currently dark mode    │ ← helper text
└──────────────────────────┘
```

---

## Component ↔ Token Reference Table

| Component | Background | Text | Border | Radius | Shadow |
|-----------|-----------|------|--------|--------|--------|
| ChatView container | `bg-pi-surface` | `text-pi-text` | — | — | — |
| MessageBubble (user) | `bg-pi-accent` | `text-white` | — | `rounded-lg` | — |
| MessageBubble (assistant) | `bg-pi-surface-alt` | `text-pi-text` | `border border-pi-border` | `rounded-lg` | — |
| InputArea wrapper | `bg-pi-surface` | — | `border-t border-pi-border` | — | — |
| InputArea textarea | `bg-pi-surface-alt` | `text-pi-text` | `border border-pi-border` | `rounded-lg` | — |
| CodeBlock container | `bg-pi-surface-alt` | — | `border border-pi-border` | `rounded-md` | — |
| CodeBlock toolbar | `bg-pi-surface-hover` | `text-pi-text-muted` | `border-b border-pi-border` | — | — |
| ToolCallCard (running) | `bg-pi-accent/5` | — | `border-pi-accent/30` | `rounded-lg` | — |
| ToolCallCard (done) | `bg-pi-success-bg` | — | `border-pi-success/20` | `rounded-lg` | — |
| ToolCallCard (failed) | `bg-pi-error-bg` | — | `border-pi-error/20` | `rounded-lg` | — |
| Sidebar | `bg-pi-surface-alt` | — | `border-r border-pi-border` | — | — |
| Header | `bg-pi-surface` | `text-pi-text` | `border-b border-pi-border` | — | — |
| StatusBar | `bg-pi-surface-alt` | `text-pi-text-muted` | `border-t border-pi-border` | — | — |
| SettingsDialog | `bg-pi-surface` | `text-pi-text` | `border border-pi-border` | `rounded-xl` | `shadow-xl` |
| Settings Dialog overlay | `bg-pi-surface-overlay` | — | — | — | — |
| Button (primary) | `bg-pi-accent hover:bg-pi-accent-hover` | `text-white` | — | `rounded-md` | — |
| Button (secondary) | `bg-pi-surface-alt` | `text-pi-text` | `border border-pi-border` | `rounded-md` | — |
| Button (ghost) | transparent | `text-pi-text-muted` | — | `rounded-md` | — |
| Button (danger) | `bg-pi-error` | `text-white` | — | `rounded-md` | — |
| Select trigger | `bg-pi-surface-alt` | `text-pi-text` | `border border-pi-border` | `rounded-md` | — |
| Dropdown content | `bg-pi-surface` | `text-pi-text` | `border border-pi-border` | `rounded-lg` | `shadow-lg` |
| Tooltip content | `bg-gray-900 dark:bg-gray-100` | `text-white dark:text-gray-900` | — | `rounded` | `shadow-sm` |
| Input field | `bg-pi-surface-alt` | `text-pi-text` | `border border-pi-border` | `rounded-md` | — |
| Input focus | — | — | `border-pi-accent` + `ring-2 ring-pi-accent/20` | — | — |
| LoadingSpinner | — | `border-pi-accent border-t-transparent` | — | `rounded-full` | — |
| Divider | — | — | `border-pi-border/50` | — | — |
