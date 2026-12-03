# End-to-end tests (Phase 5)

Playwright E2E tests for the core flows, run against the production
build served by `vite preview`. They run locally, not in CI (CI runs
build + lint + unit tests + bundle budget — see
`.github/workflows/ci.yml`).

```bash
npm run build
npm run test:e2e        # starts vite preview itself, runs all specs
```

## What is covered

- `flows.spec.ts` — sign-in (email + one-click demo users, unknown
  email error), dashboard → AI Workspace grounded question with
  citations, create + move a kanban card, Analytics CSV export, AI
  weekly-report download, command palette (Ctrl+K) navigation.
- `settings.spec.ts` — settings save + validation, plan switch as
  admin, plan buttons disabled for members, viewer denied at
  `/settings`, viewer read-only Team page.
- `a11y.spec.ts` — axe in real Chromium (WCAG 2.2 AA tags) over
  Dashboard, Analytics, AI Workspace, Projects (board + all tabs),
  Team (admin + viewer), Settings (admin + viewer denial), Sign-in.
  Results: `docs/A11Y_BASELINE.md`.

## Browser setup

Playwright uses the cached Chromium build instead of downloading one:
`playwright.config.ts` points `launchOptions.executablePath` at
`~/.cache/ms-playwright/chromium-1148/chrome-linux/chrome` (override
with `PLAYWRIGHT_CHROMIUM_PATH`). If the cache is empty on a new
machine, run `npx playwright install chromium` once.
