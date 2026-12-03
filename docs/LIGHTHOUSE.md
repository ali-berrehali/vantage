# Lighthouse results

Audited 3 December 2026 with lighthouse 13.7.0, headless Chromium
(cached build), against the production build served by `vite preview`
on http://localhost:4173, signed in as the admin demo user. Each page
was audited in its own run via `scripts/lighthouse.mjs`.

| Page | Performance | Accessibility | Best practices | SEO |
| ---- | ----------: | ------------: | -------------: | --: |
| Dashboard (`/`) | 99 | 100 | 100 | 100 |
| Analytics (`/analytics`) | 97 | 100 | 100 | 100 |

All four categories score ≥ 90 on both pages, meeting the Phase 5 bar.

## What was fixed during this audit

The first dashboard run scored SEO 82. Two gaps, both fixable:

- **No meta description** — added a `meta name="description"` to
  `index.html`.
- **No robots.txt** — added `public/robots.txt` (allow all), which Vite
  copies into the production build.

After those two changes the dashboard re-scored SEO 100 (performance
98 → 99 on the re-run; the other categories were already 100).
