/**
 * "What needs attention today" (Phase 3).
 *
 * AI-derived insights computed from workspace data by `computeInsights`
 * (src/ai/insights.ts). Each insight links to the underlying record's
 * section so the user can act on it.
 */

import { Link } from 'react-router-dom'
import { computeInsights } from '../ai/insights'
import type { WorkspaceSnapshot } from '../ai/types'
import { Badge } from './ui'

export default function AttentionInsights({
  snapshot,
}: {
  snapshot: WorkspaceSnapshot
}) {
  const insights = computeInsights(snapshot)
  return (
    <section
      aria-label="What needs attention today"
      className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
    >
      <h2 className="text-base font-semibold text-ink">
        What needs attention today
      </h2>
      <p className="mt-1 text-xs text-ink-muted">
        Computed from workspace data by the local AI engine.
      </p>
      {insights.length === 0 ? (
        <p className="mt-4 text-sm text-ink-muted">
          Nothing needs attention: every project is on track.
        </p>
      ) : (
        <ul className="mt-4 space-y-3">
          {insights.map((insight) => (
            <li
              key={insight.id}
              className="flex items-start justify-between gap-4 border-t border-line pt-3 first:border-t-0 first:pt-0"
            >
              <div>
                <p className="flex items-center gap-2 text-sm font-medium text-ink">
                  <Badge tone={insight.severity === 'high' ? 'danger' : 'warning'}>
                    {insight.severity === 'high' ? 'High' : 'Medium'}
                  </Badge>
                  {insight.title}
                </p>
                <p className="mt-1 text-sm text-ink-muted">{insight.detail}</p>
              </div>
              <Link
                to={insight.link}
                className="shrink-0 text-sm font-medium text-brand-700 hover:underline"
              >
                View record
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
