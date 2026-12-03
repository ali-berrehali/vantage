/**
 * Settings & billing layer public surface (Phase 4).
 *
 * Pure settings logic over the demo dataset: the plan catalogue,
 * the supported currencies and time zones, workspace-settings
 * validation, plan usage, and the admin-only plan-change rule. The
 * page (`src/pages/SettingsPage.tsx`) reads settings, the
 * subscription, and the members through the data providers and
 * renders these rules — it never re-implements them inline.
 *
 * Billing is a stub throughout: plan changes update the local demo
 * subscription only. No real payment is processed and no card is
 * ever collected or stored.
 */

import type { Role } from '../auth/demoUsers'
import type { Member, Subscription, WorkspaceSettings } from '../data/demo'

/* ------------------------------------------------------------------ */
/* Plan catalogue                                                      */
/* ------------------------------------------------------------------ */

/** One plan in the catalogue. Prices are whole dollars per month. */
export interface Plan {
  name: string
  priceMonthly: number
  seatsIncluded: number
  workspacesIncluded: number
  /** One-line description shown on the plan card. */
  blurb: string
}

/**
 * The three demo plans. Growth is the seeded current plan: its 10
 * seats cover the 6 active members and its 3 workspaces cover the
 * single demo workspace, with room to spare.
 */
export const PLANS: Plan[] = [
  {
    name: 'Starter',
    priceMonthly: 19,
    seatsIncluded: 3,
    workspacesIncluded: 1,
    blurb: 'For a small team getting started in one workspace.',
  },
  {
    name: 'Growth',
    priceMonthly: 49,
    seatsIncluded: 10,
    workspacesIncluded: 3,
    blurb: 'For a growing team across a few workspaces.',
  },
  {
    name: 'Scale',
    priceMonthly: 99,
    seatsIncluded: 25,
    workspacesIncluded: 10,
    blurb: 'For a whole company on Vantage.',
  },
]

/** The plan with this name, or undefined when the name is unknown. */
export function findPlan(name: string): Plan | undefined {
  return PLANS.find((plan) => plan.name === name)
}

/** True when the plan name is one of the catalogue plans. */
export function isKnownPlan(name: string): boolean {
  return findPlan(name) !== undefined
}

/** True when `role` may change the billing plan (admins only). */
export function canChangePlan(role: Role | null | undefined): boolean {
  return role === 'admin'
}

/* ------------------------------------------------------------------ */
/* Supported currencies and time zones                                 */
/* ------------------------------------------------------------------ */

/** ISO 4217 codes the workspace currency can be set to. */
export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP'] as const

/** IANA time-zone ids the workspace time zone can be set to. */
export const SUPPORTED_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Australia/Sydney',
] as const

/** Human-readable label for a supported time zone, e.g. "New York (UTC-5)". */
export function timezoneLabel(timezone: string): string {
  switch (timezone) {
    case 'UTC':
      return 'UTC (Coordinated Universal Time)'
    case 'America/New_York':
      return 'New York (UTC-5)'
    case 'America/Los_Angeles':
      return 'Los Angeles (UTC-8)'
    case 'Europe/London':
      return 'London (UTC+0)'
    case 'Europe/Paris':
      return 'Paris (UTC+1)'
    case 'Asia/Tokyo':
      return 'Tokyo (UTC+9)'
    case 'Australia/Sydney':
      return 'Sydney (UTC+11)'
    default:
      return timezone
  }
}

/** Longest workspace name the form accepts. */
export const MAX_WORKSPACE_NAME_LENGTH = 80

/* ------------------------------------------------------------------ */
/* Workspace-settings validation                                       */
/* ------------------------------------------------------------------ */

export interface SettingsValidation {
  /** Per-field errors; absent when the field is valid. */
  errors: {
    workspaceName?: string
    defaultCurrency?: string
    timezone?: string
  }
  /** True when every field is valid. */
  ok: boolean
}

/**
 * Validate a workspace-settings form. The name must be non-blank and
 * at most 80 characters; the currency and time zone must be on the
 * supported lists. Values are trimmed before they are checked, so
 * leading and trailing spaces never slip through.
 */
export function validateWorkspaceSettings(
  input: Pick<WorkspaceSettings, 'workspaceName' | 'defaultCurrency' | 'timezone'>,
): SettingsValidation {
  const errors: SettingsValidation['errors'] = {}
  const name = input.workspaceName.trim()
  if (name.length === 0) {
    errors.workspaceName = 'Enter a workspace name.'
  } else if (name.length > MAX_WORKSPACE_NAME_LENGTH) {
    errors.workspaceName = `Workspace name must be ${MAX_WORKSPACE_NAME_LENGTH} characters or fewer.`
  }
  if (
    !(SUPPORTED_CURRENCIES as readonly string[]).includes(
      input.defaultCurrency,
    )
  ) {
    errors.defaultCurrency = 'Choose a supported currency.'
  }
  if (
    !(SUPPORTED_TIMEZONES as readonly string[]).includes(input.timezone)
  ) {
    errors.timezone = 'Choose a supported time zone.'
  }
  return { errors, ok: Object.keys(errors).length === 0 }
}

/* ------------------------------------------------------------------ */
/* Plan usage                                                          */
/* ------------------------------------------------------------------ */

/**
 * How much of the plan is used. Seats used are the active members
 * (an invited member does not occupy a seat until they join);
 * workspaces used are the workspaces this subscription covers — the
 * demo has exactly one, this workspace.
 */
export interface PlanUsage {
  seatsUsed: number
  seatsIncluded: number
  workspacesUsed: number
  workspacesIncluded: number
  /** True when the active members exceed the plan's seats. */
  seatsOverLimit: boolean
  /** True when the workspaces exceed the plan's workspaces. */
  workspacesOverLimit: boolean
}

export function computePlanUsage(
  subscription: Subscription,
  members: Member[],
  workspacesUsed = 1,
): PlanUsage {
  const seatsUsed = members.filter((member) => member.status === 'active').length
  return {
    seatsUsed,
    seatsIncluded: subscription.seatsIncluded,
    workspacesUsed,
    workspacesIncluded: subscription.workspacesIncluded,
    seatsOverLimit: seatsUsed > subscription.seatsIncluded,
    workspacesOverLimit: workspacesUsed > subscription.workspacesIncluded,
  }
}

/**
 * The subscription record a plan switch writes. Only the plan fields
 * change — the renewal date and status carry over, because switching
 * plans in the demo never charges anything or ends the subscription.
 */
export function buildPlanSwitchPatch(plan: Plan): Pick<Subscription, 'planName' | 'priceMonthly' | 'seatsIncluded' | 'workspacesIncluded'> {
  return {
    planName: plan.name,
    priceMonthly: plan.priceMonthly,
    seatsIncluded: plan.seatsIncluded,
    workspacesIncluded: plan.workspacesIncluded,
  }
}

/** Format a whole-dollar monthly price, e.g. 49 → "$49". */
export function formatMonthlyPrice(priceMonthly: number): string {
  return `$${priceMonthly}`
}

/** Format an ISO renewal date (YYYY-MM-DD) for display. */
export function formatRenewalDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
