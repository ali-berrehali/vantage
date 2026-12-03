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
  const [kpiResult, revenueResult, projectResult] = await Promise.all([
    providers.kpiProvider.list(),
    providers.revenueProvider.list(),
    providers.projectProvider.list(),
  ])
  return {
    kpis: kpiResult.items,
    revenue: revenueResult.items,
    projects: projectResult.items,
  }
}
