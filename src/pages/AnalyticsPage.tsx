/**
 * Analytics page (Phase 4, route /analytics).
 *
 * Revenue, retention, and funnel analytics on the demo dataset, all
 * read through the data providers. Every chart has a text alternative
 * (an accompanying data table) and every dataset exports as a real
 * CSV file. The scheduled digest section stores settings in
 * localStorage only — a labelled demo/stub, no email is ever sent.
 */

import { useEffect, useState, type FormEvent } from 'react'
import {
  averageRetention,
  buildCohortCsv,
  buildFunnelCsv,
  buildRevenueCsv,
  computeCohortRetention,
  computeFunnelRates,
  computeRevenueSummary,
  downloadCsv,
  loadDigestSettings,
  parseRecipients,
  saveDigestSettings,
  type DigestFrequency,
  type DigestSettings,
} from '../analytics'
import KpiCard from '../components/KpiCard'
import { Button, Input, Select, Table } from '../components/ui'
import { useToast } from '../components/ui/useToast'
import type { Cohort, FunnelStage, Kpi, RevenuePoint } from '../data/demo'
import { useData } from '../data/useData'
import { tokens } from '../design/tokens'

const money = (n: number) => `$${n.toLocaleString('en-US')}`
const moneyWhole = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

/* ------------------------------------------------------------------ */
/* Revenue bar chart (original SVG, no chart library)                  */
/* ------------------------------------------------------------------ */

const BAR_CHART_WIDTH = 640
const BAR_CHART_HEIGHT = 220
const BAR_CHART_PAD = 32

function RevenueBarChart({ series }: { series: RevenuePoint[] }) {
  const max = Math.max(...series.map((p) => p.revenue))
  const slot = (BAR_CHART_WIDTH - BAR_CHART_PAD * 2) / series.length
  const barWidth = Math.min(36, slot * 0.6)
  const first = series[0]
  const last = series[series.length - 1]
  return (
    <>
      <svg
        viewBox={`0 0 ${BAR_CHART_WIDTH} ${BAR_CHART_HEIGHT}`}
        role="img"
        aria-label={`Monthly revenue bars: revenue grew from ${money(first.revenue)} in ${first.month} to ${money(last.revenue)} in ${last.month}. Full figures are in the table below.`}
        className="mt-4 w-full"
      >
        {series.map((point, i) => {
          const height =
            (point.revenue / max) * (BAR_CHART_HEIGHT - BAR_CHART_PAD * 2)
          const x = BAR_CHART_PAD + i * slot + (slot - barWidth) / 2
          const y = BAR_CHART_HEIGHT - BAR_CHART_PAD - height
          return (
            <rect
              key={point.id}
              x={x}
              y={y}
              width={barWidth}
              height={height}
              rx={3}
              fill={tokens.color.brand[500]}
            >
              <title>{`${point.month}: ${money(point.revenue)}`}</title>
            </rect>
          )
        })}
      </svg>
      <div
        aria-hidden="true"
        className="mt-1 flex justify-between text-xs text-ink-faint"
      >
        {series.map((point) => (
          <span key={point.id} className="flex-1 text-center">
            {point.month}
          </span>
        ))}
      </div>
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Funnel chart (original SVG, no chart library)                       */
/* ------------------------------------------------------------------ */

function FunnelChart({ stages }: { stages: FunnelStage[] }) {
  const rates = computeFunnelRates(stages)
  const max = Math.max(...stages.map((s) => s.count))
  const width = 640
  const rowHeight = 48
  const height = rates.length * rowHeight + 16
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`Signup funnel: ${rates.map((r) => `${r.stage} ${r.count.toLocaleString('en-US')} (${r.rateOverall}% of signups)`).join(', ')}. Full figures are in the table below.`}
      className="mt-4 w-full"
    >
      {rates.map((rate, i) => {
        const barWidth = Math.max(8, (rate.count / max) * (width - 220))
        const y = 8 + i * rowHeight
        return (
          <g key={rate.stage}>
            <text
              x={0}
              y={y + 20}
              fontSize={13}
              fill={tokens.color.inkMuted}
            >
              {rate.stage}
            </text>
            <rect
              x={200}
              y={y}
              width={barWidth}
              height={28}
              rx={4}
              fill={tokens.color.brand[500]}
            >
              <title>{`${rate.stage}: ${rate.count.toLocaleString('en-US')} (${rate.rateOverall}% of signups)`}</title>
            </rect>
            <text
              x={200 + barWidth + 8}
              y={y + 19}
              fontSize={13}
              fontWeight={600}
              fill={tokens.color.ink}
            >
              {rate.count.toLocaleString('en-US')} · {rate.rateOverall}%
            </text>
          </g>
        )
      })}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

interface AnalyticsData {
  kpis: Kpi[]
  revenue: RevenuePoint[]
  cohorts: Cohort[]
  funnel: FunnelStage[]
}

export default function AnalyticsPage() {
  const { kpiProvider, revenueProvider, cohortProvider, funnelProvider } = useData()
  const { toast } = useToast()
  const [data, setData] = useState<AnalyticsData | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [digest, setDigest] = useState<DigestSettings>(() => loadDigestSettings())
  const [frequency, setFrequency] = useState<DigestFrequency>(digest.frequency)
  const [recipientsText, setRecipientsText] = useState(
    digest.recipients.join(', '),
  )
  const [digestError, setDigestError] = useState<string | null>(null)
  const [digestSaved, setDigestSaved] = useState(digest.recipients.length > 0)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      kpiProvider.list(),
      revenueProvider.list(),
      cohortProvider.list(),
      funnelProvider.list(),
    ])
      .then(([kpiResult, revenueResult, cohortResult, funnelResult]) => {
        if (cancelled) return
        setData({
          kpis: kpiResult.items,
          revenue: revenueResult.items,
          cohorts: cohortResult.items,
          funnel: funnelResult.items,
        })
      })
      .catch(() => {
        if (!cancelled) setError('Could not load analytics data.')
      })
    return () => {
      cancelled = true
    }
  }, [kpiProvider, revenueProvider, cohortProvider, funnelProvider])

  function handleExport(kind: 'revenue' | 'cohort' | 'funnel') {
    if (!data) return
    const csvExport =
      kind === 'revenue'
        ? buildRevenueCsv(data.revenue)
        : kind === 'cohort'
          ? buildCohortCsv(data.cohorts)
          : buildFunnelCsv(data.funnel)
    if (downloadCsv(csvExport)) {
      toast(`Downloaded ${csvExport.filename}`, { tone: 'success' })
    } else {
      toast('Download is not available in this browser.', { tone: 'error' })
    }
  }

  function handleSaveDigest(event: FormEvent) {
    event.preventDefault()
    const result = saveDigestSettings({
      frequency,
      recipients: parseRecipients(recipientsText),
    })
    if (!result.ok) {
      setDigestError(result.error ?? 'Could not save the digest settings.')
      setDigestSaved(false)
      return
    }
    setDigest(result.settings)
    setDigestError(null)
    setDigestSaved(true)
    toast('Digest settings saved', { tone: 'success' })
  }

  if (error) {
    return (
      <div role="alert" className="py-16 text-center">
        <h1 className="text-xl font-bold text-ink">Something went wrong</h1>
        <p className="mt-2 text-sm text-ink-muted">{error}</p>
      </div>
    )
  }

  if (!data) {
    return (
      <p aria-busy="true" className="py-16 text-center text-sm text-ink-muted">
        Loading analytics…
      </p>
    )
  }

  const summary = computeRevenueSummary(data.revenue)
  const retentionRows = computeCohortRetention(data.cohorts)
  const month1Retention = averageRetention(retentionRows, 1)
  const funnelRates = computeFunnelRates(data.funnel)
  const maxMonths = retentionRows.reduce(
    (max, row) => Math.max(max, row.months.length),
    0,
  )
  const revenueKpis: Kpi[] = [
    {
      id: 'analytics-mrr',
      label: 'Monthly recurring revenue',
      value: summary.mrr === null ? 'n/a' : money(summary.mrr),
      delta: '+12.4%',
      deltaDirection: 'up',
      hint: 'Latest month of the revenue series',
    },
    {
      id: 'analytics-arr',
      label: 'Annual recurring revenue',
      value: summary.arr === null ? 'n/a' : money(summary.arr),
      delta: 'MRR × 12',
      deltaDirection: 'up',
      hint: 'Annualized run rate from the latest month',
    },
    {
      id: 'analytics-total',
      label: 'Total revenue, 12 months',
      value: money(summary.total),
      delta: `${moneyWhole(summary.average)}/mo avg`,
      deltaDirection: 'up',
      hint: 'Sum of monthly revenue over the series',
    },
    {
      id: 'analytics-growth',
      label: 'Revenue growth, 12 months',
      value:
        summary.growthPct === null ? 'n/a' : `+${summary.growthPct.toFixed(1)}%`,
      delta: `${money(summary.first?.revenue ?? 0)} → ${money(summary.last?.revenue ?? 0)}`,
      deltaDirection: 'up',
      hint: 'Growth from the first to the latest month',
    },
  ]

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Analytics</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Revenue, retention, and funnel on demo data — the same figures
          the AI assistant cites.
        </p>
      </header>

      <section
        aria-label="Revenue summary"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {revenueKpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </section>

      <section
        aria-label="Revenue trend"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Revenue trend</h2>
          <p className="text-xs text-ink-muted">Last 12 months · demo data</p>
        </div>
        <RevenueBarChart series={data.revenue} />
        <div className="mt-4 overflow-x-auto">
          <Table<RevenuePoint>
            caption="Monthly revenue, last 12 months"
            columns={[
              { key: 'month', header: 'Month', sortable: true },
              {
                key: 'revenue',
                header: 'Revenue (USD)',
                sortable: true,
                sortValue: (point) => point.revenue,
                render: (point) => money(point.revenue),
              },
            ]}
            rows={data.revenue}
            rowKey={(point) => point.id}
          />
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Total {money(summary.total)} · average {moneyWhole(summary.average)}{' '}
          per month.
        </p>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => handleExport('revenue')}>
            Export revenue CSV
          </Button>
        </div>
      </section>

      <section
        aria-label="Cohort retention"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Cohort retention</h2>
          <p className="text-xs text-ink-muted">Monthly cohorts · demo data</p>
        </div>
        <p className="mt-1 text-sm text-ink-muted">
          Share of each signup cohort still subscribed in the months after
          signup. Month 0 is always 100%. Average month-1 retention is{' '}
          {month1Retention === null ? 'not recorded' : `${month1Retention}%`},
          consistent with the 2.1% monthly churn rate.
        </p>
        <div className="mt-4 overflow-x-auto">
          <Table
            caption="Cohort retention: percentage of each monthly signup cohort still subscribed in later months"
            columns={[
              { key: 'cohort', header: 'Cohort', sortable: true },
              {
                key: 'customers',
                header: 'Customers',
                sortable: true,
                sortValue: (row) => row.customers,
              },
              ...Array.from({ length: maxMonths }, (_, month) => ({
                key: `month-${month}`,
                header: `Month ${month}`,
                render: (row: (typeof retentionRows)[number]) => {
                  const value = row.months[month]
                  return value === null ? '—' : `${value}%`
                },
              })),
            ]}
            rows={retentionRows}
            rowKey={(row) => row.cohort}
          />
        </div>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => handleExport('cohort')}>
            Export retention CSV
          </Button>
        </div>
      </section>

      <section
        aria-label="Signup funnel"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-base font-semibold text-ink">Signup funnel</h2>
          <p className="text-xs text-ink-muted">Signup → trial → paid · demo data</p>
        </div>
        <FunnelChart stages={data.funnel} />
        <div className="mt-4 overflow-x-auto">
          <Table
            caption="Signup to paid funnel: stage counts and conversion rates"
            columns={[
              { key: 'stage', header: 'Stage', sortable: true },
              {
                key: 'count',
                header: 'Count',
                sortable: true,
                sortValue: (row) => row.count,
                render: (row) => row.count.toLocaleString('en-US'),
              },
              {
                key: 'rateFromPrevious',
                header: 'From previous stage',
                sortable: true,
                sortValue: (row) => row.rateFromPrevious ?? -1,
                render: (row) =>
                  row.rateFromPrevious === null ? '—' : `${row.rateFromPrevious}%`,
              },
              {
                key: 'rateOverall',
                header: 'Of all signups',
                sortable: true,
                sortValue: (row) => row.rateOverall,
                render: (row) => `${row.rateOverall}%`,
              },
            ]}
            rows={funnelRates}
            rowKey={(row) => row.stage}
          />
        </div>
        <p className="mt-3 text-sm text-ink-muted">
          Overall signup-to-paid conversion:{' '}
          {funnelRates.length === 0
            ? 'not recorded'
            : `${funnelRates[funnelRates.length - 1].rateOverall}%`}{' '}
          — the {data.funnel[data.funnel.length - 1]?.count.toLocaleString('en-US') ?? 0}{' '}
          paying customers match the “Active workspaces” KPI.
        </p>
        <div className="mt-4">
          <Button variant="secondary" onClick={() => handleExport('funnel')}>
            Export funnel CSV
          </Button>
        </div>
      </section>

      <section
        aria-label="Scheduled digest"
        className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
      >
        <h2 className="text-base font-semibold text-ink">Scheduled digest</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Pick how often the analytics digest goes out and who receives it.
          <strong className="font-semibold text-ink"> Demo only — no email is ever sent.</strong>{' '}
          These settings are stored in this browser only; a real backend
          would read them and send the digest.
        </p>
        <form onSubmit={handleSaveDigest} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Select
            label="Digest frequency"
            value={frequency}
            onChange={(event) =>
              setFrequency(event.target.value as DigestFrequency)
            }
          >
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </Select>
          <Input
            label="Recipients"
            type="text"
            inputMode="email"
            value={recipientsText}
            onChange={(event) => setRecipientsText(event.target.value)}
            placeholder="team@example.com, finance@example.com"
            hint="Comma-separated email addresses."
            error={digestError ?? undefined}
          />
          <div className="sm:col-span-2">
            <Button type="submit">Save digest settings</Button>
            {digestSaved ? (
              <p role="status" className="mt-2 text-sm text-success-text">
                Digest saved: {digest.frequency}, to{' '}
                {digest.recipients.join(', ')}. No email will be sent — this
                is a demo setting.
              </p>
            ) : null}
          </div>
        </form>
      </section>
    </div>
  )
}
