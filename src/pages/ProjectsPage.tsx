/**
 * Projects page (Phase 4, route /projects).
 *
 * Four views of the same work-item data, read through the data
 * providers: a kanban board (keyboard move buttons first,
 * HTML5 drag-and-drop second), cycles with an original SVG burndown
 * chart plus a data table as text alternative, a list view, and
 * per-project module roll-ups. Moving a card updates the provider,
 * so the board, list, cycles, and modules all stay in sync.
 */

import { useEffect, useState, type DragEvent, type FormEvent } from 'react'
import { useAuth } from '../auth/useAuth'
import { Badge, Button, Input, Progress, Select, Table, Tabs } from '../components/ui'
import { useToast } from '../components/ui/useToast'
import type { Cycle, Project, WorkItem, WorkItemPriority, WorkItemStatus } from '../data/demo'
import { useData } from '../data/useData'
import { tokens } from '../design/tokens'
import {
  buildBurndown,
  computeModuleRollups,
  moveStatus,
  todayIso,
  WORK_ITEM_COLUMNS,
  WORK_ITEM_STATUS_LABELS,
  type Burndown,
} from '../projects'

const priorityTone: Record<WorkItemPriority, 'danger' | 'warning' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'neutral',
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

interface ProjectsData {
  projects: Project[]
  items: WorkItem[]
  cycles: Cycle[]
}

/* ------------------------------------------------------------------ */
/* Kanban card                                                         */
/* ------------------------------------------------------------------ */

function WorkItemCard({
  item,
  onMove,
}: {
  item: WorkItem
  onMove: (item: WorkItem, target: WorkItemStatus) => void
}) {
  const previous = moveStatus(item.status, 'previous')
  const next = moveStatus(item.status, 'next')
  return (
    <article
      aria-label={`${item.title}, ${WORK_ITEM_STATUS_LABELS[item.status]}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', item.id)
        event.dataTransfer.effectAllowed = 'move'
      }}
      className="rounded-lg border border-line bg-surface p-3 shadow-[var(--shadow-card)]"
    >
      <h3 className="text-sm font-semibold text-ink">{item.title}</h3>
      <p className="mt-1 text-xs text-ink-muted">{item.project}</p>
      <p className="mt-1 text-xs text-ink-muted">Assignee: {item.assignee}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Badge tone={priorityTone[item.priority]}>
          {item.priority} priority
        </Badge>
        <span className="text-xs text-ink-muted">Due {formatDate(item.dueDate)}</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button
          variant="ghost"
          size="sm"
          disabled={previous === null}
          onClick={() => previous && onMove(item, previous)}
          aria-label={
            previous
              ? `Move ${item.title} to ${WORK_ITEM_STATUS_LABELS[previous]}`
              : `${WORK_ITEM_STATUS_LABELS.todo}: ${item.title} is already in the first column`
          }
        >
          <span aria-hidden="true">← </span>
          {previous ? WORK_ITEM_STATUS_LABELS[previous] : 'To do'}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={next === null}
          onClick={() => next && onMove(item, next)}
          aria-label={
            next
              ? `Move ${item.title} to ${WORK_ITEM_STATUS_LABELS[next]}`
              : `${WORK_ITEM_STATUS_LABELS.done}: ${item.title} is already in the last column`
          }
        >
          {next ? WORK_ITEM_STATUS_LABELS[next] : 'Done'}
          <span aria-hidden="true"> →</span>
        </Button>
      </div>
    </article>
  )
}

/* ------------------------------------------------------------------ */
/* Burndown chart (original SVG, no chart library)                     */
/* ------------------------------------------------------------------ */

const BURNDOWN_WIDTH = 640
const BURNDOWN_HEIGHT = 220
const BURNDOWN_PAD = 32

function BurndownChart({ burndown }: { burndown: Burndown }) {
  const { points, total } = burndown
  const max = Math.max(1, total)
  const plotWidth = BURNDOWN_WIDTH - BURNDOWN_PAD * 2
  const plotHeight = BURNDOWN_HEIGHT - BURNDOWN_PAD * 2
  const x = (index: number) =>
    BURNDOWN_PAD + (points.length <= 1 ? 0 : (index / (points.length - 1)) * plotWidth)
  const y = (value: number) =>
    BURNDOWN_HEIGHT - BURNDOWN_PAD - (value / max) * plotHeight
  const idealPoints = points.map((p, i) => `${x(i)},${y(p.ideal)}`).join(' ')
  const actualPoints = points
    .map((p, i) => (p.actual === null ? null : `${x(i)},${y(p.actual)}`))
    .filter((p): p is string => p !== null)
    .join(' ')
  const knownActual = points.filter((p) => p.actual !== null)
  const lastKnown = knownActual[knownActual.length - 1]
  return (
    <svg
      viewBox={`0 0 ${BURNDOWN_WIDTH} ${BURNDOWN_HEIGHT}`}
      role="img"
      aria-label={
        `Burndown for ${burndown.cycle.name}: ${burndown.total} work items in scope, ` +
        `${burndown.done} done, ${burndown.remaining} remaining. ` +
        (lastKnown
          ? `Actual remaining work on ${lastKnown.date} is ${lastKnown.actual}.`
          : 'No actual progress is recorded yet.') +
        ' Full figures are in the table below.'
      }
      className="mt-4 w-full"
    >
      <line
        x1={BURNDOWN_PAD}
        y1={BURNDOWN_HEIGHT - BURNDOWN_PAD}
        x2={BURNDOWN_WIDTH - BURNDOWN_PAD}
        y2={BURNDOWN_HEIGHT - BURNDOWN_PAD}
        stroke={tokens.color.line}
      />
      <polyline
        points={idealPoints}
        fill="none"
        stroke={tokens.color.inkFaint}
        strokeWidth={2}
        strokeDasharray="6 4"
      >
        <title>Ideal remaining work, burning linearly to zero</title>
      </polyline>
      {actualPoints ? (
        <polyline
          points={actualPoints}
          fill="none"
          stroke={tokens.color.brand[500]}
          strokeWidth={2}
        >
          <title>Actual remaining work</title>
        </polyline>
      ) : null}
      {points.map((p, i) =>
        p.actual === null ? null : (
          <circle
            key={p.date}
            cx={x(i)}
            cy={y(p.actual)}
            r={3}
            fill={tokens.color.brand[500]}
          >
            <title>{`${p.label}: ${p.actual} remaining`}</title>
          </circle>
        ),
      )}
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export default function ProjectsPage() {
  const { projectProvider, workItemProvider, cycleProvider } = useData()
  const { user } = useAuth()
  const { toast } = useToast()
  const [data, setData] = useState<ProjectsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null)
  const [announcement, setAnnouncement] = useState('')
  const [newTitle, setNewTitle] = useState('')
  const [newProjectId, setNewProjectId] = useState('')
  const [newPriority, setNewPriority] = useState<WorkItemPriority>('medium')
  const [createError, setCreateError] = useState<string | null>(null)

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    const title = newTitle.trim()
    if (!title) {
      setCreateError('Give the work item a title.')
      return
    }
    const project =
      data?.projects.find((row) => row.id === newProjectId) ??
      data?.projects[0]
    if (!project) {
      setCreateError('No project is available yet.')
      return
    }
    try {
      const created = await workItemProvider.create({
        title,
        projectId: project.id,
        project: project.name,
        status: 'todo',
        assignee: user?.name ?? 'Unassigned',
        priority: newPriority,
        dueDate: todayIso(),
      })
      setData((current) =>
        current ? { ...current, items: [...current.items, created] } : current,
      )
      setNewTitle('')
      setCreateError(null)
      setAnnouncement(`Created ${title} in To do.`)
    } catch {
      setCreateError('Could not create the work item.')
    }
  }

  useEffect(() => {
    let cancelled = false
    Promise.all([
      projectProvider.list(),
      workItemProvider.list(),
      cycleProvider.list(),
    ])
      .then(([projectResult, itemResult, cycleResult]) => {
        if (cancelled) return
        setData({
          projects: projectResult.items,
          items: itemResult.items,
          cycles: cycleResult.items,
        })
        setSelectedCycleId((current) => current ?? cycleResult.items[0]?.id ?? null)
      })
      .catch(() => {
        if (!cancelled) setError('Could not load projects data.')
      })
    return () => {
      cancelled = true
    }
  }, [projectProvider, workItemProvider, cycleProvider])

  async function handleMove(item: WorkItem, target: WorkItemStatus) {
    try {
      const updated = await workItemProvider.update(item.id, {
        status: target,
        ...(target === 'done'
          ? { completedDate: todayIso() }
          : { completedDate: undefined }),
      })
      // A cleared completedDate must not linger on the local copy.
      const nextItem =
        target === 'done'
          ? updated
          : { ...updated, completedDate: undefined }
      setData((current) =>
        current
          ? {
              ...current,
              items: current.items.map((row) =>
                row.id === item.id ? nextItem : row,
              ),
            }
          : current,
      )
      setAnnouncement(
        `Moved ${item.title} to ${WORK_ITEM_STATUS_LABELS[target]}.`,
      )
    } catch {
      toast(`Could not move ${item.title}.`, { tone: 'error' })
    }
  }

  function handleDrop(event: DragEvent, target: WorkItemStatus) {
    event.preventDefault()
    const id = event.dataTransfer.getData('text/plain')
    const item = data?.items.find((row) => row.id === id)
    if (item && item.status !== target) {
      void handleMove(item, target)
    }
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
        Loading projects…
      </p>
    )
  }

  const rollups = computeModuleRollups(data.projects, data.items)
  const selectedCycle =
    data.cycles.find((cycle) => cycle.id === selectedCycleId) ?? data.cycles[0]
  const burndown = selectedCycle
    ? buildBurndown(selectedCycle, data.items, todayIso())
    : null

  const boardContent = (
    <div className="grid gap-4 lg:grid-cols-3">
      {WORK_ITEM_COLUMNS.map((column) => {
        const cards = data.items.filter((item) => item.status === column.status)
        return (
          <section
            key={column.status}
            aria-label={`${column.label} column, ${cards.length} work items`}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => handleDrop(event, column.status)}
            className="rounded-lg border border-line bg-surface-muted p-3"
          >
            <h2 className="px-1 pb-3 text-sm font-semibold text-ink">
              {column.label}{' '}
              <span className="font-normal text-ink-muted">({cards.length})</span>
            </h2>
            <ul className="space-y-3">
              {cards.map((item) => (
                <li key={item.id}>
                  <WorkItemCard item={item} onMove={handleMove} />
                </li>
              ))}
              {cards.length === 0 ? (
                <li className="rounded-lg border border-dashed border-line bg-surface px-3 py-6 text-center text-sm text-ink-muted">
                  No work items here yet. Drag a card here or use a card’s
                  move buttons.
                </li>
              ) : null}
            </ul>
          </section>
        )
      })}
    </div>
  )

  const cyclesContent = selectedCycle && burndown ? (
    <div className="space-y-4">
      <Select
        label="Cycle"
        value={selectedCycle.id}
        onChange={(event) => setSelectedCycleId(event.target.value)}
      >
        {data.cycles.map((cycle) => (
          <option key={cycle.id} value={cycle.id}>
            {cycle.name}
          </option>
        ))}
      </Select>
      <p className="text-sm text-ink-muted">
        {selectedCycle.name} runs {formatDate(selectedCycle.startDate)} to{' '}
        {formatDate(selectedCycle.endDate)} · status{' '}
        {burndown.status === 'not-started'
          ? 'not started yet'
          : burndown.status}
        . {burndown.total} work items in scope, {burndown.done} done,{' '}
        {burndown.remaining} remaining.
      </p>
      {burndown.total === 0 ? (
        <p role="status" className="text-sm text-ink-muted">
          This cycle has no work items yet, so the burndown is flat at zero
          remaining work.
        </p>
      ) : null}
      <BurndownChart burndown={burndown} />
      <div className="overflow-x-auto">
        <Table<Burndown['points'][number]>
          caption={`Burndown for ${selectedCycle.name}: ideal and actual remaining work per day`}
          columns={[
            { key: 'date', header: 'Date', sortable: true, render: (row) => formatDate(row.date) },
            {
              key: 'ideal',
              header: 'Ideal remaining',
              sortable: true,
              sortValue: (row) => row.ideal,
            },
            {
              key: 'actual',
              header: 'Actual remaining',
              sortable: true,
              sortValue: (row) => row.actual ?? -1,
              render: (row) => (row.actual === null ? 'Not yet known' : String(row.actual)),
            },
          ]}
          rows={burndown.points}
          rowKey={(row) => row.date}
        />
      </div>
      <p className="text-sm text-ink-muted">
        Ideal (dashed line) burns the scope down linearly to zero by the
        last day. Actual (solid line) counts items completed on or before
        each day; future days show “Not yet known”.
      </p>
    </div>
  ) : (
    <p className="text-sm text-ink-muted">No cycles are defined yet.</p>
  )

  const listContent = (
    <div className="overflow-x-auto">
      <Table<WorkItem>
        caption="All work items: title, project, status, assignee, priority, and due date"
        columns={[
          { key: 'title', header: 'Title', sortable: true },
          { key: 'project', header: 'Project', sortable: true },
          {
            key: 'status',
            header: 'Status',
            sortable: true,
            sortValue: (row) => WORK_ITEM_STATUS_LABELS[row.status],
            render: (row) => WORK_ITEM_STATUS_LABELS[row.status],
          },
          { key: 'assignee', header: 'Assignee', sortable: true },
          {
            key: 'priority',
            header: 'Priority',
            sortable: true,
            render: (row) => (
              <Badge tone={priorityTone[row.priority]}>{row.priority}</Badge>
            ),
          },
          {
            key: 'dueDate',
            header: 'Due date',
            sortable: true,
            sortValue: (row) => row.dueDate,
            render: (row) => formatDate(row.dueDate),
          },
        ]}
        rows={data.items}
        rowKey={(row) => row.id}
      />
    </div>
  )

  const modulesContent = (
    <div className="grid gap-4 sm:grid-cols-2">
      {rollups.map((rollup) => (
        <section
          key={rollup.project.id}
          aria-label={`${rollup.project.name} module progress`}
          className="rounded-lg border border-line bg-surface p-5 shadow-[var(--shadow-card)]"
        >
          <h2 className="text-base font-semibold text-ink">
            {rollup.project.name}
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            Owner {rollup.project.owner} · {rollup.project.health.replace('-', ' ')}
            , {rollup.project.status}
          </p>
          <div className="mt-3">
            <Progress
              value={rollup.percentComplete}
              label={`${rollup.project.name} progress: ${rollup.percentComplete}% complete`}
              displayValue={`${rollup.percentComplete}%`}
            />
          </div>
          <p className="mt-2 text-sm text-ink-muted">
            {rollup.done} of {rollup.total} work items done · {rollup.doing}{' '}
            doing · {rollup.todo} to do.
          </p>
        </section>
      ))}
    </div>
  )

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Projects</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Kanban board, cycles with burndown, list, and module progress —
          all on the same work items, on demo data.
        </p>
      </header>
      <p aria-live="polite" role="status" className="sr-only">
        {announcement}
      </p>
      <form
        onSubmit={handleCreate}
        aria-label="Create a work item"
        className="grid items-end gap-3 rounded-lg border border-line bg-surface p-4 sm:grid-cols-[1fr_12rem_9rem_auto]"
      >
        <Input
          label="New work item title"
          value={newTitle}
          onChange={(event) => {
            setNewTitle(event.target.value)
            setCreateError(null)
          }}
          placeholder="e.g. Draft the onboarding checklist"
          error={createError ?? undefined}
        />
        <Select
          label="Project"
          value={newProjectId || data.projects[0]?.id || ''}
          onChange={(event) => setNewProjectId(event.target.value)}
        >
          {data.projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.name}
            </option>
          ))}
        </Select>
        <Select
          label="Priority"
          value={newPriority}
          onChange={(event) =>
            setNewPriority(event.target.value as WorkItemPriority)
          }
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </Select>
        <Button type="submit">Add work item</Button>
      </form>
      <Tabs
        label="Project views"
        tabs={[
          { id: 'board', label: 'Board', content: boardContent },
          { id: 'cycles', label: 'Cycles', content: cyclesContent },
          { id: 'list', label: 'List', content: listContent },
          { id: 'modules', label: 'Modules', content: modulesContent },
        ]}
      />
    </div>
  )
}
