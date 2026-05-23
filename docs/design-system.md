# Pi Desktop Design System

> Architecture spec: Tailwind CSS + Radix UI
> Target: WCAG 2.1 AA
> Base grid: 4px

---

## 1. Design Tokens

### 1.1 Color Palette

```css
/* ── globals.css tokens ── */

:root {
  /* Surface hierarchy */
  --pi-surface-base: #ffffff;
  --pi-surface-raised: #fafafa;
  --pi-surface-alt: #f5f5f5;
  --pi-surface-hover: #eeeeee;
  --pi-surface-overlay: rgba(0, 0, 0, 0.5);

  /* Text hierarchy */
  --pi-text-primary:   #1a1a1a;
  --pi-text-secondary: #555555;
  --pi-text-muted:     #888888;
  --pi-text-disabled:  #bbbbbb;
  --pi-text-inverse:   #ffffff;

  /* Accent */
  --pi-accent:          #4f46e5;  /* Indigo-600 */
  --pi-accent-hover:    #4338ca;  /* Indigo-700 */
  --pi-accent-subtle:   #eef2ff;  /* Indigo-50 */
  --pi-accent-soft:     #e0e7ff;  /* Indigo-100 */

  /* Semantic */
  --pi-success:        #16a34a;  /* Green-600 */
  --pi-success-bg:     #f0fdf4;  /* Green-50 */
  --pi-warning:        #d97706;  /* Amber-600 */
  --pi-warning-bg:     #fffbeb;  /* Amber-50 */
  --pi-error:          #dc2626;  /* Red-600 */
  --pi-error-bg:       #fef2f2;  /* Red-50 */
  --pi-info:           #2563eb;  /* Blue-600 */
  --pi-info-bg:        #eff6ff;  /* Blue-50 */

  /* Border */
  --pi-border:         #e5e5e5;
  --pi-border-light:   #f0f0f0;
  --pi-border-focus:   var(--pi-accent);

  /* Shadow */
  --pi-shadow-xs:  0 1px 2px rgba(0,0,0,0.05);
  --pi-shadow-sm:  0 1px 3px rgba(0,0,0,0.08), 0 1px 2px rgba(0,0,0,0.04);
  --pi-shadow-md:  0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.04);
  --pi-shadow-lg:  0 10px 15px rgba(0,0,0,0.08), 0 4px 6px rgba(0,0,0,0.03);
  --pi-shadow-xl:  0 20px 25px rgba(0,0,0,0.10), 0 8px 10px rgba(0,0,0,0.04);

  /* Animation */
  --pi-ease-default: cubic-bezier(0.4, 0, 0.2, 1);
  --pi-ease-enter:   cubic-bezier(0, 0, 0.2, 1);
  --pi-ease-exit:    cubic-bezier(0.4, 0, 1, 1);
  --pi-duration-fast:   150ms;
  --pi-duration-normal: 200ms;
  --pi-duration-slow:   300ms;
}

.dark {
  /* Surface hierarchy */
  --pi-surface-base:    #1a1a1a;
  --pi-surface-raised:  #222222;
  --pi-surface-alt:     #2a2a2a;
  --pi-surface-hover:   #333333;
  --pi-surface-overlay: rgba(0, 0, 0, 0.6);

  /* Text hierarchy */
  --pi-text-primary:   #e5e5e5;
  --pi-text-secondary: #a0a0a0;
  --pi-text-muted:     #888888;
  --pi-text-disabled:  #555555;
  --pi-text-inverse:   #1a1a1a;

  /* Accent */
  --pi-accent:          #6366f1;  /* Indigo-500 */
  --pi-accent-hover:    #818cf8;  /* Indigo-400 */
  --pi-accent-subtle:   #1e1b4b;  /* Indigo-950 */
  --pi-accent-soft:     #312e81;  /* Indigo-900 */

  /* Semantic */
  --pi-success:        #22c55e;  /* Green-500 */
  --pi-success-bg:     #052e16;  /* Green-950 */
  --pi-warning:        #f59e0b;  /* Amber-500 */
  --pi-warning-bg:     #451a03;  /* Amber-950 */
  --pi-error:          #ef4444;  /* Red-500 */
  --pi-error-bg:       #450a0a;  /* Red-950 */
  --pi-info:           #3b82f6;  /* Blue-500 */
  --pi-info-bg:        #172554;  /* Blue-950 */

  /* Border */
  --pi-border:         #333333;
  --pi-border-light:   #2a2a2a;
  --pi-border-focus:   var(--pi-accent);

  /* Shadow */
  --pi-shadow-xs: 0 1px 2px rgba(0,0,0,0.3);
  --pi-shadow-sm: 0 1px 3px rgba(0,0,0,0.35), 0 1px 2px rgba(0,0,0,0.25);
  --pi-shadow-md: 0 4px 6px rgba(0,0,0,0.3), 0 2px 4px rgba(0,0,0,0.2);
  --pi-shadow-lg: 0 10px 15px rgba(0,0,0,0.3), 0 4px 6px rgba(0,0,0,0.2);
  --pi-shadow-xl: 0 20px 25px rgba(0,0,0,0.35), 0 8px 10px rgba(0,0,0,0.2);
}
```

### 1.2 Typography Scale

| Token | Size | Weight | Line Height | Usage |
|-------|------|--------|-------------|-------|
| `--pi-text-xs` | 11px | 400 / 500 | 16px | Captions, timestamps |
| `--pi-text-sm` | 13px | 400 / 500 | 20px | Body, input text |
| `--pi-text-base` | 14px | 400 / 500 | 22px | Default body |
| `--pi-text-lg` | 16px | 500 / 600 | 24px | Section titles |
| `--pi-text-xl` | 20px | 600 | 28px | Page titles |
| `--pi-text-2xl` | 24px | 700 | 32px | Welcome/hero text |
| `--pi-font-mono` | `'SF Mono', 'Fira Code', 'Cascadia Code', monospace` | | | Inline code |
| `--pi-font-ui` | `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif` | | | UI text |

```css
:root {
  --pi-text-xs: 0.6875rem;
  --pi-text-sm: 0.8125rem;
  --pi-text-base: 0.875rem;
  --pi-text-lg: 1rem;
  --pi-text-xl: 1.25rem;
  --pi-text-2xl: 1.5rem;
  --pi-font-mono: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
  --pi-font-ui: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}
```

### 1.3 Spacing Scale (4px base)

| Token | Value | Token | Value |
|-------|-------|-------|-------|
| `--pi-space-0.5` | 2px | `--pi-space-6` | 24px |
| `--pi-space-1` | 4px | `--pi-space-8` | 32px |
| `--pi-space-1.5` | 6px | `--pi-space-10` | 40px |
| `--pi-space-2` | 8px | `--pi-space-12` | 48px |
| `--pi-space-3` | 12px | `--pi-space-16` | 64px |
| `--pi-space-4` | 16px | `--pi-space-20` | 80px |

### 1.4 Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--pi-radius-sm` | 4px | Inline code, badges, small indicators |
| `--pi-radius-md` | 6px | Inputs, buttons, cards |
| `--pi-radius-lg` | 8px | Message bubbles, dialogs |
| `--pi-radius-xl` | 12px | Large dialogs, modals |
| `--pi-radius-full` | 9999px | Avatars, pills, toggle handles |

### 1.5 Z-Index Scale

| Token | Value | Usage |
|-------|-------|-------|
| `--pi-z-base` | 0 | Default |
| `--pi-z-dropdown` | 50 | Dropdown menus, popovers |
| `--pi-z-sticky` | 100 | Sticky headers |
| `--pi-z-drawer` | 200 | Sidebar overlay |
| `--pi-z-modal` | 300 | Modal dialogs |
| `--pi-z-toast` | 400 | Toast notifications |
| `--pi-z-tooltip` | 500 | Tooltips |

---

## 2. Component Specs

### 2.1 Button (Base — replaced by Radix)

**Anatomy:**
```
┌─────────────────────┐
│  (icon)  Label      │
└─────────────────────┘
```

**Variants:**
| Variant | Class |
|---------|-------|
| Primary | `bg-pi-accent text-white hover:bg-pi-accent-hover` |
| Secondary | `bg-pi-surface-alt border border-pi-border text-pi-text hover:bg-pi-surface-hover` |
| Ghost | `text-pi-text-muted hover:text-pi-text hover:bg-pi-surface-alt` |
| Danger | `bg-pi-error text-white hover:opacity-90` |

**Sizes:**
| Size | Height | Padding | Font |
|------|--------|---------|------|
| sm | 28px | `px-2 py-1` | `text-xs` |
| md | 34px | `px-3 py-1.5` | `text-sm` |
| lg | 40px | `px-4 py-2` | `text-sm` |

**States:** default, hover, active, disabled (`opacity-40 pointer-events-none`), focus-visible (`ring-2 ring-pi-border-focus ring-offset-2`)

**Accessibility:** `role="button"`, `aria-disabled` on disabled, focus-visible ring.

### 2.2 Input / Textarea

**Anatomy:**
```
┌──────────────────────────────────┐
│  Label                           │
│  ┌────────────────────────────┐  │
│  │ Placeholder text...        │  │
│  └────────────────────────────┘  │
│  Helper / error text             │
└──────────────────────────────────┘
```

**States:** default, hover, focus (`border-pi-accent`), disabled (`opacity-40`), error (`border-pi-error`), filled.

**Accessibility:** `label` element or `aria-label`, `aria-describedby` for helper text, `aria-invalid` for error state.

### 2.3 Dialog (use `@radix-ui/react-dialog`)

- Overlay with `bg-pi-surface-overlay` backdrop
- Content centered, max-w-lg, rounded-xl with `shadow-xl`
- Close button top-right
- `aria-modal="true"`, focus trap, Escape to close

### 2.4 Select (use `@radix-ui/react-select`)

- Trigger: styled like a secondary button with chevron icon
- Content: dropdown with `shadow-lg`, rounded-lg, z-50
- Item: hover highlight, active state, checkmark on selected

### 2.5 Dropdown Menu (use `@radix-ui/react-dropdown-menu`)

- Trigger: IconButton or text button
- Content: `bg-pi-surface-base`, `shadow-lg`, rounded-lg, min-w-[160px]
- Item: hover highlight, separator, disabled items

### 2.6 Tabs (use `@radix-ui/react-tabs`)

- List: horizontal row with underline indicator
- Trigger: active state has `text-pi-text` + bottom border accent, inactive has `text-pi-text-muted`
- Content: panel switching

### 2.7 Tooltip (use `@radix-ui/react-tooltip`)

- Content: `bg-gray-900 text-white text-xs rounded px-2 py-1`
- Arrow at bottom pointing to trigger
- Show on hover/focus, delay 700ms

### 2.8 Popover (use `@radix-ui/react-popover`)

- Trigger: IconButton or inline icon
- Content: `bg-pi-surface-base`, `shadow-lg`, rounded-lg, max-w-sm
- Used for session selector, quick actions

### 2.9 Message Bubble

**Anatomy:**
```
┌─────────────────────────────┐
│  User (right, accent bg)    │
│  ┌──────────────────────┐   │
│  │ Message content      │   │
│  └──────────────────────┘   │
│                             │
│  Assistant (left, alt bg)   │
│  ┌──────────────────────┐   │
│  │ Markdown content     │   │
│  │ with code blocks     │   │
│  └──────────────────────┘   │
└─────────────────────────────┘
```

**States:** default, streaming (pulse animation), error (red border/background).

**Accessibility:** `role="log"` on message container, `aria-live="polite"` for streaming messages.

### 2.10 Code Block

**Anatomy:**
```
┌─────────────────────────────────┐
│ language  [Copy ──> Copied!]   │ ← toolbar with border
├─────────────────────────────────┤
│ code content                    │
│ with syntax highlighting        │
└─────────────────────────────────┘
```

**States:** default, copied (temporary "Copied!" label), collapsed/expanded (when long).

**Accessibility:** `tabindex="0"` on code block for scroll, `aria-label` on copy button.

### 2.11 Tool Call Card

**Anatomy:**
```
┌────────────────────────────────────┐
│ ◉  tool_name  arg: val...    ▼    │ ← status icon + summary (clickable)
├────────────────────────────────────┤
│ output content (collapsible)       │
└────────────────────────────────────┘
```

**States by status:** running (accent border, spinning icon), completed (green border, check icon), failed (red border, X icon).

### 2.12 Session Tree Item

**Anatomy:**
```
┌────────────────────────────────────┐
│ ▼ Session Title                    │ ← expandable
│  ├─ message 1                      │
│  ├─ message 2                      │
│  │  ┌─────────────────────┐        │ ← fork indicator
│  │  │ Fork title          │        │
│  │  └─────────────────────┘        │
│  └─ message 3                      │
└────────────────────────────────────┘
```

---

## 3. Radix UI Packages Required

```bash
npm install \
  @radix-ui/react-dialog \
  @radix-ui/react-dropdown-menu \
  @radix-ui/react-select \
  @radix-ui/react-tabs \
  @radix-ui/react-tooltip \
  @radix-ui/react-popover \
  @radix-ui/react-checkbox \
  @radix-ui/react-switch \
  @radix-ui/react-slider \
  @radix-ui/react-accordion \
  @radix-ui/react-visually-hidden
```

---

## 4. Tailwind Config Extensions

```js
theme: {
  extend: {
    colors: {
      'pi-surface':       'var(--pi-surface-base)',
      'pi-surface-raised': 'var(--pi-surface-raised)',
      'pi-surface-alt':   'var(--pi-surface-alt)',
      'pi-surface-hover': 'var(--pi-surface-hover)',
      'pi-text':          'var(--pi-text-primary)',
      'pi-text-secondary':'var(--pi-text-secondary)',
      'pi-text-muted':    'var(--pi-text-muted)',
      'pi-text-disabled': 'var(--pi-text-disabled)',
      'pi-text-inverse':  'var(--pi-text-inverse)',
      'pi-accent':        'var(--pi-accent)',
      'pi-accent-hover':  'var(--pi-accent-hover)',
      'pi-accent-subtle': 'var(--pi-accent-subtle)',
      'pi-border':        'var(--pi-border)',
      'pi-border-light':  'var(--pi-border-light)',
      'pi-success':       'var(--pi-success)',
      'pi-success-bg':    'var(--pi-success-bg)',
      'pi-warning':       'var(--pi-warning)',
      'pi-warning-bg':    'var(--pi-warning-bg)',
      'pi-error':         'var(--pi-error)',
      'pi-error-bg':      'var(--pi-error-bg)',
      'pi-info':          'var(--pi-info)',
      'pi-info-bg':       'var(--pi-info-bg)',
    },
    borderRadius: {
      'pi-sm':  'var(--pi-radius-sm)',
      'pi-md':  'var(--pi-radius-md)',
      'pi-lg':  'var(--pi-radius-lg)',
      'pi-xl':  'var(--pi-radius-xl)',
    },
    boxShadow: {
      'pi-xs': 'var(--pi-shadow-xs)',
      'pi-sm': 'var(--pi-shadow-sm)',
      'pi-md': 'var(--pi-shadow-md)',
      'pi-lg': 'var(--pi-shadow-lg)',
      'pi-xl': 'var(--pi-shadow-xl)',
    },
    fontFamily: {
      'pi-ui':   'var(--pi-font-ui)',
      'pi-mono': 'var(--pi-font-mono)',
    },
    fontSize: {
      'pi-xs':  'var(--pi-text-xs)',
      'pi-sm':  'var(--pi-text-sm)',
      'pi-base': 'var(--pi-text-base)',
      'pi-lg':  'var(--pi-text-lg)',
      'pi-xl':  'var(--pi-text-xl)',
      'pi-2xl': 'var(--pi-text-2xl)',
    },
    transitionDuration: {
      'pi-fast':   'var(--pi-duration-fast)',
      'pi-normal': 'var(--pi-duration-normal)',
      'pi-slow':   'var(--pi-duration-slow)',
    },
    transitionTimingFunction: {
      'pi-default': 'var(--pi-ease-default)',
      'pi-enter':   'var(--pi-ease-enter)',
      'pi-exit':    'var(--pi-ease-exit)',
    },
    zIndex: {
      'pi-dropdown': 'var(--pi-z-dropdown)',
      'pi-sticky':   'var(--pi-z-sticky)',
      'pi-drawer':   'var(--pi-z-drawer)',
      'pi-modal':    'var(--pi-z-modal)',
      'pi-toast':    'var(--pi-z-toast)',
      'pi-tooltip':  'var(--pi-z-tooltip)',
    },
  },
}
```

---

## 5. Implementation Phasing

### Phase A (immediate — coder task)
1. Install all Radix UI packages listed above
2. Replace CSS variables in `globals.css` with the full token set
3. Update `tailwind.config.js` with extensions above
4. Fix `App.tsx` background colors to use pi tokens instead of hardcoded `bg-gray-50`/`dark:bg-gray-950`

### Phase B (component refactoring — coder task)
1. Replace native `<select>` with `@radix-ui/react-select` in Header, SettingsDialog, ThemeSelector, ModelConfig
2. Replace modal overlay in SettingsDialog with `@radix-ui/react-dialog`
3. Add `@radix-ui/react-dropdown-menu` to Header for model switcher / quick actions
4. Add `@radix-ui/react-tooltip` to IconButton and other icon-only controls
5. Add `@radix-ui/react-tabs` to SettingsDialog for tabbed layout
6. Add `@radix-ui/react-switch` for toggle controls (dark mode toggle, etc.)

### Phase C (polish — future)
1. Add animation tokens to transitions
2. Implement skeleton/loading states for all async content
3. Add `prefers-reduced-motion` support
