# Accessibility baseline — Phase 2 + Phase 3 + Phase 4 (Analytics + Projects + Team + Settings)

Audit date: 3 December 2026. Tool: axe-core 4.14 via vitest-axe 0.1.0,
run in Vitest (jsdom) — see `src/test/a11y.test.tsx`. Token contrast is
asserted separately in `src/test/tokens.test.ts` (see below).

## Pages audited

| Page | Result |
| ---- | ------ |
| Dashboard (`/`, signed in as admin) | **0 violations** |
| Sign-in (`/sign-in`) | **0 violations** |
| AI Workspace (`/ai-workspace`, signed in as admin) | **0 violations** (Phase 3) |
| Command palette (opened with Ctrl+K on the Dashboard) | **0 violations** (Phase 3) |
| Analytics (`/analytics`, signed in as admin) | **0 violations** (Phase 4) |
| Projects board (`/projects`, signed in as admin) | **0 violations** (Phase 4) |
| Projects cycles, list, and modules tabs (`/projects`, signed in as admin) | **0 violations** (Phase 4) |
| Team (`/team`, signed in as admin) | **0 violations** (Phase 4) |
| Team (`/team`, signed in as viewer — role controls disabled) | **0 violations** (Phase 4) |
| Settings (`/settings`, signed in as admin) | **0 violations** (Phase 4) |
| Settings (`/settings`, signed in as viewer — RequireRole access-denied notice) | **0 violations** (Phase 4) |

## Violations found and fixed

### Phase 4 (Settings)

No violations found on the Settings page on the first run — as admin
and on the viewer denial. The page was built with the same patterns
that passed in earlier phases: labelled native `<input>`/`<select>`
controls with inline errors announced via `role="alert"`, usage
meters as `role="progressbar"` with text values (never bar-only),
plan changes as native `<button>`s (disabled for members, which axe
accepts), and `role="status"` live regions for save and plan-change
feedback.

### Phase 4 (Team)

No violations found on the Team page on the first run — as admin and
as viewer. The page was built with the same patterns that passed in
earlier phases: semantic `<table>`s with captions and `scope="col"`,
labelled native `<select>`/`<input>` controls (the per-row role
selects carry a visible label naming the member), badges that carry
their meaning in text rather than colour alone, and `role="status"`
live regions for role-change and invite feedback. Disabled controls
for non-admins are native `disabled` attributes, which axe accepts.

### Phase 4 (Projects)

No violations found on the Projects page on the first run — board,
cycles, list, and modules tabs all audited. The board was built with
the same patterns that passed in earlier phases: move actions are
native `<button>`s with aria-labels naming the card and the target
column (disabled at the column ends), columns are `<section>`s with
`aria-label` and item counts, the burndown is `<svg role="img">` with
a text summary plus a full data table as text alternative, tabs use
the ARIA tabs pattern, and moves are announced via a `role="status"`
live region.

No violations found on the Analytics page on the first run. The page
was built with the same patterns that passed in earlier phases:
semantic `<table>` with captions and `scope="col"`, charts as
`<svg role="img">` with text summaries plus full data tables as text
alternatives, labelled native `<select>`/`<input>` controls, and
`role="status"`/`role="alert"` live regions for digest feedback.

### Phase 3

1. **aria-required-children / aria-required-parent (serious) —
   Command palette, fixed.** The palette first rendered as a
   `<ul role="listbox">` whose children were plain `<li>` group
   wrappers, with the `role="option"` items nested inside an inner
   `<ul>`: axe reported that the listbox had disallowed children and
   the options had no valid parent. Fix: the listbox is now a
   `<div role="listbox">` containing `<div role="group"
   aria-label="…">` per group, each holding its `role="option"`
   items directly (`src/components/CommandPalette.tsx`). Re-ran axe:
   clean.

### Phase 2
   `KpiCard` rendered its label as an `<h3>` directly under the page
   `<h1>`, skipping `<h2>`. The label is not a section heading, so it
   is now a `<p>` (`src/components/KpiCard.tsx`). Re-ran axe: clean.

## Contrast check (all token pairs)

axe in jsdom cannot evaluate colour contrast: jsdom has no canvas
(`HTMLCanvasElement.prototype.getContext` is not implemented), so the
axe `color-contrast` rule errors and is skipped in this environment —
it reports neither violations nor passes. The contrast check is
therefore done directly on the token values in
`src/test/tokens.test.ts`, computing WCAG relative luminance and
asserting ≥ 4.5:1 for every text-on-background pair.

That check found a real issue, fixed in this phase:

2. **Status text contrast (WCAG 1.4.3) — fixed.**
   The bright status colours failed AA for small text on their tinted
   backgrounds: success `#16a34a` on `#e7f6ec` was 2.95:1, danger
   `#dc2626` on `#fdecec` was 4.23:1, info `#0284c7` on `#e6f3fb` was
   3.62:1. Fix: darker `-text` token variants are now used for all
   status text — `success-text #166534` (6.38:1), `warning-text
   #92400e` (6.36:1), `danger-text #991b1b` (7.28:1), `info-text
   #075985` (6.69:1) — applied in `Badge`, `KpiCard`, and `Toast`.
   The bright colours stay for graphics/fills (charts, borders).
   `docs/DESIGN_SYSTEM.md` was corrected at the same time: the
   documented ink ratios (15.2:1 / 7.0:1) were wrong; measured values
   are ink 17.9:1 and ink-muted 6.0:1 on white, both AA.

   `ink-faint #8a93a3` (3.10:1 on white) intentionally stays below
   4.5:1: it is used only for large text, captions, and placeholders,
   per the design system, and the test asserts it stays ≥ 3:1.

## Known limitations (honest record)

- **axe in jsdom is a partial audit.** Without a real browser there is
  no layout, no canvas, and no applied stylesheet, so `color-contrast`
  is not evaluated by axe here (covered by the token test instead),
  and rules that depend on visibility/layout are weaker. A full
  browser audit (axe DevTools / Lighthouse) is scheduled for Phase 5
  with the Playwright E2E pass.
- **Keyboard-only walkthrough** of the new components is covered by
  the interaction tests (`src/test/ui.test.tsx`): Button Enter
  activation, Modal Escape + Tab trap, Tabs arrow-key navigation,
  Table sort buttons, Select/Input native keyboard behaviour.
- No violations were left unfixed on any audited page.
