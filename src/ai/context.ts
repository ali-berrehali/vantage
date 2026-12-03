/**
 * Workspace snapshot: the single, typed bundle of data the AI layer may
 * cite. Built by reading the same data providers the views use, so the
 * assistant can never see (or invent) data the dashboard does not have.
 */

import type { DemoProviders } from '../data/provider'
import type { WorkspaceSnapshot } from './types'

export async function loadWorkspaceSnapshot(
  providers: DemoProviders,
): Promise<WorkspaceSnapshot> {
  const [kpiResult, revenueResult, projectResult, cohortResult, funnelResult, workItemResult, cycleResult, memberResult, inviteResult, settingsResult, subscriptionResult] =
    await Promise.all([
      providers.kpiProvider.list(),
      providers.revenueProvider.list(),
      providers.projectProvider.list(),
      providers.cohortProvider.list(),
      providers.funnelProvider.list(),
      providers.workItemProvider.list(),
      providers.cycleProvider.list(),
      providers.memberProvider.list(),
      providers.inviteProvider.list(),
      providers.settingsProvider.list(),
      providers.subscriptionProvider.list(),
    ])
  return {
    kpis: kpiResult.items,
    revenue: revenueResult.items,
    projects: projectResult.items,
    cohorts: cohortResult.items,
    funnel: funnelResult.items,
    workItems: workItemResult.items,
    cycles: cycleResult.items,
    members: memberResult.items,
    invites: inviteResult.items,
    settings: settingsResult.items[0],
    subscription: subscriptionResult.items[0],
  }
}
