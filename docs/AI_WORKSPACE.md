# AI Workspace — Phase 3

## Engines

The AI layer lives in `src/ai/` and is provider-agnostic: views talk to
the `AiProvider` interface (`generate(question, snapshot) -> AiAnswer`),
never to a model or HTTP client directly.

| Engine | File | Behaviour |
| ------ | ---- | --------- |
| Local demo engine (default) | `src/ai/localEngine.ts` | Deterministic, offline. Answers are computed from the workspace snapshot only; every figure comes from a cited record. No network calls, no API keys. |
| Remote engine (pluggable) | `src/ai/remoteEngine.ts` | Same interface, delegates to a remote chat-completions endpoint. Inert until configured. |

`createDefaultAiProvider()` (in `src/ai/index.ts`) returns the remote
engine when it is configured, otherwise the local demo engine.

## Grounding rule

An answer is grounded only in the workspace snapshot
(`src/ai/context.ts`: KPIs, revenue series, projects, loaded through
the same data providers the views use). If no record grounds the
question, the assistant says so (`NO_GROUNDING_TEXT`) instead of
inventing figures. Answers carry `citations` (record id, kind, label,
exact detail), rendered under the answer as "Sources".

## Remote engine configuration (never committed)

`.env` and `.env.*` are git-ignored (except `.env.example`). Copy
`.env.example` to `.env` locally and fill in your own key. No real key
is stored anywhere in this repository.

| Variable | Required | Purpose |
| -------- | -------- | ------- |
| `VITE_AI_API_KEY` | Yes, for remote | API key for the remote provider. |
| `VITE_AI_API_URL` | No | Chat-completions endpoint (default: `https://api.example.com/v1/chat/completions`, a placeholder — set a real endpoint before use). |
| `VITE_AI_MODEL` | No | Model name (default: `vantage-remote-1`). |

Without `VITE_AI_API_KEY`, `RemoteAiEngine.generate()` throws
`AiProviderNotConfiguredError` instead of silently falling back or
inventing answers.

## Saved prompts

Saved prompts (title + question text) are persisted in `localStorage`
under the key `vantage-saved-prompts-v1` (see `src/ai/savedPrompts.ts`).
Demo app, per-browser storage — nothing is sent to a server. Users can
save, rename, delete, and re-run prompts from the AI Workspace page.

## Reports

`src/ai/reports.ts` builds Markdown reports from the snapshot:

- Weekly business summary (`buildWeeklyReport`): KPIs, revenue growth,
  projects, and "what needs attention today".
- Churn-risk summary (`buildChurnRiskReport`): churn KPI plus an honest
  note that the workspace stores no per-account churn risk.

The AI Workspace page renders the report and offers it as a `.md`
file download (`downloadMarkdown`).

## Analytics grounding (Phase 4)

The snapshot also carries the analytics dataset (`cohorts`, `funnel`
— see `src/ai/context.ts`), loaded through the same providers the
Analytics page uses, so the assistant cites exactly the figures the
page shows: MRR $48,290, ARR $579,480, funnel conversion 26.6%
overall, average month-1 retention 98.0%. The local engine answers
funnel questions ("What is the funnel conversion rate?", trial,
signup) and retention questions ("How is retention doing?", cohort)
with `funnel` / `cohort` citations, and the weekly report has an
Analytics section with the same figures. When the snapshot has no
analytics data, the engine refuses instead of inventing figures.

The analytics computations live in `src/analytics/`:
`analytics.ts` (revenue summary, cohort retention, funnel rates),
`csv.ts` (CSV builders + `downloadCsv`, same pattern as
`downloadMarkdown`), `digest.ts` (scheduled-digest settings in
localStorage under `vantage-analytics-digest-v1` — demo/stub, no
email is ever sent).

## Command palette

`src/components/CommandPalette.tsx`, opened with Cmd/Ctrl+K from
anywhere in the app (global key handler in the app shell, `src/App.tsx`)
or by focusing the header search field. Searches pages, AI actions,
projects, and metrics. Keyboard: ArrowUp/ArrowDown to move, Enter to
run, Escape to close. AI actions deep-link into the AI Workspace via
router state (pre-filled question or report generation).

## Insights

"What needs attention today" (`src/ai/insights.ts`, rendered by
`src/components/AttentionInsights.tsx` on the Dashboard) is computed
from the snapshot with the same rules the local engine uses: blocked
projects (high), at-risk projects (high), paused projects (medium).
Each insight links to the underlying record's section.
