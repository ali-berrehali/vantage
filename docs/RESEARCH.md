# Phase 1 — Research notes

**Method:** study public documentation and architecture write-ups of two
reference products plus one framework. Architecture and product concepts
only — no source code was read, copied, or reused. Everything in this
repository is written from scratch.

## 1. Refine — headless React framework for B2B admin panels

- What it is: an MIT-licensed, code-first React meta-framework for
  CRUD-heavy apps (admin panels, dashboards, B2B apps). Headless core plus
  optional UI adapters.
- Architecture: everything hangs off a `<Refine />` component configured
  with **providers**, each a small typed contract:
  - `dataProvider` — list/getOne/create/update/delete, filters, sorting,
    pagination (REST, GraphQL, Supabase, Strapi, and more).
  - `authProvider` — login/logout, identity, tokens.
  - `accessControlProvider` — RBAC checks before rendering nav items,
    buttons, or columns.
  - `routerProvider`, `liveProvider` (real-time), `notificationProvider`,
    `i18nProvider`.
  - Consumed through hooks (`useTable`, `useList`, `useForm`, `useCan`)
    built on TanStack Query (caching, invalidation, optimistic updates).
- Lesson taken (idea, not code): **decouple the data layer from the UI**.
  Our data layer will be a small typed provider interface so the backend
  can be swapped (local demo data → REST → Supabase) without touching
  views, and access control will be checked before rendering, not after.
- Sources:
  - https://dev.to/refine/refineweek-pilot-refine-architecture-dg3
  - https://stackitfast.com/project/refine

## 2. Plane — open-source B2B project management (Jira/Linear class)

- What it is: a B2B SaaS workspace for planning and tracking work.
  Community Edition is AGPL-3.0 — studied for architecture only; no code
  taken, and our licence stays MIT because our code is original.
- Data model (the part we studied closely):
  - **Workspace** (one per organization) → **Projects** → **Work items**
    (tasks with state, assignee, priority, labels, sub-items).
  - **Cycles** — time-boxed sprints with start/end dates, velocity and
    burndown analytics.
  - **Modules** — feature-based groups with their own lead, members, and
    progress; one item can sit in several modules.
  - **Views** — saved filters/layouts (kanban, list, calendar, Gantt).
  - **Pages** — docs/specs that can turn into work items; **Wiki** at
    workspace level; **Intake** — a triage queue for incoming requests.
  - **Teamspaces** — group projects by team with their own views/pages.
- Technical shape: monorepo of six deployable apps (web SPA, admin,
  public space view, Django API, live collaboration server, proxy) plus
  shared packages; frontend is a client-side React + Vite SPA with
  observable stores; real-time collaboration via a CRDT server
  (HocusPocus/Yjs); background jobs via Celery/RabbitMQ; PostgreSQL,
  Valkey, S3-compatible storage.
- Lesson taken (idea, not code): **the workspace hierarchy** above is the
  data model for our Projects section (Phase 4), and **cycles + modules**
  give us sprint planning and feature grouping without inventing a new
  model. We implement it in TypeScript/React with our own stores — no
  Django, no copied backend.
- Sources:
  - https://docs.plane.so/introduction/core-concepts
  - https://openapps.pro/apps/plane

## 3. AFFiNE — open-source AI workspace (docs + whiteboards + databases)

- What it is: a local-first workspace merging rich documents, infinite
  whiteboards, and databases into one interface, with an AI copilot
  add-on. Editor (BlockSuite) is MIT; backend server is under a
  proprietary EE licence — again, studied for architecture only.
- Architecture:
  - **BlockSuite** — a block-tree editor framework: every piece of content
    (text, image, code, database row, embed) is a first-class block; docs,
    canvas, and tables are **views of the same underlying block data**.
  - **Local-first + CRDT sync** — data lives on-device by default; sync
    via Yjs-compatible CRDTs (y-octo); optional cloud sync.
  - **Backend** — NestJS + PostgreSQL (Prisma) + Redis/BullMQ + Socket.io,
    GraphQL API; plugin system activates AI, payments, and licences.
  - **AFFiNE AI** — multimodal copilot inside docs and canvas: summarize
    to mind maps, turn outlines into slides, generate diagrams, assist
    writing and planning.
- Lesson taken (idea, not code): **one data model, many views** (a project
  is a board, a list, and a doc at once) and **AI as a layer over workspace
  data** — the assistant answers from the user's own data and can act on
  it (summarize, draft, plan). Our Phase 3 AI layer copies this *pattern*
  with our own provider-agnostic interface and a local demo engine first.
- Sources:
  - https://betterstack.com/community/guides/linux/affine/?format=markdown
  - https://openapps.pro/apps/affine

## What we borrow — and what we do not

Borrowed (concepts): provider abstraction for data/auth/access control;
workspace → project → work-item hierarchy with cycles/modules/views;
one-data-many-views; AI copilot layered over workspace data.

Not taken: any source code, any UI copy, any third-party copyright line,
any GPL/AGPL-licensed code. The stack is intentionally different from the
references (React + Vite + Tailwind, our own stores, our own design
tokens) so the result is unambiguously original work.
