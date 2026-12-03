# Accessibility baseline — Phase 2 + Phase 3 + Phase 4 + Phase 5 (browser audit)

Audit dates: 3 December 2026. Two tools:

- axe-core 4.14 via vitest-axe 0.1.0, run in Vitest (jsdom) — see
  `src/test/a11y.test.tsx`. Token contrast is asserted separately in
  `src/test/tokens.test.ts` (see below).
- **Phase 5: axe-core 4.14 via @axe-core/playwright in real Chromium
  (headless, cached build), run as Playwright E2E — see
  `e2e/a11y.spec.ts`. This closes the jsdom gap: layout and applied
  styles are real, so `color-contrast` and visibility-dependent rules
  are actually evaluated.**

## Pages audited in a real browser (Phase 5)

| Page | Result |
| ---- | ------ |
| Dashboard (`/`, signed in as admin) | **0 violations** (after the ink-faint fix below) |
| Sign-in (`/sign-in`) | **0 violations** |
| AI Workspace (`/ai-workspace`, signed in as admin) | **0 violations** |
| Analytics (`/analytics`, signed in as admin) | **0 violations** |
| Projects board (`/projects`, signed in as admin) | **0 violations** (after the label-in-name fix below) |
| Projects cycles, list, and modules tabs (`/projects`, signed in as admin) | **0 violations** |
| Team (`/team`, signed in as admin) | **0 violations** |
| Team (`/team`, signed in as viewer — role controls disabled) | **0 violations** |
| Settings (`/settings`, signed in as admin) | **0 violations** |
| Settings (`/settings`, signed in as viewer — RequireRole access-denied notice) | **0 violations** |

## Violations found and fixed (Phase 5, browser audit)

### 1. Colour contrast — `ink-faint` too light for small text (WCAG 1.4.3, serious)

The jsdom baseline had declared `ink-faint #8a93a3` (3.10:1 on white)
acceptable because it was "only for large text, captions, and
placeholders". The real-browser audit proved that claim wrong: the
token is used for 12px text across the app — the Sidebar "Workspace"
label, KPI card captions, chart month labels, footer text, tab labels —
and axe flagged every one of them (3.09:1, expected 4.5:1).

Fix: the token was darkened to `#5f6b7a` — measured 5.43:1 on white,
5.11:1 on surface-muted, 4.75:1 on surface-sunken, 4.79:1 on brand-50 —
in both `src/design/tokens.ts` and `src/index.css`. The unit test in
`src/test/tokens.test.ts` was rewritten: it now asserts `ink-faint`
meets 4.5:1 on all three surfaces instead of asserting it stays below
4.5:1. `docs/DESIGN_SYSTEM.md` was corrected at the same time. Re-ran
the browser audit: clean.

### 2. Label in name — kanban move buttons (WCAG 2.5.3, serious)

The move buttons showed visible text "← To do" / "Doing →" while their
accessible names were "Move X to Doing" / "X is already in the first
column": the visible arrow and, for disabled buttons, the visible
column name were not contained in the accessible name.

Fix (`src/pages/ProjectsPage.tsx`): the arrows are now
`<span aria-hidden="true">`, and the disabled buttons' names lead with
the visible column name — "To do: X is already in the first column" /
"Done: X is already in the last column". The enabled names already
contained the visible column name ("Move X to Doing"). Unit tests in
`src/test/projects-page.test.tsx` were updated for the new disabled
names. Re-ran the browser audit: clean.

## Pages audited (jsdom baseline, Phases 2–4)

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

   `ink-faint #5f6b7a` (5.43:1 on white, 5.11:1 on surface-muted, 4.75:1
   on surface-sunken) meets AA for small text everywhere it is used —
   see the Phase 5 browser-audit section above. The old value `#8a93a3`
   (3.10:1) was replaced on 3 December 2026 after the real-browser axe
   run proved it was used for 12px text, not only for large text.

## Known limitations (honest record)

- **axe in jsdom is a partial audit.** Without a real browser there is
  no layout, no canvas, and no applied stylesheet, so `color-contrast`
  is not evaluated by axe here (covered by the token test instead),
  and rules that depend on visibility/layout are weaker. **Closed in
  Phase 5:** the full browser audit above (`e2e/a11y.spec.ts`) runs axe
  in real Chromium and found two real violations the jsdom run had
  missed (ink-faint contrast, label-in-name) — both fixed, both
  re-verified clean.
- **Keyboard-only walkthrough** of the new components is covered by
  the interaction tests (`src/test/ui.test.tsx`): Button Enter
  activation, Modal Escape + Tab trap, Tabs arrow-key navigation,
  Table sort buttons, Select/Input native keyboard behaviour.
- No violations were left unfixed on any audited page.
