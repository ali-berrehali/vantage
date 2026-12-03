/**
 * Cycle burndown (Phase 4, projects).
 *
 * Pure functions over a cycle and its work items. One point per day
 * from the cycle start to its end (inclusive): the ideal line burns
 * the scope down linearly to zero, and the actual line counts the
 * items completed on or before each day.
 *
 * Edge cases, all handled explicitly:
 * - Empty cycle (no items in scope): every point is 0 remaining.
 * - Cycle not started yet: every actual value is null — nothing is
 *   known about progress before the cycle begins.
 * - Cycle ended: the final point shows what was left undone.
 * - Future days inside a running cycle: actual is null (not yet
 *   known); the ideal line still runs to the end date.
 * - A done item with no completedDate is counted as done only from
 *   the cycle end date, never invented earlier.
 */

import type { Cycle, WorkItem } from '../data/demo'

export type CycleStatus = 'not-started' | 'active' | 'ended'

export interface BurndownPoint {
  /** ISO date (YYYY-MM-DD). */
  date: string
  /** Short label for the chart axis and the data table. */
  label: string
  /** Ideal remaining work on this day (linear burn to zero). */
  ideal: number
  /** Actual remaining work, or null when not yet known (future day). */
  actual: number | null
}

export interface Burndown {
  cycle: Cycle
  status: CycleStatus
  /** Work items in the cycle scope (ids that resolve to real items). */
  total: number
  /** Items in scope that are done. */
  done: number
  /** Items in scope not yet done. */
  remaining: number
  points: BurndownPoint[]
}

const DAY_MS = 24 * 60 * 60 * 1000

/** Parse an ISO date (YYYY-MM-DD) as a UTC midnight timestamp. */
function parseDay(iso: string): number {
  const [year, month, day] = iso.split('-').map(Number)
  return Date.UTC(year, month - 1, day)
}

function formatDay(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10)
}

/** "Dec 1" style label for a UTC midnight timestamp. */
function dayLabel(timestamp: number): string {
  const date = new Date(timestamp)
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

/** Today as an ISO date, from a Date (defaults to now). */
export function todayIso(now: Date = new Date()): string {
  return now.toISOString().slice(0, 10)
}

export function cycleStatus(cycle: Cycle, today: string): CycleStatus {
  if (today < cycle.startDate) return 'not-started'
  if (today > cycle.endDate) return 'ended'
  return 'active'
}

/**
 * Build the burndown for one cycle. `today` is an ISO date; pass a
 * fixed value in tests to make the result deterministic.
 */
export function buildBurndown(
  cycle: Cycle,
  allItems: WorkItem[],
  today: string,
): Burndown {
  const byId = new Map(allItems.map((item) => [item.id, item]))
  const items = cycle.workItemIds
    .map((id) => byId.get(id))
    .filter((item): item is WorkItem => item !== undefined)
  const total = items.length
  const done = items.filter((item) => item.status === 'done').length
  const status = cycleStatus(cycle, today)

  const start = parseDay(cycle.startDate)
  const end = parseDay(cycle.endDate)
  const dayCount = Math.max(0, Math.round((end - start) / DAY_MS)) + 1

  const points: BurndownPoint[] = Array.from({ length: dayCount }, (_, i) => {
    const timestamp = start + i * DAY_MS
    const date = formatDay(timestamp)
    const ideal =
      total === 0
        ? 0
        : Math.round((total * (1 - i / Math.max(1, dayCount - 1))) * 10) / 10
    const completedByDay = items.filter(
      (item) =>
        item.status === 'done' &&
        (item.completedDate ?? cycle.endDate) <= date,
    ).length
    const actual = date > today ? null : total - completedByDay
    return { date, label: dayLabel(timestamp), ideal, actual }
  })

  return {
    cycle,
    status,
    total,
    done,
    remaining: total - done,
    points,
  }
}
