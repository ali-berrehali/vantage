import { useEffect, useState } from 'react'
import AiPanel from '../components/AiPanel'
import AttentionInsights from '../components/AttentionInsights'
import KpiCard from '../components/KpiCard'
import { Badge, Progress, Table } from '../components/ui'
import type { Kpi, Project, RevenuePoint } from '../data/demo'
import { useData } from '../data/useData'
import { tokens } from '../design/tokens'

const CHART_WIDTH = 640
const CHART_HEIGHT = 200
const CHART_PAD = 32

function buildChartPath(series: RevenuePoint[]): {
  line: string
  area: string
  points: string
} {
  const max = Math.max(...series.map((p) => p.revenue))
  const min = Math.min(...series.map((p) => p.revenue))
  const span = max - min
  const stepX = (CHART_WIDTH - CHART_PAD * 2) / (series.length - 1)

  const coords = series.map((point, i) => {
    const x = CHART_PAD + i * stepX
    const y =
      CHART_PAD +
      (1 - (point.revenue - min) / span) * (CHART_HEIGHT - CHART_PAD * 2)
    return { x, y }
  })

  const line = coords
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ')
  const area = `${line} L${coords[coords.length - 1].x.toFixed(1)},${
    CHART_HEIGHT - CHART_PAD
  } L${CHART_PAD},${CHART_HEIGHT - CHART_PAD} Z`
  const points = coords
    .map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`)
    .join(' ')

  return { line, area, points }
}

const healthTone: Record<
  Project['health'],
  { tone: 'success' | 'warning' | 'danger'; text: string }
> = {
  'on-track': { tone: 'success', text: 'On track' },
  'at-risk': { tone: 'warning', text: 'At risk' },
  blocked: { tone: 'danger', text: 'Blocked' },
}

interface DashboardData {
  kpis: Kpi[]
  revenue: RevenuePoint[]
  projects: Project[]
}

/**
 * Dashboard page. All data comes through the data providers (useData) —
 * this view never touches the raw demo arrays.
 */
export default function DashboardPage() {
  const { kpiProvider, revenueProvider, projectProvider } = useData()
  const [data, setData] = useState<DashboardData | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([
      kpiProvider.list(),
      revenueProvider.list(),
      projectProvider.list({ sortBy: 'progress', sortDirection: 'desc' }),
    ])
      .then(([kpiResult, revenueResult, projectResult]) => {
        if (cancelled) return
        setData({
          kpis: kpiResult.items,
          revenue: revenueResult.items,
          projects: projectResult.items,
        })
      })
      .catch(() => {
        if (!cancelled) setError('Could not load dashboard data.')
      })
    return () => {
      cancelled = true
    }
  }, [kpiProvider, revenueProvider, projectProvider])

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
        Loading dashboard…
      </p>
    )
  }

  const { kpis, revenue: revenueSeries, projects } = data
  const chart = buildChartPath(revenueSeries)
  const first = revenueSeries[0]
  const last = revenueSeries[revenueSeries.length - 1]

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">
          Good afternoon, Ali
        </h1>
        <p className="mt-1 text-sm text-ink-muted">
          Here is what is happening across your workspaces today.
        </p>
      </header>

      <section aria-label="Key metrics" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard key={kpi.id} kpi={kpi} />
        ))}
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <section
          aria-label="Revenue trend"
          className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)] xl:col-span-2"
        >
          <div className="flex items-baseline justify-between">
            <h2 className="text-base font-semibold text-ink">Revenue trend</h2>
            <p className="text-xs text-ink-muted">Last 12 months · demo data</p>
          </div>
          <svg
            viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
            role="img"
            aria-label={`Revenue grew from $${first.revenue.toLocaleString()} in ${first.month} to $${last.revenue.toLocaleString()} in ${last.month}, with steady growth and no down months.`}
            className="mt-4 w-full"
          >
            <path d={chart.area} fill={tokens.color.brand[500]} opacity={0.08} />
            <path
              d={chart.line}
              fill="none"
              stroke={tokens.color.brand[500]}
              strokeWidth={2.5}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <polyline points={chart.points} fill="none" stroke="none" />
            {revenueSeries.map((point, i) => {
              const max = Math.max(...revenueSeries.map((p) => p.revenue))
              const min = Math.min(...revenueSeries.map((p) => p.revenue))
              const span = max - min
              const stepX =
                (CHART_WIDTH - CHART_PAD * 2) / (revenueSeries.length - 1)
              const cx = CHART_PAD + i * stepX
              const cy =
                CHART_PAD +
                (1 - (point.revenue - min) / span) *
                  (CHART_HEIGHT - CHART_PAD * 2)
              return (
                <circle
                  key={point.month}
                  cx={cx}
                  cy={cy}
                  r={3.5}
                  fill={tokens.color.surface}
                  stroke={tokens.color.brand[500]}
                  strokeWidth={2}
                >
                  <title>{`${point.month}: $${point.revenue.toLocaleString()}`}</title>
                </circle>
              )
            })}
          </svg>
          <div
            aria-hidden="true"
            className="mt-1 flex justify-between text-xs text-ink-faint"
          >
            {revenueSeries.map((point) => (
              <span key={point.month}>{point.month}</span>
            ))}
          </div>
        </section>

        <AiPanel />
      </div>

      <AttentionInsights
        snapshot={{ kpis, revenue: revenueSeries, projects }}
      />

      <section
        aria-label="Top projects"
        className="overflow-hidden rounded-lg border border-line bg-surface shadow-[var(--shadow-card)]"
      >
        <h2 className="border-b border-line px-5 py-3 text-base font-semibold text-ink">
          Top projects
        </h2>
        <Table<Project>
          caption="Top projects, sorted by progress"
          columns={[
            {
              key: 'name',
              header: 'Project',
              sortable: true,
              render: (project) => (
                <span className="font-medium text-ink">{project.name}</span>
              ),
            },
            { key: 'owner', header: 'Owner', sortable: true },
            {
              key: 'status',
              header: 'Status',
              render: (project) => (
                <span className="capitalize text-ink-muted">
                  {project.status}
                </span>
              ),
            },
            {
              key: 'progress',
              header: 'Progress',
              sortable: true,
              render: (project) => (
                <Progress
                  value={project.progress}
                  label={`Progress of ${project.name}`}
                />
              ),
            },
            {
              key: 'health',
              header: 'Health',
              render: (project) => (
                <Badge tone={healthTone[project.health].tone}>
                  {healthTone[project.health].text}
                </Badge>
              ),
            },
          ]}
          rows={projects}
          rowKey={(project) => project.id}
        />
      </section>
    </div>
  )
}
