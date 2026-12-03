![Vantage — AI-powered B2B SaaS Dashboard](assets/vantage-banner.png)

> **Vantage — one workspace, every answer.** ✨ An AI-powered B2B SaaS
> dashboard that puts a whole company on one screen: revenue, retention,
> projects, people, and an AI assistant that answers only from your real
> workspace data — with a citation for every number it gives you. 📊
>
> Built from scratch in React + TypeScript + Tailwind CSS, designed
> token-first, tested to 95% coverage, and accessible to WCAG 2.2 AA —
> in a real browser, not just on paper. 🚀
>
> [![MIT Licence](https://img.shields.io/badge/licence-MIT-blue.svg)](LICENSE)
> [![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev)
> [![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6.svg)](https://www.typescriptlang.org)
> [![Tailwind CSS v4](https://img.shields.io/badge/Tailwind_CSS-v4-06b6d4.svg)](https://tailwindcss.com)
> [![Tests — 230 unit + 20 E2E](https://img.shields.io/badge/tests-230_unit_%2B_20_E2E-brightgreen.svg)](docs/CASE_STUDY.md)
> [![Lighthouse — 99 / 100 / 100 / 100](https://img.shields.io/badge/Lighthouse-99_%7C_100_%7C_100_%7C_100-brightgreen.svg)](docs/LIGHTHOUSE.md)
> [![Axe — 0 violations](https://img.shields.io/badge/axe-0_violations-brightgreen.svg)](docs/A11Y_BASELINE.md)

## ✨ What Vantage is

Vantage is a complete, working B2B SaaS dashboard — the kind of product
a whole team lives in every day — built end to end as a portfolio piece:
research, design system, architecture, code, tests, and a case study
with real measured numbers. No backend, no secrets, no copied code:
everything runs on typed demo data behind clean provider interfaces,
ready for a real API to plug in.

## 🧭 Take the tour

### 🤖 AI Workspace — an assistant that shows its work

- **Grounded answers, with citations** — ask about revenue, churn,
  retention, the funnel, or project health and get an answer drawn
  only from workspace records, citing every record it uses. When the
  data is not there, it says so instead of guessing.
- **Saved prompts** — keep the questions you ask every week, run them
  in one click, rename or delete them.
- **Generated reports** — a weekly business summary and a churn-risk
  summary, downloadable as Markdown, built from the same snapshot as
  the answers so the two can never disagree.
- **⌨️ Command palette (Ctrl+K)** — jump to any page, run AI actions,
  and create work items without touching the mouse.
- **Provider-agnostic AI layer** — a local demo engine (rules +
  templates, no keys) today, a pluggable remote engine behind an
  environment key tomorrow. The key is never committed.

### 📈 Analytics — revenue, retention, funnel, exports

- **Revenue** — MRR $48,290, ARR $579,480, +70.0% over 12 months, on
  an original SVG bar chart with a data table as text alternative.
- **Retention** — a cohort table with month-1 retention averaging
  98.0%, consistent with the 2.1% churn KPI on the dashboard.
- **Funnel** — signup → trial → paid (4,820 → 2,940 → 1,284; 26.6%
  overall), with the final stage matching the Active workspaces KPI.
- **📥 Real CSV exports** for all three datasets, and a scheduled
  email-digest UI (daily / weekly / monthly — demo only, no email is
  ever sent).

### 🗂️ Projects kanban — board, cycles, burndown

- **Kanban board** — 12 work items across 4 projects, with keyboard
  move buttons first (aria-labelled, live-region announcements) and
  HTML5 drag-and-drop on the same logic, plus a create-work-item form.
- **Cycles with burndown** — sprints with an original SVG burndown
  chart (ideal vs actual) and a full data table as text alternative.
- **List and module views** — the same work items as a sortable table
  and as per-project progress roll-ups, always in sync with the board.

### 👥 Team — roles, invites, activity log

- **7 members, 3 roles** — admin, member, viewer — enforced by real
  route guards and re-checked in every handler, not just in the UI.
- **Invites with validation** — blank, malformed, duplicate-member,
  and duplicate-pending addresses are all rejected inline.
- **Roles & permissions matrix** grounded in the actual guards, and an
  **activity log** appended on every role change and invite.

### ⚙️ Settings & billing — the workspace, honestly demo

- **Workspace settings** — name, currency, time zone, validated inline
  and saved through the settings provider.
- **Plan & billing** — Growth plan, $49/month, renews 15 Jan 2027,
  with usage meters (6 of 10 seats, 1 of 3 workspaces) and an
  over-limit warning when a downgrade breaks the limit.
- **Plan switches are admin-only** and change only the local demo
  subscription — no payment is processed, no card is collected.

### 🎨 Design system — tokens first, components second

- **Design tokens as code** — every colour, radius, spacing, and type
  step in `src/design/tokens.ts`, mirrored as Tailwind v4 `@theme`
  properties. Change one token, change the whole product.
- **10 components** — Button, Card, Input, Select, Badge, Table,
  Modal, Toast, Tabs, Progress — each with keyboard support, visible
  focus, and AA contrast. Full inventory:
  [`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md).

### 🌍 Polyglot — the same dataset, five more languages

The workspace dataset is also produced, served, computed, reported on,
and stored by **Rust** (CLI report exporter), **Go** (JSON API server),
**C++** (analytics library), **Python** (seed-data generator / ETL),
and **SQL** (PostgreSQL schema) — each tested, none of it dead code.
Full detail: [`docs/POLYGLOT.md`](docs/POLYGLOT.md).

## 📖 Case study

The full story — the market research behind the project, the
architecture, the design system, the AI grounding approach, and every
measured outcome (test counts, coverage per layer, axe results,
Lighthouse scores, bundle sizes, polyglot line counts, commit
history) — is in [`docs/CASE_STUDY.md`](docs/CASE_STUDY.md).

## Why this project

A 3 December 2026 extraction of uiuxjobsboard.com (571 active jobs) found
employers asking, in 6 out of 6 postings opened, for: Figma, design systems
(tokens and components), prototyping, AI-assisted workflows and AI product
features, end-to-end case studies with measurable outcomes, accessibility
(WCAG), and A/B testing. The front-end stack they name is React /
TypeScript / Next.js / Tailwind — Flutter appears in 0 jobs on the board.
This project is the direct answer: an end-to-end, AI-assisted B2B SaaS
product with a documented design system, shipped as coded, accessible
React/TypeScript + Tailwind.

## Clean-room rule

This codebase is written from scratch by Ali Berrehail. Reference products
were studied for **architecture only** (see `docs/RESEARCH.md`): no code
was cloned, forked, or copied from any existing project, and there are no
third-party copyright lines or GPL/AGPL code in this repository. Licence:
MIT, Copyright (c) 2026 Ali Berrehail.

## Stack

- React 19 + TypeScript (strict) + Vite
- Tailwind CSS v4 (design tokens in `src/index.css` / `src/design/tokens.ts`)
- React Router v7 (client-side routing)
- Vitest + Playwright for testing (Phase 2 onwards)

## Polyglot

The same workspace dataset is produced, served, computed, reported
on, and stored by five more languages — each doing a job the web app
cannot do alone, each tested, none of it dead code:

- **Rust** (`cli/`) — `vantage-cli`: weekly/churn reports, analytics
  summary, record listings, `settings show` and `billing` over
  `data/seed.json`.
- **Go** (`server/`) — read-only JSON API over the dataset, plus
  pre-computed `/api/analytics` and `/api/settings` + `/api/billing`;
  the reference backend for the `RestDataProvider` stub.
- **C++** (`cpp/`) — analytics library (revenue, retention, funnel)
  mirroring `src/analytics/analytics.ts` exactly.
- **Python** (`scripts/`) — seed-data generator / ETL: the single
  source of truth, emitting `data/seed.json` and `db/seed.sql`.
- **SQL** (`db/`) — PostgreSQL schema for the whole data model, with
  constraints, indexes, and two views.

Full detail, per-language build/test commands, and line counts:
[`docs/POLYGLOT.md`](docs/POLYGLOT.md).

## Architecture (summary)

```
src/
  App.tsx            App shell: skip link, sidebar, header, routes
  components/        Sidebar, KpiCard, AiPanel, …
  pages/             Dashboard, Analytics, AI Workspace, Projects, Team, Settings
  data/              Data-provider abstraction (Phase 2) + demo dataset (Phase 1)
  design/            Design tokens (single source of truth)
  ai/                Provider-agnostic AI layer (Phase 3)
```

Key architectural ideas (borrowed as **ideas**, not code — see
`docs/RESEARCH.md`):

- **Provider abstraction** (from Refine): data, auth, and access control
  behind small typed interfaces, so the backend can be swapped without
  touching views.
- **Workspace hierarchy** (from Plane): Workspace → Projects → Work items,
  with cycles, modules, views, and pages.
- **Block-based workspace + AI copilot** (from AFFiNE): documents, boards,
  and databases as views of the same data, with an AI assistant layered
  on top; local-first demo data in Phase 1.

## Phased plan

| Phase | Builds | Status |
| ----- | ------ | ------ |
| 1 | Research, plan, design tokens, scaffold, dashboard slice | **Done — this run** |
| 2 | Design-system components, data layer, tests, a11y baseline | **Done — this run** |
| 3 | AI workspace: grounded assistant, saved prompts, command palette | **Done — this run** |
| 4 | Analytics (revenue, retention, funnel, CSV export, digest stub), projects (kanban), team & roles, settings, billing | Analytics **done** — projects **done** — team **done** — settings & billing **done** |
| 5 | Polish, E2E tests, WCAG AA audit, publish | **Done** — 20 Playwright E2E tests, Lighthouse 99/100/100/100, browser axe 0 violations, case study published |

Full detail, verification steps, and done-criteria per phase:
[`docs/PLAN.md`](docs/PLAN.md).

## Design system

Tokens, type scale, and component inventory:
[`docs/DESIGN_SYSTEM.md`](docs/DESIGN_SYSTEM.md). Every component ships
with keyboard support, visible focus, and AA contrast.

## Getting started

```bash
npm install
npm run dev     # local dev server
npm run build   # type-check + production build
npm run preview # serve the production build
```

## Author

Ali Berrehail — https://github.com/ali-berrehali

## Licence

MIT — see [`LICENSE`](LICENSE).
