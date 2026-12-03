import type { Kpi } from '../data/demo'

/**
 * Single KPI card. The delta is always paired with a text hint so the
 * meaning never depends on colour alone (WCAG 1.4.1).
 */
export default function KpiCard({ kpi }: { kpi: Kpi }) {
  const positive = kpi.deltaDirection === 'up'
  const good = kpi.id === 'churn' ? !positive : positive

  return (
    <article
      aria-label={`${kpi.label}: ${kpi.value}, ${kpi.hint}`}
      className="rounded-lg border border-line bg-surface p-4 shadow-[var(--shadow-card)]"
    >
      <p className="text-sm font-medium text-ink-muted">{kpi.label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-ink">
        {kpi.value}
      </p>
      <p className="mt-1 text-sm">
        <span
          className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
            good
              ? 'bg-success-bg text-success-text'
              : 'bg-danger-bg text-danger-text'
          }`}
        >
          {kpi.delta}
        </span>{' '}
        <span className="text-xs text-ink-faint">vs last month</span>
      </p>
    </article>
  )
}
