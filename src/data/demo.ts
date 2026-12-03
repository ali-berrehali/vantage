/**
 * Demo dataset for the Phase 1 dashboard slice.
 *
 * Static, clearly labelled sample data so the shell renders something real
 * while the data layer (Phase 2) is still to come. No real user data.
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

export const kpis: Kpi[] = [
  {
    id: 'mrr',
    label: 'Monthly recurring revenue',
    value: '$48,290',
    delta: '+12.4%',
    deltaDirection: 'up',
    hint: 'Up 12.4 percent versus last month',
  },
  {
    id: 'active-users',
    label: 'Active workspaces',
    value: '1,284',
    delta: '+8.1%',
    deltaDirection: 'up',
    hint: 'Up 8.1 percent versus last month',
  },
  {
    id: 'churn',
    label: 'Monthly churn rate',
    value: '2.1%',
    delta: '-0.4 pts',
    deltaDirection: 'down',
    hint: 'Down 0.4 points versus last month; lower is better',
  },
  {
    id: 'ai-tasks',
    label: 'AI tasks completed',
    value: '9,412',
    delta: '+31.7%',
    deltaDirection: 'up',
    hint: 'Up 31.7 percent versus last month',
  },
]

export interface RevenuePoint {
  month: string
  revenue: number
}

export const revenueSeries: RevenuePoint[] = [
  { month: 'Jan', revenue: 28400 },
  { month: 'Feb', revenue: 30100 },
  { month: 'Mar', revenue: 29750 },
  { month: 'Apr', revenue: 32400 },
  { month: 'May', revenue: 31800 },
  { month: 'Jun', revenue: 35200 },
  { month: 'Jul', revenue: 37900 },
  { month: 'Aug', revenue: 36800 },
  { month: 'Sep', revenue: 40100 },
  { month: 'Oct', revenue: 43500 },
  { month: 'Nov', revenue: 46200 },
  { month: 'Dec', revenue: 48290 },
]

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

export const projects: Project[] = [
  {
    id: 'p1',
    name: 'Northwind onboarding revamp',
    owner: 'A. Haddad',
    status: 'active',
    progress: 72,
    health: 'on-track',
  },
  {
    id: 'p2',
    name: 'Acme billing migration',
    owner: 'S. Moreau',
    status: 'active',
    progress: 45,
    health: 'at-risk',
  },
  {
    id: 'p3',
    name: 'Helios AI assistant rollout',
    owner: 'J. Okafor',
    status: 'active',
    progress: 88,
    health: 'on-track',
  },
  {
    id: 'p4',
    name: 'Beacon mobile app launch',
    owner: 'L. Fontaine',
    status: 'paused',
    progress: 30,
    health: 'blocked',
  },
]

export const aiSuggestions: string[] = [
  'Summarize this week’s churn risk',
  'Draft the Q1 revenue report',
  'Which projects need attention today?',
]
