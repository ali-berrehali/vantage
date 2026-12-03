/**
 * Data-provider interface and implementations.
 *
 * Views never touch raw arrays or fetch directly: they read through a
 * DataProvider<T>. Phase 2 ships an in-memory provider seeded with the
 * Phase 1 demo dataset and a REST stub that fails loudly until a real
 * backend is configured (Phase 4+).
 */

import type { ActivityLogEntry, Cohort, Cycle, FunnelStage, Invite, Kpi, Member, Project, RevenuePoint, Subscription, WorkItem, WorkspaceSettings } from './demo'

export interface ListOptions<T> {
  /** Exact-match filters: every provided field must equal the record's value. */
  filter?: Partial<T>
  /** Case-insensitive substring match across the record's string fields. */
  search?: string
  /** Field to sort by. */
  sortBy?: keyof T
  sortDirection?: 'asc' | 'desc'
  /** 1-based page number (default 1). */
  page?: number
  /** Rows per page (default: all rows). */
  pageSize?: number
}

export interface ListResult<T> {
  items: T[]
  /** Total rows matching filter/search, before pagination. */
  total: number
  page: number
  pageSize: number
}

export interface DataProvider<T> {
  list(options?: ListOptions<T>): Promise<ListResult<T>>
  getOne(id: string): Promise<T | null>
  create(input: Omit<T, 'id'>): Promise<T>
  update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<T>
  delete(id: string): Promise<boolean>
}

/** Thrown by update() when no record with the given id exists. */
export class NotFoundError extends Error {
  constructor(id: string) {
    super(`No record found with id "${id}"`)
    this.name = 'NotFoundError'
  }
}

/** Thrown by RestDataProvider until a backend URL is configured. */
export class DataProviderNotConfiguredError extends Error {
  constructor() {
    super(
      'RestDataProvider is not configured: no backend URL has been set. ' +
        'Use InMemoryDataProvider for demo data, or configure a backend first.',
    )
    this.name = 'DataProviderNotConfiguredError'
  }
}

function matchesFilter<T>(record: T, filter: Partial<T>): boolean {
  return Object.entries(filter).every(([key, value]) => {
    if (value === undefined) return true
    return (record as Record<string, unknown>)[key] === value
  })
}

function matchesSearch<T>(record: T, search: string): boolean {
  const needle = search.toLowerCase()
  return Object.values(record as Record<string, unknown>).some(
    (value) => typeof value === 'string' && value.toLowerCase().includes(needle),
  )
}

function compareValues(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b
  return String(a ?? '').localeCompare(String(b ?? ''))
}

/**
 * In-memory provider. Holds its own copy of the seed rows, so mutations
 * never leak back into the seed data and two providers never share state.
 */
export class InMemoryDataProvider<T extends { id: string }>
  implements DataProvider<T>
{
  private rows: T[]
  private nextId: number

  constructor(seed: T[] = []) {
    this.rows = seed.map((row) => ({ ...row }))
    this.nextId = 1
  }

  async list(options: ListOptions<T> = {}): Promise<ListResult<T>> {
    let items = [...this.rows]
    if (options.filter) {
      items = items.filter((row) => matchesFilter(row, options.filter!))
    }
    if (options.search) {
      items = items.filter((row) => matchesSearch(row, options.search!))
    }
    if (options.sortBy) {
      const key = options.sortBy
      const factor = options.sortDirection === 'desc' ? -1 : 1
      items.sort(
        (a, b) =>
          compareValues(
            (a as Record<string, unknown>)[key as string],
            (b as Record<string, unknown>)[key as string],
          ) * factor,
      )
    }
    const total = items.length
    const page = Math.max(1, options.page ?? 1)
    const pageSize = options.pageSize ?? total
    const start = (page - 1) * pageSize
    return {
      items: items.slice(start, start + pageSize).map((row) => ({ ...row })),
      total,
      page,
      pageSize,
    }
  }

  async getOne(id: string): Promise<T | null> {
    const found = this.rows.find((row) => row.id === id)
    return found ? { ...found } : null
  }

  async create(input: Omit<T, 'id'>): Promise<T> {
    const id = `generated-${this.nextId}`
    this.nextId += 1
    const created = { ...input, id } as T
    this.rows.push(created)
    return { ...created }
  }

  async update(id: string, patch: Partial<Omit<T, 'id'>>): Promise<T> {
    const index = this.rows.findIndex((row) => row.id === id)
    if (index === -1) throw new NotFoundError(id)
    this.rows[index] = { ...this.rows[index], ...patch }
    return { ...this.rows[index] }
  }

  async delete(id: string): Promise<boolean> {
    const index = this.rows.findIndex((row) => row.id === id)
    if (index === -1) return false
    this.rows.splice(index, 1)
    return true
  }
}

/**
 * REST adapter stub. Implements the same interface so views can switch
 * providers without changing code, but every call fails loudly until a
 * backend is wired up — silent fallbacks to demo data are never allowed.
 */
export class RestDataProvider<T extends { id: string }>
  implements DataProvider<T>
{
  private readonly baseUrl: string | undefined

  constructor(baseUrl?: string) {
    this.baseUrl = baseUrl
  }

  private fail(): never {
    if (!this.baseUrl) throw new DataProviderNotConfiguredError()
    throw new DataProviderNotConfiguredError()
  }

  async list(): Promise<ListResult<T>> {
    this.fail()
  }

  async getOne(): Promise<T | null> {
    this.fail()
  }

  async create(): Promise<T> {
    this.fail()
  }

  async update(): Promise<T> {
    this.fail()
  }

  async delete(): Promise<boolean> {
    this.fail()
  }
}

// ---------------------------------------------------------------------------
// Demo seed data (moved here from the Phase 1 demo module so views read it
// only through a provider). Static, clearly labelled sample data.
// ---------------------------------------------------------------------------

export const seedKpis: Kpi[] = [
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

export const seedRevenueSeries: RevenuePoint[] = [
  { id: 'r1', month: 'Jan', revenue: 28400 },
  { id: 'r2', month: 'Feb', revenue: 30100 },
  { id: 'r3', month: 'Mar', revenue: 29750 },
  { id: 'r4', month: 'Apr', revenue: 32400 },
  { id: 'r5', month: 'May', revenue: 31800 },
  { id: 'r6', month: 'Jun', revenue: 35200 },
  { id: 'r7', month: 'Jul', revenue: 37900 },
  { id: 'r8', month: 'Aug', revenue: 36800 },
  { id: 'r9', month: 'Sep', revenue: 40100 },
  { id: 'r10', month: 'Oct', revenue: 43500 },
  { id: 'r11', month: 'Nov', revenue: 46200 },
  { id: 'r12', month: 'Dec', revenue: 48290 },
]

export const seedProjects: Project[] = [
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

export interface DemoProviders {
  kpiProvider: DataProvider<Kpi>
  revenueProvider: DataProvider<RevenuePoint>
  projectProvider: DataProvider<Project>
  cohortProvider: DataProvider<Cohort>
  funnelProvider: DataProvider<FunnelStage>
  workItemProvider: DataProvider<WorkItem>
  cycleProvider: DataProvider<Cycle>
  memberProvider: DataProvider<Member>
  inviteProvider: DataProvider<Invite>
  activityLogProvider: DataProvider<ActivityLogEntry>
  settingsProvider: DataProvider<WorkspaceSettings>
  subscriptionProvider: DataProvider<Subscription>
}

/**
 * Monthly signup cohorts (Phase 4 demo data). Month-1 retention
 * averages ~98%, i.e. ~2% churn — consistent with the 2.1% monthly
 * churn KPI. Newer cohorts have shorter retention histories.
 */
export const seedCohorts: Cohort[] = [
  { id: 'c1', cohort: 'Jan', customers: 120, retained: [120, 118, 115, 113, 111, 109] },
  { id: 'c2', cohort: 'Feb', customers: 140, retained: [140, 137, 134, 132, 130] },
  { id: 'c3', cohort: 'Mar', customers: 165, retained: [165, 162, 158, 155] },
  { id: 'c4', cohort: 'Apr', customers: 150, retained: [150, 147, 144] },
  { id: 'c5', cohort: 'May', customers: 180, retained: [180, 176] },
  { id: 'c6', cohort: 'Jun', customers: 210, retained: [210] },
]

/**
 * Signup → trial → paid funnel (Phase 4 demo data). The final stage,
 * 1,284 paying customers, matches the "Active workspaces" KPI exactly.
 */
export const seedFunnel: FunnelStage[] = [
  { id: 'f1', stage: 'Signed up', count: 4820 },
  { id: 'f2', stage: 'Started trial', count: 2940 },
  { id: 'f3', stage: 'Paid', count: 1284 },
]

/**
 * Demo work items (Phase 4, projects). Three per demo project, spread
 * across the board so every column has cards. Done items carry the
 * date they were completed, which the cycle burndown counts.
 */
export const seedWorkItems: WorkItem[] = [
  // Northwind onboarding revamp (p1)
  { id: 'w1', title: 'Map the current onboarding flow', projectId: 'p1', project: 'Northwind onboarding revamp', status: 'done', assignee: 'A. Haddad', priority: 'high', dueDate: '2026-12-02', completedDate: '2026-12-01' },
  { id: 'w2', title: 'Draft the new welcome email sequence', projectId: 'p1', project: 'Northwind onboarding revamp', status: 'doing', assignee: 'S. Moreau', priority: 'medium', dueDate: '2026-12-09' },
  { id: 'w3', title: 'Prototype the guided setup checklist', projectId: 'p1', project: 'Northwind onboarding revamp', status: 'todo', assignee: 'J. Okafor', priority: 'high', dueDate: '2026-12-16' },
  // Acme billing migration (p2)
  { id: 'w4', title: 'Audit legacy invoices for mismatched totals', projectId: 'p2', project: 'Acme billing migration', status: 'done', assignee: 'S. Moreau', priority: 'high', dueDate: '2026-12-03', completedDate: '2026-12-03' },
  { id: 'w5', title: 'Migrate proration rules to the new engine', projectId: 'p2', project: 'Acme billing migration', status: 'doing', assignee: 'L. Fontaine', priority: 'high', dueDate: '2026-12-11' },
  { id: 'w6', title: 'Write the billing cutover runbook', projectId: 'p2', project: 'Acme billing migration', status: 'todo', assignee: 'A. Haddad', priority: 'medium', dueDate: '2026-12-18' },
  // Helios AI assistant rollout (p3)
  { id: 'w7', title: 'Ship the grounded-answer citations UI', projectId: 'p3', project: 'Helios AI assistant rollout', status: 'done', assignee: 'J. Okafor', priority: 'medium', dueDate: '2026-12-01', completedDate: '2026-11-30' },
  { id: 'w8', title: 'Add saved prompts to the AI workspace', projectId: 'p3', project: 'Helios AI assistant rollout', status: 'doing', assignee: 'J. Okafor', priority: 'medium', dueDate: '2026-12-10' },
  { id: 'w9', title: 'Measure answer grounding rate for the week', projectId: 'p3', project: 'Helios AI assistant rollout', status: 'todo', assignee: 'S. Moreau', priority: 'low', dueDate: '2026-12-17' },
  // Beacon mobile app launch (p4)
  { id: 'w10', title: 'Fix the launch-blocking login crash', projectId: 'p4', project: 'Beacon mobile app launch', status: 'doing', assignee: 'L. Fontaine', priority: 'high', dueDate: '2026-12-08' },
  { id: 'w11', title: 'Prepare the app-store screenshots', projectId: 'p4', project: 'Beacon mobile app launch', status: 'todo', assignee: 'A. Haddad', priority: 'medium', dueDate: '2026-12-15' },
  { id: 'w12', title: 'Draft the launch announcement post', projectId: 'p4', project: 'Beacon mobile app launch', status: 'todo', assignee: 'L. Fontaine', priority: 'low', dueDate: '2026-12-19' },
]

/**
 * Demo cycles (Phase 4, projects). The active cycle covers the first
 * two weeks of December 2026 and scopes the items due in that window;
 * the second cycle starts after it, and the third is an empty cycle
 * used to exercise the empty-burndown edge case.
 */
export const seedCycles: Cycle[] = [
  {
    id: 'cy1',
    name: 'Cycle 7 — December launch push',
    startDate: '2026-12-01',
    endDate: '2026-12-14',
    workItemIds: ['w1', 'w2', 'w3', 'w4', 'w5', 'w7', 'w8', 'w10'],
  },
  {
    id: 'cy2',
    name: 'Cycle 8 — Cutover and polish',
    startDate: '2026-12-15',
    endDate: '2026-12-28',
    workItemIds: ['w6', 'w9', 'w11', 'w12'],
  },
  {
    id: 'cy3',
    name: 'Cycle 9 — Planning (empty)',
    startDate: '2026-12-29',
    endDate: '2027-01-11',
    workItemIds: [],
  },
]

/**
 * Demo members (Phase 4, team). The first three are the demo auth
 * users (same ids, names, emails, and roles as `src/auth/demoUsers`),
 * so the team list and the sign-in list never disagree. The other
 * four are ordinary demo members; Tom Becker is still invited, not
 * yet active.
 */
export const seedMembers: Member[] = [
  { id: 'm1', name: 'Ali Berrehail', email: 'admin@vantage.demo', role: 'admin', status: 'active', joinedDate: '2026-01-15' },
  { id: 'm2', name: 'Sara Moreau', email: 'member@vantage.demo', role: 'member', status: 'active', joinedDate: '2026-02-03' },
  { id: 'm3', name: 'Jon Okafor', email: 'viewer@vantage.demo', role: 'viewer', status: 'active', joinedDate: '2026-03-10' },
  { id: 'm4', name: 'Lena Fontaine', email: 'lena@vantage.demo', role: 'member', status: 'active', joinedDate: '2026-04-22' },
  { id: 'm5', name: 'Marco Reyes', email: 'marco@vantage.demo', role: 'member', status: 'active', joinedDate: '2026-06-08' },
  { id: 'm6', name: 'Priya Nair', email: 'priya@vantage.demo', role: 'viewer', status: 'active', joinedDate: '2026-09-14' },
  { id: 'm7', name: 'Tom Becker', email: 'tom@vantage.demo', role: 'member', status: 'invited', joinedDate: '2026-11-30' },
]

/** Demo invites (Phase 4, team): two pending, one accepted (Priya). */
export const seedInvites: Invite[] = [
  { id: 'i1', email: 'nina@vantage.demo', role: 'member', status: 'pending', sentDate: '2026-12-01' },
  { id: 'i2', email: 'omar@vantage.demo', role: 'viewer', status: 'pending', sentDate: '2026-12-02' },
  { id: 'i3', email: 'priya@vantage.demo', role: 'viewer', status: 'accepted', sentDate: '2026-09-14' },
]

/**
 * Seeded activity log (Phase 4, team), oldest first; the page shows
 * newest first. Every entry matches the seed data it describes:
 * Priya's accepted invite is her join, Sara's role change is in the
 * past, and the two pending invites are the two newest entries.
 */
export const seedActivityLog: ActivityLogEntry[] = [
  { id: 'a1', actor: 'Ali Berrehail', action: 'invited', target: 'Priya Nair', timestamp: '2026-09-14T09:12:00Z' },
  { id: 'a2', actor: 'Ali Berrehail', action: 'changed the role of', target: 'Sara Moreau from viewer to member', timestamp: '2026-10-05T14:30:00Z' },
  { id: 'a3', actor: 'Ali Berrehail', action: 'invited', target: 'Tom Becker', timestamp: '2026-11-30T11:05:00Z' },
  { id: 'a4', actor: 'Ali Berrehail', action: 'invited', target: 'nina@vantage.demo', timestamp: '2026-12-01T10:20:00Z' },
  { id: 'a5', actor: 'Ali Berrehail', action: 'invited', target: 'omar@vantage.demo', timestamp: '2026-12-02T15:44:00Z' },
]

/**
 * Demo workspace settings (Phase 4, settings & billing). One row:
 * the demo workspace belongs to Northwind, the customer behind the
 * first demo project. The currency and time zone are the values the
 * demo reports are formatted in.
 */
export const seedWorkspaceSettings: WorkspaceSettings[] = [
  {
    id: 'ws1',
    workspaceName: 'Northwind',
    defaultCurrency: 'USD',
    timezone: 'America/New_York',
  },
]

/**
 * Demo subscription (Phase 4, settings & billing). The Growth plan
 * covers 10 seats and 3 workspaces: the 6 active members and the
 * single demo workspace fit inside it with room to spare. The
 * renewal date is in the future relative to the December 2026 demo
 * data. Billing is a stub — no real payment is processed and no card
 * is stored anywhere.
 */
export const seedSubscription: Subscription[] = [
  {
    id: 'sub1',
    planName: 'Growth',
    priceMonthly: 49,
    seatsIncluded: 10,
    workspacesIncluded: 3,
    renewalDate: '2027-01-15',
    status: 'active',
  },
]

/** Fresh demo providers, each seeded with the demo dataset. */
export function createDemoProviders(): DemoProviders {
  return {
    kpiProvider: new InMemoryDataProvider<Kpi>(seedKpis),
    revenueProvider: new InMemoryDataProvider<RevenuePoint>(seedRevenueSeries),
    projectProvider: new InMemoryDataProvider<Project>(seedProjects),
    cohortProvider: new InMemoryDataProvider<Cohort>(seedCohorts),
    funnelProvider: new InMemoryDataProvider<FunnelStage>(seedFunnel),
    workItemProvider: new InMemoryDataProvider<WorkItem>(seedWorkItems),
    cycleProvider: new InMemoryDataProvider<Cycle>(seedCycles),
    memberProvider: new InMemoryDataProvider<Member>(seedMembers),
    inviteProvider: new InMemoryDataProvider<Invite>(seedInvites),
    activityLogProvider: new InMemoryDataProvider<ActivityLogEntry>(seedActivityLog),
    settingsProvider: new InMemoryDataProvider<WorkspaceSettings>(seedWorkspaceSettings),
    subscriptionProvider: new InMemoryDataProvider<Subscription>(seedSubscription),
  }
}
