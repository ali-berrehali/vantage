/**
 * Local demo AI engine (Phase 3).
 *
 * Deterministic, offline, no network calls, no API keys. Answers are
 * computed from the workspace snapshot only: every figure in an answer
 * comes from a cited record. When no record grounds the question, the
 * engine says so instead of inventing figures.
 */

import type { Kpi, Project, RevenuePoint } from '../data/demo'
import type { AiAnswer, AiCitation, AiProvider, WorkspaceSnapshot } from './types'

const money = (n: number) => `$${n.toLocaleString('en-US')}`

function kpiCitation(kpi: Kpi): AiCitation {
  return {
    id: kpi.id,
    kind: 'kpi',
    label: kpi.label,
    detail: `${kpi.label}: ${kpi.value} (${kpi.delta} versus last month)`,
  }
}

function projectCitation(project: Project): AiCitation {
  return {
    id: project.id,
    kind: 'project',
    label: project.name,
    detail:
      `${project.name}: ${project.progress}% complete, ` +
      `${project.health.replace('-', ' ')}, status ${project.status}, ` +
      `owner ${project.owner}`,
  }
}

function revenueCitation(point: RevenuePoint): AiCitation {
  return {
    id: point.id,
    kind: 'revenue',
    label: `Revenue ${point.month}`,
    detail: `Revenue in ${point.month}: ${money(point.revenue)}`,
  }
}

function findKpi(kpis: Kpi[], id: string): Kpi | undefined {
  return kpis.find((kpi) => kpi.id === id)
}

function pctChange(first: number, last: number): string {
  if (first === 0) return 'n/a'
  return `${(((last - first) / first) * 100).toFixed(1)}%`
}

export const NO_GROUNDING_TEXT =
  'I do not have workspace data on that, so I cannot answer it with ' +
  'figures. Ask me about revenue, churn, active workspaces, AI tasks, ' +
  'or project health — those are the records I can cite.'

function refusal(): AiAnswer {
  return { text: NO_GROUNDING_TEXT, citations: [], grounded: false }
}

function revenueAnswer(snapshot: WorkspaceSnapshot): AiAnswer | null {
  const mrr = findKpi(snapshot.kpis, 'mrr')
  if (!mrr || snapshot.revenue.length === 0) return null
  const first = snapshot.revenue[0]
  const last = snapshot.revenue[snapshot.revenue.length - 1]
  const citations = [kpiCitation(mrr), revenueCitation(first), revenueCitation(last)]
  return {
    grounded: true,
    citations,
    text:
      `Monthly recurring revenue is ${mrr.value} (${mrr.delta} versus last month). ` +
      `Revenue in the demo series grew from ${money(first.revenue)} in ${first.month} ` +
      `to ${money(last.revenue)} in ${last.month}, a ${pctChange(first.revenue, last.revenue)} increase over 12 months.`,
  }
}

function churnAnswer(snapshot: WorkspaceSnapshot): AiAnswer | null {
  const churn = findKpi(snapshot.kpis, 'churn')
  if (!churn) return null
  return {
    grounded: true,
    citations: [kpiCitation(churn)],
    text:
      `Monthly churn rate is ${churn.value} (${churn.delta} versus last month; ` +
      `lower is better). No churn-risk breakdown is stored in this workspace, ` +
      `so I cannot name individual accounts at risk of churning.`,
  }
}

function kpiAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  const match = snapshot.kpis.find(
    (kpi) =>
      q.includes(kpi.label.toLowerCase()) ||
      (kpi.id === 'active-users' && q.includes('active workspace')) ||
      (kpi.id === 'ai-tasks' && q.includes('ai task')),
  )
  if (!match) return null
  return {
    grounded: true,
    citations: [kpiCitation(match)],
    text: `${match.label} is ${match.value} (${match.delta} versus last month).`,
  }
}

function attentionAnswer(snapshot: WorkspaceSnapshot): AiAnswer {
  const flagged = snapshot.projects.filter(
    (p) => p.health === 'at-risk' || p.health === 'blocked' || p.status === 'paused',
  )
  if (flagged.length === 0) {
    return {
      grounded: true,
      citations: [],
      text: 'No project needs attention today: every project is on track.',
    }
  }
  const lines = flagged.map(
    (p) =>
      `- ${p.name}: ${p.progress}% complete, ${p.health.replace('-', ' ')}, ` +
      `status ${p.status}, owner ${p.owner}.`,
  )
  return {
    grounded: true,
    citations: flagged.map(projectCitation),
    text:
      `${flagged.length} project${flagged.length === 1 ? '' : 's'} need${flagged.length === 1 ? 's' : ''} attention today:\n${lines.join('\n')}`,
  }
}

function summaryAnswer(snapshot: WorkspaceSnapshot): AiAnswer {
  const mrr = findKpi(snapshot.kpis, 'mrr')
  const churn = findKpi(snapshot.kpis, 'churn')
  const users = findKpi(snapshot.kpis, 'active-users')
  const aiTasks = findKpi(snapshot.kpis, 'ai-tasks')
  const citations = [mrr, churn, users, aiTasks]
    .filter((kpi): kpi is Kpi => Boolean(kpi))
    .map(kpiCitation)
  const onTrack = snapshot.projects.filter((p) => p.health === 'on-track').length
  const flagged = snapshot.projects.length - onTrack
  const projectCitations = snapshot.projects.map(projectCitation)
  const first = snapshot.revenue[0]
  const last = snapshot.revenue[snapshot.revenue.length - 1]
  return {
    grounded: true,
    citations: [
      ...citations,
      ...projectCitations,
      ...(first ? [revenueCitation(first)] : []),
      ...(last ? [revenueCitation(last)] : []),
    ],
    text:
      `Workspace summary: monthly recurring revenue is ${mrr?.value ?? 'not recorded'}, ` +
      `churn is ${churn?.value ?? 'not recorded'}, active workspaces are ` +
      `${users?.value ?? 'not recorded'}, and AI tasks completed are ` +
      `${aiTasks?.value ?? 'not recorded'}. ` +
      `${onTrack} of ${snapshot.projects.length} projects are on track and ` +
      `${flagged} need attention. ` +
      (first && last
        ? `Revenue grew from ${money(first.revenue)} in ${first.month} to ${money(last.revenue)} in ${last.month}.`
        : 'No revenue series is stored.'),
  }
}

function projectAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  const match = snapshot.projects.find((p) =>
    q.includes(p.name.toLowerCase()),
  )
  if (!match) return null
  return {
    grounded: true,
    citations: [projectCitation(match)],
    text:
      `${match.name} is ${match.progress}% complete, ${match.health.replace('-', ' ')}, ` +
      `status ${match.status}, owner ${match.owner}.`,
  }
}

function greetingAnswer(): AiAnswer {
  return {
    grounded: true,
    citations: [],
    text:
      'I answer from workspace data only, and I cite every record I use. ' +
      'Ask me about revenue, churn, active workspaces, AI tasks, a project ' +
      'by name, or which projects need attention today.',
  }
}

/** Local, deterministic, offline AI engine. No network calls. */
export class LocalAiEngine implements AiProvider {
  readonly name = 'Local demo engine'

  async generate(question: string, snapshot: WorkspaceSnapshot): Promise<AiAnswer> {
    const q = question.trim().toLowerCase()
    if (!q) return refusal()
    if (
      q.includes('hello') ||
      q.includes('hi there') ||
      q === 'hi' ||
      q.includes('help') ||
      q.includes('what can you')
    ) {
      return greetingAnswer()
    }
    if (
      q.includes('need attention') ||
      q.includes('needs attention') ||
      q.includes('at risk') ||
      q.includes('at-risk') ||
      q.includes('blocked') ||
      q.includes('which projects')
    ) {
      return attentionAnswer(snapshot)
    }
    if (
      q.includes('summar') ||
      q.includes('digest') ||
      q.includes('weekly') ||
      q.includes('overview') ||
      q.includes('how is the business') ||
      q.includes('how is business')
    ) {
      return summaryAnswer(snapshot)
    }
    if (q.includes('revenue') || q.includes('mrr')) {
      return revenueAnswer(snapshot) ?? refusal()
    }
    if (q.includes('churn')) {
      return churnAnswer(snapshot) ?? refusal()
    }
    const byName = projectAnswer(snapshot, q)
    if (byName) return byName
    const byKpi = kpiAnswer(snapshot, q)
    if (byKpi) return byKpi
    if (q.includes('project')) {
      return attentionAnswer(snapshot)
    }
    return refusal()
  }
}
