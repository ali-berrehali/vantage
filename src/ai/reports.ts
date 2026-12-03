/**
 * Generated reports (Phase 3).
 *
 * Pure Markdown builders over the workspace snapshot: a weekly business
 * summary and a churn-risk summary. The page renders the Markdown and
 * offers it as a `.md` file download (see `downloadMarkdown`).
 */

import type { WorkspaceSnapshot } from './types'
import { averageRetention, computeCohortRetention, computeFunnelRates, computeRevenueSummary } from '../analytics/analytics'
import { computeInsights } from './insights'

function analyticsLines(snapshot: WorkspaceSnapshot): string[] {
  const lines: string[] = []
  const summary = computeRevenueSummary(snapshot.revenue)
  if (summary.mrr !== null && summary.arr !== null) {
    lines.push(
      `- MRR: ${money(summary.mrr)}; ARR run rate: ${money(summary.arr)}` +
        (summary.growthPct === null ? '.' : `; 12-month revenue growth: ${summary.growthPct.toFixed(1)}%.`),
    )
  }
  const funnelRates = computeFunnelRates(snapshot.funnel ?? [])
  if (funnelRates.length > 0) {
    const overall = funnelRates[funnelRates.length - 1].rateOverall
    lines.push(
      `- Signup to paid conversion: ${overall}% overall ` +
        `(${funnelRates.map((r) => `${r.stage} ${r.count.toLocaleString('en-US')}`).join(' → ')}).`,
    )
  }
  const retentionRows = computeCohortRetention(snapshot.cohorts ?? [])
  const month1 = averageRetention(retentionRows, 1)
  if (month1 !== null) {
    lines.push(`- Average month-1 cohort retention: ${month1}%.`)
  }
  return lines
}

function money(n: number): string {
  return `$${n.toLocaleString('en-US')}`
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

function kpiLines(snapshot: WorkspaceSnapshot): string[] {
  return snapshot.kpis.map(
    (kpi) => `- ${kpi.label}: ${kpi.value} (${kpi.delta} vs last month)`,
  )
}

export interface GeneratedReport {
  title: string
  filename: string
  markdown: string
}

export function buildWeeklyReport(snapshot: WorkspaceSnapshot): GeneratedReport {
  const first = snapshot.revenue[0]
  const last = snapshot.revenue[snapshot.revenue.length - 1]
  const growth =
    first && last && first.revenue !== 0
      ? `${(((last.revenue - first.revenue) / first.revenue) * 100).toFixed(1)}%`
      : 'n/a'
  const insights = computeInsights(snapshot)
  const analytics = analyticsLines(snapshot)
  const lines = [
    '# Weekly business summary',
    '',
    `Generated ${todayIso()} from workspace data by the Vantage local AI engine.`,
    '',
    '## Key metrics',
    '',
    ...kpiLines(snapshot),
    '',
    '## Revenue',
    '',
    first && last
      ? `- Revenue grew from ${money(first.revenue)} in ${first.month} to ${money(last.revenue)} in ${last.month} (${growth} over 12 months).`
      : '- No revenue series is stored in this workspace.',
    '',
    '## Analytics',
    '',
    ...(analytics.length > 0
      ? analytics
      : ['- No analytics data is stored in this workspace.']),
    '',
    '## Projects',
    '',
    ...snapshot.projects.map(
      (p) =>
        `- ${p.name}: ${p.progress}% complete, ${p.health.replace('-', ' ')}, ${p.status}, owner ${p.owner}.`,
    ),
    '',
    '## Work items',
    '',
    ...((snapshot.workItems ?? []).length > 0
      ? [
          `- ${snapshot.workItems!.filter((item) => item.status === 'todo').length} to do, ` +
            `${snapshot.workItems!.filter((item) => item.status === 'doing').length} in progress, ` +
            `${snapshot.workItems!.filter((item) => item.status === 'done').length} done, ` +
            `of ${snapshot.workItems!.length} work items in total.`,
          ...snapshot.projects.map((p) => {
            const scoped = (snapshot.workItems ?? []).filter(
              (item) => item.projectId === p.id,
            )
            const done = scoped.filter((item) => item.status === 'done').length
            return `- ${p.name}: ${done} of ${scoped.length} work items done.`
          }),
        ]
      : ['- No work items are stored in this workspace.']),
    '',
    '## Team',
    '',
    ...((snapshot.members ?? []).length > 0
      ? [
          `- ${(snapshot.members ?? []).length} team members: ` +
            `${(snapshot.members ?? []).filter((m) => m.role === 'admin').length} admin(s), ` +
            `${(snapshot.members ?? []).filter((m) => m.role === 'member').length} member(s), ` +
            `${(snapshot.members ?? []).filter((m) => m.role === 'viewer').length} viewer(s).`,
          `- ${(snapshot.invites ?? []).filter((i) => i.status === 'pending').length} pending invite(s).`,
        ]
      : ['- No members are stored in this workspace.']),
    '',
    '## Plan & billing',
    '',
    ...(snapshot.subscription
      ? [
          `- Plan: ${snapshot.subscription.planName} at $${snapshot.subscription.priceMonthly} per month, ` +
            `status ${snapshot.subscription.status}, renewing ${snapshot.subscription.renewalDate}.`,
          `- Seats: ${(snapshot.members ?? []).filter((m) => m.status === 'active').length} active members ` +
            `of ${snapshot.subscription.seatsIncluded} included; workspaces: 1 of ` +
            `${snapshot.subscription.workspacesIncluded} included.`,
          '- Billing is a demo only — no real payment is processed.',
        ]
      : ['- No subscription is stored in this workspace.']),
    ...(snapshot.settings
      ? [
          `- Workspace: ${snapshot.settings.workspaceName} (default currency ` +
            `${snapshot.settings.defaultCurrency}, time zone ${snapshot.settings.timezone}).`,
        ]
      : []),
    '',
    '## What needs attention today',
    '',
    ...(insights.length > 0
      ? insights.map((i) => `- ${i.title}. ${i.detail}`)
      : ['- Nothing needs attention: every project is on track.']),
    '',
  ]
  return {
    title: 'Weekly business summary',
    filename: `weekly-business-summary-${todayIso()}.md`,
    markdown: lines.join('\n'),
  }
}

export function buildChurnRiskReport(snapshot: WorkspaceSnapshot): GeneratedReport {
  const churn = snapshot.kpis.find((kpi) => kpi.id === 'churn')
  const lines = [
    '# Churn-risk summary',
    '',
    `Generated ${todayIso()} from workspace data by the Vantage local AI engine.`,
    '',
    '## Churn',
    '',
    churn
      ? `- Monthly churn rate: ${churn.value} (${churn.delta} vs last month; lower is better).`
      : '- No churn KPI is stored in this workspace.',
    '',
    '## What this workspace can (and cannot) say',
    '',
    '- The workspace stores a workspace-level churn rate only. It does not ' +
      'store per-account churn risk, so no individual account can be named ' +
      'as at risk of churning.',
    '- Projects that are blocked or at risk may signal delivery risk; ' +
      'see the weekly business summary for the current list.',
    '',
    '## Projects by health',
    '',
    ...snapshot.projects.map(
      (p) => `- ${p.name}: ${p.health.replace('-', ' ')}, ${p.progress}% complete.`,
    ),
    '',
  ]
  return {
    title: 'Churn-risk summary',
    filename: `churn-risk-summary-${todayIso()}.md`,
    markdown: lines.join('\n'),
  }
}

/**
 * Trigger a browser download of `markdown` as a `.md` file. Returns
 * false when the environment cannot create object URLs (e.g. jsdom
 * without a stub) instead of throwing.
 */
export function downloadMarkdown(report: GeneratedReport): boolean {
  try {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return false
    }
    const blob = new Blob([report.markdown], { type: 'text/markdown' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = report.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}
