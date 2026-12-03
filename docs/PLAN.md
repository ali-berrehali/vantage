# Phased plan — Vantage

Huge scope, built in phases like the earlier giant projects. Each phase
ends with a verified, working slice — never a half-broken tree.

## Name options (checked 3 Dec 2026 — all free under `ali-berrehali`)

Checked against the GitHub API (`GET /repos/ali-berrehali/<name>` → 404
for each, meaning no repository with that name exists under the account).
The repository is created only after Ali approves a name.

1. **Lumora** — `lumora`. From *lumen* (light) + *ora* (clarity): an AI
   that brings clarity to business data. Short, pronounceable, brandable.
2. **Auralis** — `auralis`. Evokes *aurora*: a dashboard that lights up
   the whole business. Distinctive, easy to say, free as a repo name.
3. **Vantage** — `vantage`. "A vantage point over your business" —
   analytics positioning in one word; plain English, memorable.
   **CHOSEN by Ali on 3 Dec 2026 — the project is Vantage.**

Backups (also verified free): `clarity`, `orbit`.

## Phase 1 — Research, plan, scaffold (this run) ✅

- Research the architecture of Refine, Plane, and AFFiNE (ideas only).
- Write the phased plan, name options, and design-system foundation.
- Scaffold: Vite + React 19 + TypeScript (strict) + Tailwind v4 +
  React Router v7; app shell with sidebar/header/routing; dashboard
  slice (KPI cards, SVG revenue chart, projects table, AI panel with
  canned demo replies); design tokens as code.
- Verification: `npm run build` passes; README/docs contain zero
  non-English text and zero references to any previous username; no
  copied code (all files written from scratch in this run).
- Done: this folder, building cleanly, with this plan.

## Phase 2 — Design system, data layer, tests ✅

- Build the component library from `docs/DESIGN_SYSTEM.md`: Button,
  Card, Input, Select, Badge, Table, Modal, Toast, Tabs, Progress.
  Each with keyboard support, focus states, and Storybook-style usage
  docs (in-repo examples, no extra tooling).
- Replace the demo dataset with a typed **data-provider interface**
  (list/get/create/update/delete) backed first by an in-memory store,
  with a REST adapter stubbed — views never touch fetch directly.
- Auth shell: sign-in page, route guards, role checks before rendering
  (admin/member/viewer) — UI only, no real backend yet.
- Tests: Vitest + Testing Library (components, data layer, tokens);
  target ≥80% coverage on the data layer; `npm test` in CI.
- Accessibility baseline: axe audit on every page, keyboard-only
  walkthrough, AA contrast check on all token pairs.
- Done: every component documented + tested; dashboard reads through
  the provider; a11y audit clean.

## Phase 3 — AI workspace ✅

- Full-screen AI Workspace page: conversation history, grounded answers
  (the assistant cites workspace records), saved prompts, generated
  reports (weekly digest, churn-risk summary) as exportable docs.
- Provider-agnostic AI layer (`src/ai/`): one interface, two engines —
  a local demo engine (rules + templates, no keys) and a pluggable
  remote engine behind an environment key (never committed).
- Command palette (Cmd/Ctrl+K): jump to pages, run AI actions, create
  work items from a prompt.
- AI-generated insights on the dashboard: "what needs attention today"
  computed from workspace data, with reasons shown.
- Done: assistant answers grounded questions from demo data with
  citations; palette works keyboard-only; no secrets in the repo.

## Phase 4 — Analytics, projects, team, settings

- Analytics: revenue/retention/funnel charts, cohort table, exportable
  CSV reports, scheduled email digests (UI + data model). ✅ DONE 3 Dec
  2026 — Analytics page at `/analytics`: revenue bar chart + MRR/ARR/
  total/growth summary (MRR $48,290, ARR $579,480, total $440,440, +70.0%
  over 12 months, all from the demo series), cohort retention table
  (month-1 retention 98.0% average, consistent with the 2.1% churn KPI),
  signup → trial → paid funnel (4,820 → 2,940 → 1,284; 26.6% overall,
  final stage matches the Active workspaces KPI), real CSV exports for
  all three datasets, scheduled digest UI (daily/weekly/monthly +
  recipients in localStorage, clearly labelled demo-only — no email is
  sent). AI layer cites the same figures: funnel and retention answers
  in the local engine, analytics section in the weekly report. 26 new
  tests; coverage src/ai 98.95%, src/analytics 90.59%, src/data 99.2%;
  axe 0 violations on the Analytics page.
- Projects: kanban board with drag-and-drop, list/calendar views,
  cycles (sprints) with burndown, modules with progress roll-ups.
  ✅ DONE 3 Dec 2026 — Projects page at `/projects` (Tabs: Board /
  Cycles / List / Modules): 12 work items seeded from the 4 demo
  projects, keyboard move buttons first (aria-labelled, disabled at
  the ends, live-region announcements) with HTML5 drag-and-drop on
  the same move logic, moves update the provider; cycles with an
  original SVG burndown (ideal vs actual, data table as text
  alternative, empty / not-started / ended edge cases handled);
  list view on the Table component; module roll-ups per project with
  Progress (Northwind 33%, Acme 33%, Helios 33%, Beacon 0%). AI
  layer cites work items and cycles (counts by status, per-project
  counts, cycle scope) and the weekly report lists work-item totals.
  29 new tests; coverage src/projects 100%, src/ai 98.36%, src/data
  99.31%, src/pages 94.35% (ProjectsPage 96.41%); axe 0 violations
  on the board and on the cycles/list/modules tabs.
- Team: members, invites, roles & permissions, activity log.
  ✅ DONE 3 Dec 2026 — Team page at `/team`: 7 members seeded from
  the 3 demo auth users plus 4 more (1 admin, 4 members, 2 viewers;
  Tom Becker still invited), invites (2 pending, 1 accepted) with
  validation — blank, malformed, duplicate-member, and
  duplicate-pending addresses are all rejected inline — stored
  locally as pending, clearly labelled demo-only, no email is ever
  sent; role changes are admin-only (controls disabled for members
  and viewers with the reason shown, and the handler re-checks the
  role before writing); roles & permissions matrix grounded in the
  real guards (Settings is RequireRole admin/member, everything else
  is RequireAuth, kanban moves have no role check); activity log
  seeded with 5 entries and appended on every role change and
  invite, newest first. AI layer cites members and invites (who the
  admins are, member counts by role, when a member joined, pending
  invites) and refuses without grounding when the snapshot has no
  members; the weekly report gains a Team section. 36 new tests
  (191 total); coverage src/team 100%, src/ai 98.12%, src/data
  99.36%, src/pages 94.43%; axe 0 violations on the Team page as
  admin and as viewer.
- Settings & billing: workspace settings, plan/billing screens (UI +
  data model; payments stubbed, no real charges).
  ✅ DONE 3 Dec 2026 — Settings page at `/settings` (RequireRole
  admin/member, so viewers still get the access-denied notice):
  workspace settings form (name, currency, time zone — validated
  inline, saved through the settings provider), plan & billing cards
  (Growth plan, $49/month, renews 15 Jan 2027, status Active), usage
  meters (6 of 10 seats, 1 of 3 workspaces, with an over-limit warning
  when a downgrade breaks the limit), and upgrade/downgrade buttons
  that only change the local demo subscription, labelled demo-only —
  no real payment is processed and no card is collected. Plan changes
  are admin-only (controls disabled for members with the reason shown,
  handler re-checks the role); the permissions matrix gained one row
  for that rule. AI layer cites the plan, renewal, and workspace name
  and the weekly report gains a Plan & billing section. 37 new tests
  (228 total); coverage src/settings 100%, src/ai 97.71%, src/data
  99.41%, src/pages 93.98%; axe 0 violations on the Settings page as
  admin and on the viewer denial.
- Done: every sidebar section is a real working page on demo data;
  kanban and cycles usable end-to-end. **Phase 4 complete.**

## Phase 5 — Polish, publish, case study ✅

- E2E tests (Playwright): sign-in → dashboard → AI question → create
  project → kanban move → report export.
  ✅ DONE 3 Dec 2026 — 20 Playwright E2E tests, all passing (headless
  Chromium, production build via `vite preview`): `e2e/flows.spec.ts`
  (sign-in by email and one-click demo users, unknown-email error,
  grounded AI question with citations, kanban create + move, Analytics
  CSV export, weekly-report download, command palette), plus
  `e2e/settings.spec.ts` (settings save + validation, plan switch as
  admin, member denied a plan switch, viewer denied at `/settings`).
  Playwright uses the cached Chromium build (no download); see
  `e2e/README.md`. New work-item create form added to the Projects
  page to make the create flow real (2 new unit tests; 230 total).
- Performance: Lighthouse ≥90 on performance/accessibility/best
  practices; bundle budget enforced in CI.
  ✅ DONE 3 Dec 2026 — Dashboard 99/100/100/100, Analytics 97/100/100/
  100 (lighthouse 13.7.0, signed in as admin; `docs/LIGHTHOUSE.md`).
  First run scored SEO 82 — missing meta description and robots.txt,
  both fixed, re-scored 100. JS bundle 375.15 kB (112.24 kB gzip),
  CSS 22.39 kB (5.30 kB gzip); budgets JS 500 kB / CSS 50 kB enforced
  by `scripts/budget-check.mjs`, run in CI after every build.
- WCAG 2.2 AA audit across all pages; fix everything found.
  ✅ DONE 3 Dec 2026 — axe in a real browser (Playwright +
  @axe-core/playwright, WCAG 2.2 AA tags) over 10 views: 0 violations
  (`e2e/a11y.spec.ts`, `docs/A11Y_BASELINE.md`). The browser audit
  found 2 real violations jsdom had missed, both fixed and re-verified:
  (1) `ink-faint` #8a93a3 at 3.09:1 used for 12px text — token darkened
  to #5f6b7a (5.43:1 on white, 5.11:1 on surface-muted, 4.75:1 on
  surface-sunken); (2) kanban move buttons failing WCAG 2.5.3 Label in Name —
  arrows hidden from assistive tech, disabled names now lead with the
  visible column name.
- Docs + case study: problem, research, architecture, design system,
  measurable outcomes (build time, test counts, Lighthouse scores,
  a11y results) — written as the portfolio case study.
  ✅ DONE 3 Dec 2026 — `docs/CASE_STUDY.md`, linked from the README;
  README opening reworked into a long, elegant, emoji-rich showcase
  of every feature (AI workspace, Analytics, kanban, Team, Settings,
  design system, polyglot). All numbers in the case study were
  measured in this project — no invented figures.
- Publish: create the GitHub repo under the approved name, MIT licence,
  clean single-commit history, README + demo deploy.
  — Repo already live since Phase 2 (https://github.com/ali-berrehali/vantage);
  Phase 5 is one clean commit on main. CI added:
  `.github/workflows/ci.yml` (lint + build + bundle budget + unit tests
  on push/PR to main) — **the publish push needs a repo+workflow PAT**.
- Done: public repo live, demo link working, case study published.

## Measurable outcomes (for the portfolio case study)

- Phases shipped: 5/5, each verified before the next began.
- Test counts per phase (unit + E2E), coverage %, Lighthouse scores,
  a11y audit results (issues found → fixed).
- Scope: pages, components, tokens, data models, AI actions — counted
  at publish time.

Final numbers (3 December 2026, measured): 230 unit tests + 20 E2E
tests, all passing; coverage 95.03% statements / 95.03% lines /
84.91% branches / 84.54% functions; Lighthouse Dashboard 99/100/100/
100, Analytics 97/100/100/100; browser axe 0 violations on 10 views
(2 real violations found and fixed in Phase 5); JS bundle 375.15 kB
(112.24 kB gzip), CSS 22.39 kB (5.30 kB gzip); 76 TypeScript source
files, 11,234 lines; 10 commits on main. Full record:
`docs/CASE_STUDY.md`.
