# Design system — Workspace Design Tokens v0.1

A Figma-style design system expressed as code (tokens + documented
components). No Figma file is needed to use it: the tokens in
`src/index.css` (`@theme`) and `src/design/tokens.ts` are the single
source of truth, and components consume them through Tailwind classes.

## Colour tokens

| Token | Value | Use |
| ----- | ----- | --- |
| `brand-500` | `#5b5bd6` | Primary actions, active nav, links |
| `brand-600` | `#4646b8` | Primary hover |
| `brand-50` | `#eef0fe` | Primary tinted backgrounds |
| `ink` | `#131722` | Headings, body text (contrast 17.9:1 on white) |
| `ink-muted` | `#5b6472` | Secondary text (contrast 6.0:1 on white) |
| `ink-faint` | `#5f6b7a` | Captions, placeholders (5.4:1 on white, 5.1:1 on surface-muted, 4.8:1 on surface-sunken — AA for small text) |
| `surface` | `#ffffff` | Cards, panels |
| `surface-muted` | `#f6f7f9` | Page background |
| `line` | `#e4e7ec` | Borders, dividers |
| `success` / `success-bg` | `#16a34a` / `#e7f6ec` | Positive deltas, on-track (graphics/fills only) |
| `success-text` | `#166534` | Text on `success-bg` (contrast 6.4:1) |
| `warning` / `warning-bg` | `#b45309` / `#fdf1e0` | At-risk states (graphics/fills only) |
| `warning-text` | `#92400e` | Text on `warning-bg` (contrast 6.4:1) |
| `danger` / `danger-bg` | `#dc2626` / `#fdecec` | Errors, blocked (graphics/fills only) |
| `danger-text` | `#991b1b` | Text on `danger-bg` (contrast 7.3:1) |
| `info` / `info-bg` | `#0284c7` / `#e6f3fb` | Informational (graphics/fills only) |
| `info-text` | `#075985` | Text on `info-bg` (contrast 6.7:1) |

The bright status colours (`success`, `warning`, `danger`, `info`) fail
AA for small text on their tinted backgrounds (2.9–4.5:1), so text on
those backgrounds always uses the darker `-text` variant instead — see
`docs/A11Y_BASELINE.md`. Contrast ratios are asserted in
`src/test/tokens.test.ts`, not just documented.

## Type scale

| Token | Size | Use |
| ----- | ---- | --- |
| display | 32px bold | Empty states, hero numbers |
| h1 | 24px bold | Page titles |
| h2 | 20px semibold | Section titles |
| h3 | 16px semibold | Card titles |
| body | 14px regular | Body text, table cells |
| small | 12px medium | Labels, badges |
| caption | 11px regular | Footnotes, timestamps |

Base font: system sans stack (no web-font dependency in the scaffold).

## Spacing & radius

Spacing scale: 4 / 8 / 16 / 24 / 32 / 48. Radius: sm 6, md 10,
lg 16, xl 24. Card shadow: subtle single-elevation (`--shadow-card`);
popovers/menus use `--shadow-pop`.

## Component inventory

| Component | Phase | Notes |
| --------- | ----- | ----- |
| Sidebar + TopBar | 1 ✅ | Landmarks, `aria-current`, skip link |
| KpiCard | 1 ✅ | Delta never colour-only (text hint included) |
| AiPanel | 1 ✅ | `aria-live` message list, labelled input |
| Button | 2 | Primary/secondary/ghost/danger; disabled states |
| Input, Select, Textarea | 2 | Labelled, described errors, focus ring |
| Badge | 2 | Status + delta variants |
| Table | 2 | Semantic table, sortable headers, row actions |
| Modal, Toast | 2 | Focus trap, Escape to close, `role="alertdialog"` |
| Tabs, Progress | 2 | Arrow-key navigation for tabs |
| CommandPalette | 3 | Cmd/Ctrl+K, full keyboard support |
| KanbanCard, Board | 4 | Drag-and-drop + keyboard move actions |

## Accessibility rules (non-negotiable)

1. Text contrast ≥ 4.5:1 (AA); large text ≥ 3:1. All token pairs above
   meet AA on their intended backgrounds.
2. Every interactive element is keyboard reachable, with a visible
   `:focus-visible` ring (2px brand outline, 2px offset).
3. Meaning is never carried by colour alone — status always has text.
4. Images/charts have text alternatives (`role="img"` + `aria-label`,
   or a data table).
5. Live regions (`aria-live="polite"`) announce AI replies and toasts.
6. Motion respects `prefers-reduced-motion`.
