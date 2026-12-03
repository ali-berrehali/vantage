/**
 * Demo dataset types for the dashboard slice.
 *
 * Phase 2: the demo arrays now live as seed data in `provider.ts` and are
 * only read through a DataProvider. This module keeps the shared record
 * types (re-exported by the provider) and the AI panel suggestions.
 */

export interface Kpi {
  id: string
  label: string
  value: string
  delta: string
  deltaDirection: 'up' | 'down'
  /** Short plain-language explanation, used as accessible text. */
  hint: string
}

export interface RevenuePoint {
  id: string
  month: string
  revenue: number
}

/**
 * One monthly signup cohort (Phase 4, demo data).
 *
 * `retained[i]` is the number of customers from this cohort still
 * subscribed `i` months after signup, so `retained[0]` always equals
 * `customers`. Months with no data yet are simply absent from the
 * array (newer cohorts have shorter histories).
 */
export interface Cohort {
  id: string
  /** Signup month, e.g. "Jan". */
  cohort: string
  customers: number
  retained: number[]
}

/** One stage of the signup → trial → paid funnel (Phase 4, demo data). */
export interface FunnelStage {
  id: string
  stage: string
  count: number
}

export type ProjectHealth = 'on-track' | 'at-risk' | 'blocked'
export type ProjectStatus = 'active' | 'paused' | 'completed'

export interface Project {
  id: string
  name: string
  owner: string
  status: ProjectStatus
  progress: number
  health: ProjectHealth
}

/** Kanban column a work item sits in (Phase 4, projects). */
export type WorkItemStatus = 'todo' | 'doing' | 'done'

export type WorkItemPriority = 'low' | 'medium' | 'high'

/**
 * One unit of work on a project board. `dueDate` and `completedDate`
 * are ISO dates (YYYY-MM-DD). `completedDate` is set only when the
 * item is done, and is what the cycle burndown counts.
 */
export interface WorkItem {
  id: string
  title: string
  projectId: string
  /** Project name, denormalised for display (projects are the source of truth). */
  project: string
  status: WorkItemStatus
  assignee: string
  priority: WorkItemPriority
  dueDate: string
  completedDate?: string
}

/**
 * One time-boxed cycle (sprint). `workItemIds` is the cycle scope;
 * items not listed here are not counted in its burndown.
 */
export interface Cycle {
  id: string
  name: string
  /** ISO dates (YYYY-MM-DD), inclusive on both ends. */
  startDate: string
  endDate: string
  workItemIds: string[]
}

export const aiSuggestions: string[] = [
  'Summarize this week’s churn risk',
  'Draft the Q1 revenue report',
  'Which projects need attention today?',
  'What is the funnel conversion rate?',
  'How is retention doing?',
  'How many work items are in progress?',
]
