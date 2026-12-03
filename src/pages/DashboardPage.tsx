import AiPanel from '../components/AiPanel'
import KpiCard from '../components/KpiCard'
import { kpis, projects, revenueSeries } from '../data/demo'
import { tokens } from '../design/tokens'

const CHART_WIDTH = 640
const CHART_HEIGHT = 200
const CHART_PAD = 32

function buildChartPath(): { line: string; area: string; points: string } {
  const max = Math.max(...revenueSeries.map((p) => p.revenue))
  const min = Math.min(...revenueSeries.map((p) => p.revenue))
  const span = max - min
  const stepX = (CHART_WIDTH - CHART_PAD * 2) / (revenueSeries.length - 1)

  const coords = revenueSeries.map((point, i) => {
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

const healthLabel: Record<string, { text: string; className: string }> = {
  'on-track': { text: 'On track', className: 'bg-success-bg text-success' },
  'at-risk': { text: 'At risk', className: 'bg-warning-bg text-warning' },
  blocked: { text: 'Blocked', className: 'bg-danger-bg text-danger' },
}

export default function DashboardPage() {
  const chart = buildChartPath()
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

      <section
        aria-label="Top projects"
        className="overflow-hidden rounded-lg border border-line bg-surface shadow-[var(--shadow-card)]"
      >
        <h2 className="border-b border-line px-5 py-3 text-base font-semibold text-ink">
          Top projects
        </h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs text-ink-muted">
              <th scope="col" className="px-5 py-3 font-medium">Project</th>
              <th scope="col" className="px-5 py-3 font-medium">Owner</th>
              <th scope="col" className="px-5 py-3 font-medium">Status</th>
              <th scope="col" className="px-5 py-3 font-medium">Progress</th>
              <th scope="col" className="px-5 py-3 font-medium">Health</th>
            </tr>
          </thead>
          <tbody>
            {projects.map((project) => (
              <tr key={project.id} className="border-b border-line last:border-0">
                <td className="px-5 py-3 font-medium text-ink">{project.name}</td>
                <td className="px-5 py-3 text-ink-muted">{project.owner}</td>
                <td className="px-5 py-3 capitalize text-ink-muted">
                  {project.status}
                </td>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-2">
                    <div
                      role="progressbar"
                      aria-valuenow={project.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={`Progress of ${project.name}`}
                      className="h-2 w-24 overflow-hidden rounded-full bg-surface-sunken"
                    >
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                    <span className="text-xs text-ink-muted">
                      {project.progress}%
                    </span>
                  </div>
                </td>
                <td className="px-5 py-3">
                  <span
                    className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${healthLabel[project.health].className}`}
                  >
                    {healthLabel[project.health].text}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  )
}
