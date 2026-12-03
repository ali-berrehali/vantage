import { describe, expect, it } from 'vitest'
import type { Member, Subscription } from '../data/demo'
import { seedMembers, seedSubscription, seedWorkspaceSettings } from '../data/provider'
import {
  buildPlanSwitchPatch,
  canChangePlan,
  computePlanUsage,
  findPlan,
  formatMonthlyPrice,
  formatRenewalDate,
  isKnownPlan,
  PLANS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_TIMEZONES,
  timezoneLabel,
  validateWorkspaceSettings,
} from '../settings'

function membersWith(activeCount: number, invitedCount = 0): Member[] {
  const members: Member[] = []
  for (let i = 0; i < activeCount; i += 1) {
    members.push({
      id: `active-${i}`,
      name: `Active ${i}`,
      email: `active${i}@example.com`,
      role: 'member',
      status: 'active',
      joinedDate: '2026-01-01',
    })
  }
  for (let i = 0; i < invitedCount; i += 1) {
    members.push({
      id: `invited-${i}`,
      name: `Invited ${i}`,
      email: `invited${i}@example.com`,
      role: 'member',
      status: 'invited',
      joinedDate: '2026-12-01',
    })
  }
  return members
}

const subscription: Subscription = seedSubscription[0]

describe('plan catalogue', () => {
  it('lists three plans with rising prices and seat limits', () => {
    expect(PLANS.map((plan) => plan.name)).toEqual(['Starter', 'Growth', 'Scale'])
    expect(PLANS.map((plan) => plan.priceMonthly)).toEqual([19, 49, 99])
    expect(PLANS.map((plan) => plan.seatsIncluded)).toEqual([3, 10, 25])
    expect(PLANS.map((plan) => plan.workspacesIncluded)).toEqual([1, 3, 10])
  })

  it('finds a plan by name and rejects unknown names', () => {
    expect(findPlan('Growth')?.priceMonthly).toBe(49)
    expect(findPlan('Enterprise')).toBeUndefined()
    expect(isKnownPlan('Scale')).toBe(true)
    expect(isKnownPlan('Enterprise')).toBe(false)
  })

  it('matches the seeded subscription to the Growth plan', () => {
    const plan = findPlan(subscription.planName)
    expect(plan).toBeDefined()
    expect(plan?.priceMonthly).toBe(subscription.priceMonthly)
    expect(plan?.seatsIncluded).toBe(subscription.seatsIncluded)
    expect(plan?.workspacesIncluded).toBe(subscription.workspacesIncluded)
  })

  it('only admins can change the billing plan', () => {
    expect(canChangePlan('admin')).toBe(true)
    expect(canChangePlan('member')).toBe(false)
    expect(canChangePlan('viewer')).toBe(false)
    expect(canChangePlan(null)).toBe(false)
    expect(canChangePlan(undefined)).toBe(false)
  })
})

describe('supported currencies and time zones', () => {
  it('offers USD, EUR, and GBP, and the seeded values are on the lists', () => {
    expect([...SUPPORTED_CURRENCIES]).toEqual(['USD', 'EUR', 'GBP'])
    expect(
      (SUPPORTED_CURRENCIES as readonly string[]).includes(
        seedWorkspaceSettings[0].defaultCurrency,
      ),
    ).toBe(true)
    expect(
      (SUPPORTED_TIMEZONES as readonly string[]).includes(
        seedWorkspaceSettings[0].timezone,
      ),
    ).toBe(true)
  })

  it('labels every supported time zone in plain language', () => {
    for (const zone of SUPPORTED_TIMEZONES) {
      const label = timezoneLabel(zone)
      expect(label).not.toBe(zone)
      expect(label).toContain('UTC')
    }
    expect(timezoneLabel('Mars/Olympus')).toBe('Mars/Olympus')
  })
})

describe('workspace-settings validation', () => {
  const valid = {
    workspaceName: 'Northwind',
    defaultCurrency: 'USD',
    timezone: 'America/New_York',
  }

  it('accepts the seeded settings', () => {
    expect(validateWorkspaceSettings(valid)).toEqual({ errors: {}, ok: true })
    expect(
      validateWorkspaceSettings({
        workspaceName: seedWorkspaceSettings[0].workspaceName,
        defaultCurrency: seedWorkspaceSettings[0].defaultCurrency,
        timezone: seedWorkspaceSettings[0].timezone,
      }).ok,
    ).toBe(true)
  })

  it('rejects a blank workspace name', () => {
    const result = validateWorkspaceSettings({ ...valid, workspaceName: '   ' })
    expect(result.ok).toBe(false)
    expect(result.errors.workspaceName).toBe('Enter a workspace name.')
  })

  it('rejects a workspace name over 80 characters', () => {
    const result = validateWorkspaceSettings({
      ...valid,
      workspaceName: 'N'.repeat(81),
    })
    expect(result.ok).toBe(false)
    expect(result.errors.workspaceName).toBe(
      'Workspace name must be 80 characters or fewer.',
    )
    expect(
      validateWorkspaceSettings({ ...valid, workspaceName: 'N'.repeat(80) }).ok,
    ).toBe(true)
  })

  it('rejects a currency and a time zone that are not supported', () => {
    const result = validateWorkspaceSettings({
      ...valid,
      defaultCurrency: 'DZD',
      timezone: 'Africa/Algiers',
    })
    expect(result.ok).toBe(false)
    expect(result.errors.defaultCurrency).toBe('Choose a supported currency.')
    expect(result.errors.timezone).toBe('Choose a supported time zone.')
  })

  it('reports every bad field at once', () => {
    const result = validateWorkspaceSettings({
      workspaceName: '',
      defaultCurrency: 'XXX',
      timezone: 'Nowhere/Here',
    })
    expect(Object.keys(result.errors).sort()).toEqual([
      'defaultCurrency',
      'timezone',
      'workspaceName',
    ])
  })
})

describe('plan usage', () => {
  it('counts active members as seats used and the demo workspace as one workspace', () => {
    // 6 active + 1 invited in the seed: the invited member is not a seat yet.
    const usage = computePlanUsage(subscription, seedMembers)
    expect(usage.seatsUsed).toBe(6)
    expect(usage.seatsIncluded).toBe(10)
    expect(usage.workspacesUsed).toBe(1)
    expect(usage.workspacesIncluded).toBe(3)
    expect(usage.seatsOverLimit).toBe(false)
    expect(usage.workspacesOverLimit).toBe(false)
  })

  it('flags seats over the limit when active members exceed the plan', () => {
    const usage = computePlanUsage(
      { ...subscription, seatsIncluded: 3 },
      membersWith(6, 2),
    )
    expect(usage.seatsUsed).toBe(6)
    expect(usage.seatsOverLimit).toBe(true)
    expect(usage.workspacesOverLimit).toBe(false)
  })

  it('flags workspaces over the limit', () => {
    const usage = computePlanUsage(
      { ...subscription, workspacesIncluded: 1 },
      membersWith(1),
      2,
    )
    expect(usage.workspacesUsed).toBe(2)
    expect(usage.workspacesOverLimit).toBe(true)
  })
})

describe('plan switch patch and formatting', () => {
  it('builds a patch that changes only the plan fields', () => {
    const scale = findPlan('Scale')!
    expect(buildPlanSwitchPatch(scale)).toEqual({
      planName: 'Scale',
      priceMonthly: 99,
      seatsIncluded: 25,
      workspacesIncluded: 10,
    })
  })

  it('formats prices and renewal dates for display', () => {
    expect(formatMonthlyPrice(49)).toBe('$49')
    expect(formatMonthlyPrice(19)).toBe('$19')
    expect(formatRenewalDate('2027-01-15')).toBe('Jan 15, 2027')
    expect(formatRenewalDate(subscription.renewalDate)).toBe('Jan 15, 2027')
  })
})
