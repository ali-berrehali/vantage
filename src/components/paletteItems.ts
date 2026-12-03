/**
 * Command palette items (Phase 3).
 *
 * Kept in a plain module (not the component file) so the component file
 * only exports the component. Pure builders + filter, unit-tested in
 * `src/test/ai.test.ts`.
 */

import type { WorkspaceSnapshot } from '../ai/types'

export interface PaletteItem {
  id: string
  group: 'Pages' | 'AI actions' | 'Projects' | 'Metrics'
  title: string
  hint: string
  keywords: string
  run: (navigate: (to: string) => void) => void
}

export function buildPaletteItems(
  snapshot: WorkspaceSnapshot,
  onAskAi: (question: string) => void,
  onGenerateReport: () => void,
): PaletteItem[] {
  const pages: PaletteItem[] = [
    { id: 'page-dashboard', group: 'Pages', title: 'Go to Dashboard', hint: 'Overview, KPIs, revenue', keywords: 'dashboard home overview', run: (n) => n('/') },
    { id: 'page-analytics', group: 'Pages', title: 'Go to Analytics', hint: 'Revenue, retention, funnel', keywords: 'analytics revenue retention funnel', run: (n) => n('/analytics') },
    { id: 'page-ai', group: 'Pages', title: 'Go to AI Workspace', hint: 'Grounded assistant, saved prompts, reports', keywords: 'ai workspace assistant chat prompts reports', run: (n) => n('/ai-workspace') },
    { id: 'page-projects', group: 'Pages', title: 'Go to Projects', hint: 'Kanban, sprints, timelines', keywords: 'projects kanban board sprints', run: (n) => n('/projects') },
    { id: 'page-team', group: 'Pages', title: 'Go to Team', hint: 'Members, roles, permissions', keywords: 'team members roles permissions', run: (n) => n('/team') },
    { id: 'page-settings', group: 'Pages', title: 'Go to Settings', hint: 'Workspace settings and billing', keywords: 'settings billing workspace', run: (n) => n('/settings') },
  ]
  const actions: PaletteItem[] = [
    { id: 'ai-revenue', group: 'AI actions', title: 'Ask AI: how is revenue doing?', hint: 'Grounded answer with citations', keywords: 'ask ai revenue mrr', run: () => onAskAi('How is revenue doing?') },
    { id: 'ai-funnel', group: 'AI actions', title: 'Ask AI: what is the funnel conversion rate?', hint: 'Grounded answer with citations', keywords: 'ask ai funnel conversion trial signup paid', run: () => onAskAi('What is the funnel conversion rate?') },
    { id: 'ai-retention', group: 'AI actions', title: 'Ask AI: how is retention doing?', hint: 'Grounded answer with citations', keywords: 'ask ai retention cohort churn', run: () => onAskAi('How is retention doing?') },
    { id: 'ai-attention', group: 'AI actions', title: 'Ask AI: which projects need attention?', hint: 'Grounded answer with citations', keywords: 'ask ai attention at risk blocked projects', run: () => onAskAi('Which projects need attention today?') },
    { id: 'ai-summary', group: 'AI actions', title: 'Ask AI: summarize the business', hint: 'Grounded answer with citations', keywords: 'ask ai summary digest overview business', run: () => onAskAi('Summarize the business') },
    { id: 'ai-report', group: 'AI actions', title: 'Generate weekly business report', hint: 'Markdown report from workspace data', keywords: 'generate report weekly summary export download', run: () => onGenerateReport() },
  ]
  const projects: PaletteItem[] = snapshot.projects.map((p) => ({
    id: `project-${p.id}`,
    group: 'Projects' as const,
    title: p.name,
    hint: `${p.progress}% complete, ${p.health.replace('-', ' ')}, owner ${p.owner}`,
    keywords: `project ${p.name} ${p.owner} ${p.health} ${p.status}`,
    run: (n: (to: string) => void) => n('/projects'),
  }))
  const metrics: PaletteItem[] = snapshot.kpis.map((kpi) => ({
    id: `kpi-${kpi.id}`,
    group: 'Metrics' as const,
    title: `${kpi.label}: ${kpi.value}`,
    hint: `${kpi.delta} versus last month`,
    keywords: `metric kpi ${kpi.label} ${kpi.value}`,
    run: (n: (to: string) => void) => n('/analytics'),
  }))
  return [...pages, ...actions, ...projects, ...metrics]
}

/** Case-insensitive substring match on title, hint, and keywords. */
export function filterPaletteItems(query: string, items: PaletteItem[]): PaletteItem[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return items
  return items.filter((item) =>
    `${item.title} ${item.hint} ${item.keywords}`.toLowerCase().includes(needle),
  )
}
