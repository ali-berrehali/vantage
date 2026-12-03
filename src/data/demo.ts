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

export const aiSuggestions: string[] = [
  'Summarize this week’s churn risk',
  'Draft the Q1 revenue report',
  'Which projects need attention today?',
  'What is the funnel conversion rate?',
  'How is retention doing?',
]
