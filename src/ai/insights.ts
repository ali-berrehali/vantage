/**
 * "What needs attention today" insights (Phase 3).
 *
 * Pure function over the workspace snapshot: the same rules the local
 * AI engine uses, exposed as a list the Dashboard can render with a
 * link to the underlying record. Nothing here is invented — every
 * insight names the record that produced it.
 */

import type { Project } from '../data/demo'
import type { WorkspaceSnapshot } from './types'

export type InsightSeverity = 'high' | 'medium'

export interface AttentionInsight {
  id: string
  severity: InsightSeverity
  title: string
  detail: string
  /** Id of the underlying record (a project id in this phase). */
  recordId: string
  recordKind: 'project'
  /** Route to the record's section. */
  link: string
}

function insightFor(project: Project): AttentionInsight | null {
  const base = {
    recordId: project.id,
    recordKind: 'project' as const,
    link: '/projects',
  }
  if (project.health === 'blocked') {
    return {
      ...base,
      id: `insight-blocked-${project.id}`,
      severity: 'high',
      title: `${project.name} is blocked`,
      detail: `Blocked at ${project.progress}% complete. Owner: ${project.owner}.`,
    }
  }
  if (project.health === 'at-risk') {
    return {
      ...base,
      id: `insight-atrisk-${project.id}`,
      severity: 'high',
      title: `${project.name} is at risk`,
      detail: `Only ${project.progress}% complete. Owner: ${project.owner}.`,
    }
  }
  if (project.status === 'paused') {
    return {
      ...base,
      id: `insight-paused-${project.id}`,
      severity: 'medium',
      title: `${project.name} is paused`,
      detail: `Paused at ${project.progress}% complete. Owner: ${project.owner}.`,
    }
  }
  return null
}

/** High severity first, then medium; stable order within a severity. */
export function computeInsights(snapshot: WorkspaceSnapshot): AttentionInsight[] {
  const insights = snapshot.projects
    .map(insightFor)
    .filter((insight): insight is AttentionInsight => insight !== null)
  const rank: Record<InsightSeverity, number> = { high: 0, medium: 1 }
  return insights.sort((a, b) => rank[a.severity] - rank[b.severity])
}
