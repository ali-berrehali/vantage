# Case study — Vantage: an AI-powered B2B SaaS dashboard

**What:** Vantage is a complete, working B2B SaaS dashboard with an AI
workspace, built from scratch in one day (3 December 2026) as a
portfolio project. **Role:** sole designer and engineer — research,
design system, architecture, all code, all tests, all docs.
**Stack:** React 19 + TypeScript (strict) + Tailwind CSS v4 + Vite,
Vitest + Playwright, plus Rust, Go, C++, Python, and SQL for the
polyglot layer. **Licence:** MIT, Copyright (c) 2026 Ali Berrehail.
**Repo:** https://github.com/ali-berrehali/vantage

## The problem

Hiring managers for product-design and front-end roles do not hire
from a list of skills; they hire from evidence. A 3 December 2026
extraction of uiuxjobsboard.com (571 active jobs) showed what that
evidence has to look like: in 6 out of 6 postings opened, employers
asked for Figma, design systems (tokens and components), prototyping,
AI-assisted workflows and AI product features, end-to-end case studies
with measurable outcomes, accessibility (WCAG), and A/B testing. The
front-end stack they name is React / TypeScript / Next.js / Tailwind —
Flutter appears in 0 jobs on the board. Vantage is the direct answer:
one end-to-end product that demonstrates all of it, shipped as coded,
accessible React/TypeScript + Tailwind, instead of a Figma file alone.

## What was built

One workspace for a whole company, on demo data, with no backend and
no secrets:

- **Dashboard** — KPI cards, an SVG revenue chart, a projects table,
  an AI panel, and "what needs attention today" insights computed from
  workspace data with reasons shown.
- **AI Workspace** — a grounded assistant that answers only from
  workspace records and cites every record it uses (revenue, churn,
  retention, funnel, projects, team, plan); saved prompts; generated
  reports (weekly business summary, churn-risk summary) downloadable
  as Markdown; a command palette (Ctrl+K) for keyboard-only
  navigation and actions. The AI layer is provider-agnostic: a local
  demo engine (rules + templates, no keys) and a pluggable remote
  engine behind an environment key that is never committed.
- **Analytics** — revenue bar chart (MRR $48,290, ARR $579,480,
  +70.0% over 12 months), cohort retention table (month-1 retention
  98.0% average), signup → trial → paid funnel (4,820 → 2,940 →
  1,284; 26.6% overall), real CSV exports for all three datasets, and
  a scheduled-digest UI (demo only — no email is ever sent).
- **Projects** — a kanban board (12 work items across 4 projects) with
  keyboard move buttons first and HTML5 drag-and-drop on the same
  logic, a create-work-item form, cycles with an original SVG burndown
  chart plus a data table as text alternative, a list view, and
  per-project module roll-ups.
- **Team** — 7 members, role-based permissions (admin / member /
  viewer), invites with inline validation (blank, malformed,
  duplicate-member, duplicate-pending all rejected), a roles &
  permissions matrix grounded in the real route guards, and an
  activity log appended on every role change and invite.
- **Settings & billing** — workspace settings (name, currency, time
  zone) with inline validation, plan & billing cards (Growth plan,
  $49/month, renews 15 Jan 2027), usage meters (6 of 10 seats, 1 of 3
  workspaces, with an over-limit warning on downgrade), and plan
  switches that only change the local demo subscription — no payment
  is processed, no card is collected. Plan changes are admin-only,
  enforced in the handler as well as in the UI.
- **Auth shell** — sign-in page, route guards, and role checks before
  rendering; three demo users (admin, member, viewer) with one-click
  sign-in. No real backend, no password is checked.

## The design system

Tokens first, components second. Every colour, radius, spacing, and
type step lives in `src/design/tokens.ts` (mirrored as Tailwind v4
`@theme` custom properties in `src/index.css`), and components use
only those tokens. The library is 10 components — Button, Card, Input,
Select, Badge, Table, Modal, Toast, Tabs, Progress — each with
keyboard support, visible focus, and AA contrast, documented with
usage examples in `docs/DESIGN_SYSTEM.md`.

The token discipline paid off in Phase 5: the real-browser audit
found the lightest text token was used for 12px labels, and the fix
was a one-line token change, not a hunt through components.

## The AI grounding approach

The assistant never invents numbers. It builds a snapshot of the
workspace (KPIs, revenue series, cohorts, funnel, work items, cycles,
members, invites, plan) and answers from that snapshot only, with
citations naming the records used. When the snapshot has no data for a
question, it says so instead of guessing. The same snapshot feeds the
weekly report, so the report and the answers can never disagree. The
local engine is deterministic — the same question always returns the
same grounded answer — which is what makes it testable: 41 unit tests
cover the engine, and the E2E suite asks a real question in the
browser and checks the cited figure appears.

## Architecture

Three ideas borrowed from real products, as ideas only — no code was
copied, forked, or cloned from anything:

- **Provider abstraction** (from Refine): data, auth, and access
  control behind small typed interfaces, so the backend can be swapped
  without touching views. Views never call `fetch` directly.
- **Workspace hierarchy** (from Plane): Workspace → Projects → Work
  items, with cycles, modules, views, and pages.
- **Block-based workspace + AI copilot** (from AFFiNE): documents,
  boards, and databases as views of the same data, with an AI
  assistant layered on top; local-first demo data.

Full research notes: `docs/RESEARCH.md`. Phased plan:
`docs/PLAN.md`.

## The polyglot layer

The same workspace dataset is produced, served, computed, reported
on, and stored by five more languages — each doing a job the web app
cannot do alone, each tested, none of it dead code
(`docs/POLYGLOT.md`):

| Language | What it does | Size |
| -------- | ------------ | ---: |
| Rust (`cli/`) | `vantage-cli`: weekly/churn reports, analytics summary, record listings, `settings show`, `billing` | 1,508 lines |
| Go (`server/`) | Read-only JSON API over the dataset, `/api/analytics`, `/api/settings` + `/api/billing` | 690 lines + 449 test lines |
| C++ (`cpp/`) | Analytics library (revenue, retention, funnel) mirroring `src/analytics/analytics.ts` | 243 lines + 166 test lines |
| Python (`scripts/`) | Seed-data generator / ETL: the single source of truth, emitting `data/seed.json` and `db/seed.sql` | 591 lines |
| SQL (`db/`) | PostgreSQL schema for the whole data model, constraints, indexes, two views | 263 lines (+ 100-line seed) |

## Measurable outcomes

All numbers below were measured in this project on 3 December 2026 —
no estimates, no benchmarks from elsewhere.

### Delivery

- **5 phases shipped in one day**, each verified before the next
  began, plus a polyglot step and a README banner step: **10 commits**
  on `main`, one per phase/step, no half-broken tree at any point.
- **76 TypeScript source files under `src/`, 11,234 lines** (including
  tests); **133 tracked files** in the repo.

### Tests

- **230 unit tests, all passing** (Vitest + Testing Library).
- **20 Playwright E2E tests, all passing** (headless Chromium,
  production build): sign-in, dashboard → AI question, kanban
  create + move, CSV export, report download, command palette,
  settings save, plan switch as admin, member denied a plan switch,
  viewer denied at `/settings`.
- **Coverage (Vitest, v8): 95.03% statements, 95.03% lines, 84.91%
  branches, 84.54% functions.** Per layer: `src/projects` 100%,
  `src/settings` 100%, `src/team` 100%, `src/data` 99.41%,
  `src/ai` 97.71%, `src/pages` 93.91%, `src/analytics` 90.59%.
- Polyglot suites: Rust 15/15, Go 14/14, Python 21/21, C++ `make
  test` passing, SQL verified against live PostgreSQL 16.

### Accessibility

- **axe 0 violations in a real browser** (Playwright +
  @axe-core/playwright, WCAG 2.2 AA tags) on 10 views: Dashboard,
  Sign-in, AI Workspace, Analytics, Projects board, Projects
  cycles/list/modules tabs, Team as admin, Team as viewer, Settings
  as admin, Settings viewer denial. Full record:
  `docs/A11Y_BASELINE.md`.
- **Lighthouse Accessibility 100** on Dashboard and Analytics.
- The browser audit found **2 real violations the jsdom run had
  missed**, both fixed in this phase:
  1. `ink-faint` text at 3.09:1 used for 12px labels — token darkened
     to `#5f6b7a` (5.43:1 on white, 5.11:1 on surface-muted, 4.75:1
     on surface-sunken).
  2. Kanban move buttons failing WCAG 2.5.3 Label in Name — arrows
     hidden from assistive tech, disabled names now lead with the
     visible column name.
- **Lighthouse (production build, signed in as admin):**

  | Page | Performance | Accessibility | Best practices | SEO |
  | ---- | ----------: | ------------: | -------------: | --: |
  | Dashboard | 99 | 100 | 100 | 100 |
  | Analytics | 97 | 100 | 100 | 100 |

  The first run scored SEO 82 (no meta description, no robots.txt);
  both were fixed and the dashboard re-scored 100.
  Full record: `docs/LIGHTHOUSE.md`.

### Performance budget

- **JS bundle 375.15 kB (112.24 kB gzip), CSS 22.39 kB (5.30 kB
  gzip)** — measured from the production build. Enforced by
  `scripts/budget-check.mjs` (budgets: JS 500 kB, CSS 50 kB), run in
  CI after every build.

### Quality gates

- `npm run build` (tsc strict + Vite) passes; `npm run lint`
  (oxlint) reports **0 warnings, 0 errors**.
- CI (`.github/workflows/ci.yml`) runs lint + build + bundle budget
  + unit tests on every push and pull request to `main`.
- Content checks: zero non-English text, zero references to any
  previous username, no copied code, no third-party copyright lines,
  no GPL/AGPL code. MIT licence.

## What I would do next

- A real backend behind the provider interfaces (the Go server is the
  reference implementation) with the REST adapter the stub points at.
- A remote AI engine behind the environment key, keeping the local
  engine as the offline fallback.
- A/B testing on the dashboard layout — the one skill from the job
  board this project demonstrates only in the design, not in a live
  experiment.
- A calendar view for Projects (board, cycles, list, and modules are
  built; calendar was deliberately left out of Phase 4).
