/**
 * Local demo AI engine (Phase 3).
 *
 * Deterministic, offline, no network calls, no API keys. Answers are
 * computed from the workspace snapshot only: every figure in an answer
 * comes from a cited record. When no record grounds the question, the
 * engine says so instead of inventing figures.
 */

import { averageRetention, computeCohortRetention, computeFunnelRates } from '../analytics/analytics'
import type { Cohort, Cycle, FunnelStage, Invite, Kpi, Member, Project, RevenuePoint, Subscription, WorkItem, WorkspaceSettings } from '../data/demo'
import { computePlanUsage } from '../settings'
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

function cohortCitation(cohort: Cohort, month1Retention: number | null): AiCitation {
  return {
    id: cohort.id,
    kind: 'cohort',
    label: `${cohort.cohort} cohort`,
    detail:
      `${cohort.cohort} cohort: ${cohort.customers} customers, ` +
      (month1Retention === null
        ? 'no retention data after signup yet'
        : `${month1Retention}% retained after one month`),
  }
}

function funnelCitation(stage: FunnelStage, rate: string): AiCitation {
  return {
    id: stage.id,
    kind: 'funnel',
    label: `Funnel: ${stage.stage}`,
    detail: `${stage.stage}: ${stage.count.toLocaleString('en-US')} (${rate})`,
  }
}

function workItemCitation(item: WorkItem): AiCitation {
  return {
    id: item.id,
    kind: 'work-item',
    label: item.title,
    detail:
      `${item.title}: ${item.status}, project ${item.project}, ` +
      `assignee ${item.assignee}, ${item.priority} priority, due ${item.dueDate}`,
  }
}

function cycleCitation(cycle: Cycle, inScope: number, done: number): AiCitation {
  return {
    id: cycle.id,
    kind: 'cycle',
    label: cycle.name,
    detail:
      `${cycle.name}: ${cycle.startDate} to ${cycle.endDate}, ` +
      `${inScope} work items in scope, ${done} done`,
  }
}

function memberCitation(member: Member): AiCitation {
  return {
    id: member.id,
    kind: 'member',
    label: member.name,
    detail:
      `${member.name}: ${member.role}, ${member.status}, ` +
      `email ${member.email}, joined ${member.joinedDate}`,
  }
}

function inviteCitation(invite: Invite): AiCitation {
  return {
    id: invite.id,
    kind: 'invite',
    label: invite.email,
    detail:
      `Invite to ${invite.email}: ${invite.role}, ${invite.status}, sent ${invite.sentDate}`,
  }
}

function settingsCitation(settings: WorkspaceSettings): AiCitation {
  return {
    id: settings.id,
    kind: 'settings',
    label: 'Workspace settings',
    detail:
      `Workspace ${settings.workspaceName}: default currency ${settings.defaultCurrency}, ` +
      `time zone ${settings.timezone}`,
  }
}

function subscriptionCitation(subscription: Subscription): AiCitation {
  return {
    id: subscription.id,
    kind: 'subscription',
    label: `${subscription.planName} plan`,
    detail:
      `${subscription.planName} plan: $${subscription.priceMonthly} per month, ` +
      `${subscription.status}, renews ${subscription.renewalDate}, ` +
      `${subscription.seatsIncluded} seats, ${subscription.workspacesIncluded} workspaces`,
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
  'retention, the signup funnel, project health, work items, cycles, ' +
  'team members, or the plan and billing — those are the records I can cite.'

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

function funnelAnswer(snapshot: WorkspaceSnapshot): AiAnswer | null {
  const stages = snapshot.funnel ?? []
  if (stages.length === 0) return null
  const rates = computeFunnelRates(stages)
  const overall = rates[rates.length - 1].rateOverall
  const lines = rates.map((rate) => {
    const conversion =
      rate.rateFromPrevious === null
        ? 'start of the funnel'
        : `${rate.rateFromPrevious}% of the previous stage`
    return `- ${rate.stage}: ${rate.count.toLocaleString('en-US')} (${conversion}; ${rate.rateOverall}% of all signups).`
  })
  return {
    grounded: true,
    citations: rates.map((rate, index) =>
      funnelCitation(
        stages[index],
        index === 0 ? 'start of the funnel' : `${rate.rateFromPrevious}% of the previous stage`,
      ),
    ),
    text:
      `Signup to paid conversion is ${overall}% overall:\n${lines.join('\n')}`,
  }
}

function retentionAnswer(snapshot: WorkspaceSnapshot): AiAnswer | null {
  const cohorts = snapshot.cohorts ?? []
  if (cohorts.length === 0) return null
  const rows = computeCohortRetention(cohorts)
  const month1 = averageRetention(rows, 1)
  const churn = snapshot.kpis.find((kpi) => kpi.id === 'churn')
  const lines = rows
    .map((row) => {
      const first = row.months[1]
      return `- ${row.cohort} cohort: ${row.customers} customers, ` +
        (first === null ? 'no month-1 data yet' : `${first}% retained after one month`)
    })
    .join('\n')
  return {
    grounded: true,
    citations: [
      ...cohorts.map((cohort, index) =>
        cohortCitation(cohort, rows[index].months[1]),
      ),
      ...(churn ? [kpiCitation(churn)] : []),
    ],
    text:
      `Average month-1 retention is ${month1 === null ? 'not recorded' : `${month1}%`} ` +
      `across the cohorts with data` +
      (churn ? `, consistent with the monthly churn rate of ${churn.value}` : '') +
      `. Cohort detail:\n${lines}`,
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

const WORK_ITEM_STATUS_WORDS = [
  { status: 'doing' as const, words: ['in progress', 'doing', 'in-progress'] },
  { status: 'todo' as const, words: ['to do', 'todo', 'not started', 'backlog'] },
  { status: 'done' as const, words: ['done', 'completed', 'finished'] },
] as const

/**
 * Answers work-item questions from the snapshot only: counts by
 * status, optionally scoped to a project named in the question.
 * Returns null when the question is not about work items, so the
 * engine falls through to the refusal instead of inventing figures.
 */
function workItemsAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  if (!q.includes('work item') && !q.includes('in progress')) {
    return null
  }
  const items = snapshot.workItems ?? []
  if (items.length === 0) return null
  const project = snapshot.projects.find((p) => q.includes(p.name.toLowerCase()))
  const scoped = project
    ? items.filter((item) => item.projectId === project.id)
    : items
  if (scoped.length === 0) return null
  const statusMatch = WORK_ITEM_STATUS_WORDS.find(({ words }) =>
    words.some((word) => q.includes(word)),
  )
  const scopeText = project ? ` in ${project.name}` : ''
  if (statusMatch) {
    const matching = scoped.filter((item) => item.status === statusMatch.status)
    const statusLabel =
      statusMatch.status === 'doing'
        ? 'in progress'
        : statusMatch.status === 'done'
          ? 'done'
          : 'to do'
    return {
      grounded: true,
      citations: matching.map(workItemCitation),
      text:
        `${matching.length} work item${matching.length === 1 ? ' is' : 's are'} ` +
        `${statusLabel}${scopeText}` +
        (matching.length > 0
          ? `:\n${matching.map((item) => `- ${item.title} (assignee ${item.assignee}, ${item.priority} priority, due ${item.dueDate}).`).join('\n')}`
          : '.'),
    }
  }
  const todo = scoped.filter((item) => item.status === 'todo').length
  const doing = scoped.filter((item) => item.status === 'doing').length
  const done = scoped.filter((item) => item.status === 'done').length
  return {
    grounded: true,
    citations: scoped.map(workItemCitation),
    text:
      `There are ${scoped.length} work items${scopeText}: ${todo} to do, ` +
      `${doing} in progress, ${done} done.`,
  }
}

/** Answers cycle questions: scope, dates, and done counts per cycle. */
function cycleAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  if (!q.includes('cycle') && !q.includes('sprint')) return null
  const cycles = snapshot.cycles ?? []
  const items = snapshot.workItems ?? []
  if (cycles.length === 0) return null
  const named = cycles.find((cycle) => q.includes(cycle.name.toLowerCase()))
  const scoped = named ? [named] : cycles
  const lines = scoped.map((cycle) => {
    const inScope = items.filter((item) => cycle.workItemIds.includes(item.id))
    const done = inScope.filter((item) => item.status === 'done').length
    return `- ${cycle.name}: ${cycle.startDate} to ${cycle.endDate}, ${inScope.length} work items in scope, ${done} done.`
  })
  return {
    grounded: true,
    citations: scoped.map((cycle) => {
      const inScope = items.filter((item) => cycle.workItemIds.includes(item.id))
      const done = inScope.filter((item) => item.status === 'done').length
      return cycleCitation(cycle, inScope.length, done)
    }),
    text: `Cycles in this workspace:\n${lines.join('\n')}`,
  }
}

/** Answers team questions: admins, member counts, join dates, invites. */
function teamAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  if (
    !q.includes('team') &&
    !q.includes('member') &&
    !q.includes('admin') &&
    !q.includes('invite') &&
    !q.includes('join')
  ) {
    return null
  }
  const members = snapshot.members ?? []
  if (members.length === 0) return null
  const invites = snapshot.invites ?? []

  // "Who is admin?" / "Who are the admins?"
  if (q.includes('admin')) {
    const admins = members.filter((member) => member.role === 'admin')
    return {
      grounded: true,
      citations: admins.map(memberCitation),
      text:
        admins.length === 0
          ? 'There are no admins in this workspace.'
          : `${admins.length} admin${admins.length === 1 ? '' : 's'} in this workspace:\n` +
            admins
              .map((member) => `- ${member.name} (${member.email}, joined ${member.joinedDate}).`)
              .join('\n'),
    }
  }

  // "When did Sara Moreau join?" / "Who joined when?"
  const named = members.find((member) => q.includes(member.name.toLowerCase()))
  if (named) {
    return {
      grounded: true,
      citations: [memberCitation(named)],
      text:
        `${named.name} joined on ${named.joinedDate} as ${named.role} ` +
        `(status ${named.status}, email ${named.email}).`,
    }
  }

  // "How many invites are pending?"
  if (q.includes('invite')) {
    const pending = invites.filter((invite) => invite.status === 'pending')
    return {
      grounded: true,
      citations: pending.map(inviteCitation),
      text:
        pending.length === 0
          ? 'There are no pending invites in this workspace.'
          : `${pending.length} pending invite${pending.length === 1 ? '' : 's'}:\n` +
            pending
              .map((invite) => `- ${invite.email} as ${invite.role}, sent ${invite.sentDate}.`)
              .join('\n'),
    }
  }

  // General team question: counts by role, then the member list.
  const byRole = (role: 'admin' | 'member' | 'viewer') =>
    members.filter((member) => member.role === role).length
  const countText = (n: number, singular: string, plural: string) =>
    `${n} ${n === 1 ? singular : plural}`
  return {
    grounded: true,
    citations: members.map(memberCitation),
    text:
      `There are ${members.length} team members: ` +
      `${countText(byRole('admin'), 'admin', 'admins')}, ` +
      `${countText(byRole('member'), 'member', 'members')}, ` +
      `${countText(byRole('viewer'), 'viewer', 'viewers')}.\n` +
      members
        .map(
          (member) =>
            `- ${member.name}: ${member.role}, ${member.status}, joined ${member.joinedDate}.`,
        )
        .join('\n'),
  }
}

/**
 * Answers settings and billing questions from the snapshot only:
 * the workspace name, currency, time zone, current plan, price,
 * renewal date, and plan usage. Billing is a demo stub, and the
 * answer says so when it mentions price or renewal. Returns null
 * when the question is not about settings or billing.
 */
function settingsAnswer(snapshot: WorkspaceSnapshot, q: string): AiAnswer | null {
  if (
    !q.includes('plan') &&
    !q.includes('billing') &&
    !q.includes('subscription') &&
    !q.includes('renew') &&
    !q.includes('workspace name') &&
    !q.includes('currency') &&
    !q.includes('time zone') &&
    !q.includes('timezone') &&
    !q.includes('settings')
  ) {
    return null
  }
  const settings = snapshot.settings
  const subscription = snapshot.subscription
  if (!settings && !subscription) return null
  const citations: AiCitation[] = []
  if (settings) citations.push(settingsCitation(settings))
  if (subscription) citations.push(subscriptionCitation(subscription))
  const lines: string[] = []
  if (settings) {
    lines.push(
      `The workspace is ${settings.workspaceName} (default currency ` +
        `${settings.defaultCurrency}, time zone ${settings.timezone}).`,
    )
  }
  if (subscription) {
    const usage = computePlanUsage(subscription, snapshot.members ?? [])
    lines.push(
      `The workspace is on the ${subscription.planName} plan at ` +
        `$${subscription.priceMonthly} per month, status ${subscription.status}, ` +
        `renewing ${subscription.renewalDate}. It uses ${usage.seatsUsed} of ` +
        `${usage.seatsIncluded} seats and ${usage.workspacesUsed} of ` +
        `${usage.workspacesIncluded} workspaces. ` +
        `Demo only — no real payment is processed.`,
    )
  }
  return { grounded: true, citations, text: lines.join(' ') }
}

function greetingAnswer(): AiAnswer {
  return {
    grounded: true,
    citations: [],
    text:
      'I answer from workspace data only, and I cite every record I use. ' +
      'Ask me about revenue, churn, retention, the signup funnel, active ' +
      'workspaces, AI tasks, a project by name, work items in progress, ' +
      'cycles, team members, or the plan and billing, or which projects ' +
      'need attention today.',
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
    if (q.includes('cycle') || q.includes('sprint')) {
      return cycleAnswer(snapshot, q) ?? refusal()
    }
    if (
      q.includes('team') ||
      q.includes('member') ||
      q.includes('admin') ||
      q.includes('invite') ||
      q.includes('join')
    ) {
      return teamAnswer(snapshot, q) ?? refusal()
    }
    if (
      q.includes('work item') ||
      q.includes('in progress') ||
      q.includes('in-progress')
    ) {
      return workItemsAnswer(snapshot, q) ?? refusal()
    }
    if (
      q.includes('plan') ||
      q.includes('billing') ||
      q.includes('subscription') ||
      q.includes('renew') ||
      q.includes('workspace name') ||
      q.includes('currency') ||
      q.includes('time zone') ||
      q.includes('timezone') ||
      q.includes('settings')
    ) {
      return settingsAnswer(snapshot, q) ?? refusal()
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
    if (
      q.includes('funnel') ||
      q.includes('conversion') ||
      q.includes('trial') ||
      q.includes('signup') ||
      q.includes('sign-up') ||
      q.includes('sign up')
    ) {
      return funnelAnswer(snapshot) ?? refusal()
    }
    if (q.includes('retention') || q.includes('cohort')) {
      return retentionAnswer(snapshot) ?? refusal()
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
