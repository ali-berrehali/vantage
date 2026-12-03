![Vantage — AI-powered B2B SaaS Dashboard](assets/vantage-banner.png)

Vantage is an AI-powered B2B SaaS dashboard (AI workspace), built **from
scratch** in React + TypeScript + Tailwind CSS. One workspace for a whole
company: revenue and product analytics, projects, team, and an AI assistant
grounded in workspace data.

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
| 5 | Polish, E2E tests, WCAG AA audit, publish | Planned |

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
