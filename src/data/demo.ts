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

/**
 * One workspace member (Phase 4, team). `role` is the auth role from
 * `src/auth/demoUsers.ts`; the three demo users are members here too,
 * so the team list and the sign-in list never disagree. `joinedDate`
 * is an ISO date (YYYY-MM-DD); for an `invited` member it is the date
 * the invite was sent.
 */
export interface Member {
  id: string
  name: string
  email: string
  role: 'admin' | 'member' | 'viewer'
  status: 'active' | 'invited'
  joinedDate: string
}

/** One invite to join the workspace (Phase 4, team). */
export interface Invite {
  id: string
  email: string
  role: 'admin' | 'member' | 'viewer'
  status: 'pending' | 'accepted'
  /** ISO date (YYYY-MM-DD) the invite was sent. */
  sentDate: string
}

/**
 * One activity-log entry (Phase 4, team). `action` is a verb phrase
 * that reads naturally after the actor, e.g. "invited" or "changed
 * the role of"; `target` is the person or email it acted on.
 * `timestamp` is an ISO 8601 UTC string.
 */
export interface ActivityLogEntry {
  id: string
  actor: string
  action: string
  target: string
  timestamp: string
}

/**
 * Workspace settings (Phase 4, settings & billing). One row per
 * workspace; the demo workspace is the only row. `defaultCurrency`
 * is an ISO 4217 code from `SUPPORTED_CURRENCIES` and `timezone` is
 * an IANA id from `SUPPORTED_TIMEZONES` (see `src/settings/`).
 */
export interface WorkspaceSettings {
  id: string
  workspaceName: string
  defaultCurrency: string
  timezone: string
}

/** Billing status of a subscription (Phase 4, settings & billing). */
export type SubscriptionStatus = 'active' | 'past_due' | 'cancelled' | 'trialing'

/**
 * The workspace's subscription (Phase 4, settings & billing). The
 * demo subscription is a stub: no real payment is ever processed and
 * no card is stored. `priceMonthly` is whole dollars per month;
 * `renewalDate` is an ISO date (YYYY-MM-DD). `seatsIncluded` is the
 * number of active members the plan covers and `workspacesIncluded`
 * is the number of workspaces the plan covers.
 */
export interface Subscription {
  id: string
  planName: string
  priceMonthly: number
  seatsIncluded: number
  workspacesIncluded: number
  renewalDate: string
  status: SubscriptionStatus
}

export const aiSuggestions: string[] = [
  'Summarize this week’s churn risk',
  'Draft the Q1 revenue report',
  'Which projects need attention today?',
  'What is the funnel conversion rate?',
  'How is retention doing?',
  'How many work items are in progress?',
  'Who are the admins?',
  'How many team members are there?',
  'What plan are we on?',
  'When does our plan renew?',
]
