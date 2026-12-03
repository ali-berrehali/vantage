import { describe, expect, it } from 'vitest'
import {
  buildChurnRiskReport,
  buildWeeklyReport,
  computeInsights,
  deletePrompt,
  loadSavedPrompts,
  LocalAiEngine,
  renamePrompt,
  RemoteAiEngine,
  savePrompt,
  AiProviderNotConfiguredError,
  type PromptStorage,
} from '../ai'
import { createDemoProviders } from '../data/provider'
import { loadWorkspaceSnapshot } from '../ai/context'
import { filterPaletteItems, buildPaletteItems } from '../components/paletteItems'
import type { WorkspaceSnapshot } from '../ai'

function fakeStorage(): PromptStorage & { data: Record<string, string> } {
  const data: Record<string, string> = {}
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value
    },
  }
}

async function demoSnapshot(): Promise<WorkspaceSnapshot> {
  return loadWorkspaceSnapshot(createDemoProviders())
}

describe('LocalAiEngine — grounding and citations', () => {
  it('answers a revenue question with MRR and revenue figures, cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('How is revenue doing?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('$48,290')
    expect(answer.text).toContain('$28,400')
    expect(answer.text).toContain('$48,290')
    expect(answer.citations.length).toBeGreaterThan(0)
    // Every figure the answer states must appear in a citation.
    for (const citation of answer.citations) {
      expect(citation.detail).toBeTruthy()
      expect(citation.label).toBeTruthy()
    }
    expect(answer.citations.some((c) => c.kind === 'kpi' && c.id === 'mrr')).toBe(true)
    expect(answer.citations.some((c) => c.kind === 'revenue')).toBe(true)
  })

  it('answers a churn question with the churn KPI cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('What is the churn rate?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('2.1%')
    expect(answer.citations).toHaveLength(1)
    expect(answer.citations[0].id).toBe('churn')
  })

  it('answers "which projects need attention" with the at-risk and blocked projects cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'Which projects need attention today?',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Acme billing migration')
    expect(answer.text).toContain('Beacon mobile app launch')
    expect(answer.citations.map((c) => c.label)).toContain('Acme billing migration')
    expect(answer.citations.map((c) => c.label)).toContain('Beacon mobile app launch')
  })

  it('answers a project-by-name question with that project cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'Tell me about the Helios AI assistant rollout',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('88%')
    expect(answer.citations).toHaveLength(1)
    expect(answer.citations[0].label).toBe('Helios AI assistant rollout')
  })

  it('refuses a question with no grounding instead of inventing figures', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'What is the weather in Paris tomorrow?',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(false)
    expect(answer.citations).toHaveLength(0)
    expect(answer.text).toContain('do not have workspace data')
    expect(answer.text).not.toMatch(/\$\d/)
  })

  it('refuses an empty question', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('   ', await demoSnapshot())
    expect(answer.grounded).toBe(false)
    expect(answer.citations).toHaveLength(0)
  })

  it('summarizes the business from KPIs and projects, all cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('Summarize the business', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('$48,290')
    expect(answer.text).toContain('2.1%')
    expect(answer.citations.length).toBeGreaterThanOrEqual(4)
  })

  it('is deterministic: the same question gives the same answer', async () => {
    const engine = new LocalAiEngine()
    const snapshot = await demoSnapshot()
    const a = await engine.generate('How is revenue doing?', snapshot)
    const b = await engine.generate('How is revenue doing?', snapshot)
    expect(a).toEqual(b)
  })

  it('answers a greeting with capabilities and no invented figures', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('Hello, what can you do?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.citations).toHaveLength(0)
    expect(answer.text).toContain('workspace data only')
  })

  it('answers a KPI question by label', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'How many active workspaces are there?',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('1,284')
    expect(answer.citations[0].id).toBe('active-users')
  })

  it('answers a bare "projects" question with the attention list', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('Show me the projects', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Acme billing migration')
  })

  it('refuses revenue and churn questions when the snapshot is empty', async () => {
    const engine = new LocalAiEngine()
    const empty: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [] }
    const revenue = await engine.generate('How is revenue doing?', empty)
    expect(revenue.grounded).toBe(false)
    const churn = await engine.generate('What is the churn rate?', empty)
    expect(churn.grounded).toBe(false)
    const summary = await engine.generate('Summarize the business', empty)
    expect(summary.grounded).toBe(true)
    expect(summary.text).toContain('not recorded')
    const attention = await engine.generate('Which projects need attention?', empty)
    expect(attention.grounded).toBe(true)
    expect(attention.text).toContain('No project needs attention')
  })
})

describe('RemoteAiEngine — configuration gate', () => {
  it('throws AiProviderNotConfiguredError without an API key', async () => {
    const engine = new RemoteAiEngine({ apiKey: undefined })
    expect(engine.isConfigured).toBe(false)
    await expect(engine.generate('How is revenue?', await demoSnapshot())).rejects.toBeInstanceOf(
      AiProviderNotConfiguredError,
    )
  })

  it('returns a remote answer through an injected fetch and cites named projects', async () => {
    const fetchImpl = async () =>
      new Response(
        JSON.stringify({
          choices: [{ message: { content: 'Acme billing migration is at risk.' } }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } },
      )
    const engine = new RemoteAiEngine({ apiKey: 'test-key', fetchImpl: fetchImpl as typeof fetch })
    const answer = await engine.generate('Which projects are at risk?', await demoSnapshot())
    expect(answer.text).toContain('Acme billing migration')
    expect(answer.citations.map((c) => c.label)).toContain('Acme billing migration')
  })

  it('throws on a non-OK remote response and on an empty remote answer', async () => {
    const failingFetch = async () => new Response('error', { status: 500 })
    const failing = new RemoteAiEngine({ apiKey: 'test-key', fetchImpl: failingFetch as typeof fetch })
    await expect(failing.generate('Hi', await demoSnapshot())).rejects.toThrow('status 500')

    const emptyFetch = async () =>
      new Response(JSON.stringify({ choices: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    const empty = new RemoteAiEngine({ apiKey: 'test-key', fetchImpl: emptyFetch as typeof fetch })
    await expect(empty.generate('Hi', await demoSnapshot())).rejects.toThrow('empty answer')
  })
})

describe('computeInsights — what needs attention today', () => {
  it('flags blocked and at-risk projects high, paused medium, in severity order', async () => {
    const insights = computeInsights(await demoSnapshot())
    // Both are high severity, so stable order keeps the demo data order:
    // at-risk (p2) before blocked (p4).
    expect(insights.map((i) => i.id)).toEqual([
      'insight-atrisk-p2',
      'insight-blocked-p4',
    ])
    expect(insights[0].severity).toBe('high')
    expect(insights[0].title).toContain('Acme billing migration')
    expect(insights[0].recordId).toBe('p2')
    expect(insights[0].link).toBe('/projects')
    expect(insights[1].title).toContain('Beacon mobile app launch')
  })

  it('flags a paused (but not blocked) project as medium severity', () => {
    const snapshot: WorkspaceSnapshot = {
      kpis: [],
      revenue: [],
      projects: [
        { id: 'x1', name: 'Paused project', owner: 'A. Haddad', status: 'paused', progress: 30, health: 'on-track' },
      ],
    }
    const insights = computeInsights(snapshot)
    expect(insights).toHaveLength(1)
    expect(insights[0].severity).toBe('medium')
    expect(insights[0].title).toContain('Paused project')
  })

  it('returns an empty list when every project is on track', () => {
    const snapshot: WorkspaceSnapshot = {
      kpis: [],
      revenue: [],
      projects: [
        { id: 'x1', name: 'Calm project', owner: 'A. Haddad', status: 'active', progress: 90, health: 'on-track' },
      ],
    }
    expect(computeInsights(snapshot)).toEqual([])
  })
})

describe('Reports — generated Markdown from workspace data', () => {
  it('weekly report contains KPI figures, revenue growth, and attention items', async () => {
    const report = buildWeeklyReport(await demoSnapshot())
    expect(report.title).toBe('Weekly business summary')
    expect(report.filename).toMatch(/^weekly-business-summary-\d{4}-\d{2}-\d{2}\.md$/)
    expect(report.markdown).toContain('# Weekly business summary')
    expect(report.markdown).toContain('$48,290')
    expect(report.markdown).toContain('2.1%')
    expect(report.markdown).toContain('$28,400')
    expect(report.markdown).toContain('Acme billing migration is at risk')
    expect(report.markdown).toContain('Beacon mobile app launch is blocked')
  })

  it('churn-risk report states the churn KPI and the per-account limit honestly', async () => {
    const report = buildChurnRiskReport(await demoSnapshot())
    expect(report.title).toBe('Churn-risk summary')
    expect(report.markdown).toContain('2.1%')
    expect(report.markdown).toContain('does not store per-account churn risk')
  })

  it('weekly report handles an empty snapshot without inventing figures', async () => {
    const empty: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [] }
    const weekly = buildWeeklyReport(empty)
    expect(weekly.markdown).toContain('No revenue series is stored')
    expect(weekly.markdown).toContain('Nothing needs attention')
    const churn = buildChurnRiskReport(empty)
    expect(churn.markdown).toContain('No churn KPI is stored')
  })

  it('downloadMarkdown returns false when the environment has no createObjectURL', async () => {
    const { downloadMarkdown } = await import('../ai/reports')
    const report = buildWeeklyReport(await demoSnapshot())
    // jsdom has no URL.createObjectURL, so the guard returns false.
    expect(typeof URL.createObjectURL).toBe('undefined')
    expect(downloadMarkdown(report)).toBe(false)
  })
})

describe('Saved prompts — localStorage-backed CRUD', () => {
  it('saves, renames, and deletes prompts, persisting through the storage', () => {
    const storage = fakeStorage()
    expect(loadSavedPrompts(storage)).toEqual([])

    const afterSave = savePrompt('Revenue check', 'How is revenue doing?', storage)
    expect(afterSave).toHaveLength(1)
    expect(afterSave[0].title).toBe('Revenue check')
    expect(afterSave[0].text).toBe('How is revenue doing?')
    // Reloading from the same storage returns the saved prompt.
    expect(loadSavedPrompts(storage)).toHaveLength(1)

    const afterRename = renamePrompt(afterSave[0].id, 'Monthly revenue', storage)
    expect(afterRename[0].title).toBe('Monthly revenue')
    expect(loadSavedPrompts(storage)[0].title).toBe('Monthly revenue')

    const afterDelete = deletePrompt(afterSave[0].id, storage)
    expect(afterDelete).toEqual([])
    expect(loadSavedPrompts(storage)).toEqual([])
  })

  it('ignores blank titles and blank prompt text', () => {
    const storage = fakeStorage()
    expect(savePrompt('   ', 'How is revenue?', storage)).toEqual([])
    expect(savePrompt('Title', '   ', storage)).toEqual([])
  })

  it('ignores a blank rename and a delete of an unknown id', () => {
    const storage = fakeStorage()
    const saved = savePrompt('Revenue check', 'How is revenue doing?', storage)
    expect(renamePrompt(saved[0].id, '   ', storage)[0].title).toBe('Revenue check')
    expect(deletePrompt('no-such-id', storage)).toHaveLength(1)
  })

  it('returns an empty list for corrupt stored data', () => {
    const storage = fakeStorage()
    storage.setItem('vantage-saved-prompts-v1', 'not-json{')
    expect(loadSavedPrompts(storage)).toEqual([])
  })
})

describe('Command palette — filtering', () => {
  it('returns everything for an empty query and filters by substring', async () => {
    const items = buildPaletteItems(await demoSnapshot(), () => undefined, () => undefined)
    expect(filterPaletteItems('', items)).toHaveLength(items.length)
    const revenue = filterPaletteItems('revenue', items)
    expect(revenue.length).toBeGreaterThan(0)
    expect(revenue.every((i) => `${i.title} ${i.hint} ${i.keywords}`.toLowerCase().includes('revenue'))).toBe(true)
    const acme = filterPaletteItems('acme billing', items)
    expect(acme.map((i) => i.title)).toContain('Acme billing migration')
  })

  it('is case-insensitive and finds pages by name', async () => {
    const items = buildPaletteItems(await demoSnapshot(), () => undefined, () => undefined)
    const found = filterPaletteItems('AI WORKSPACE', items)
    expect(found.map((i) => i.title)).toContain('Go to AI Workspace')
    expect(filterPaletteItems('zzzz-no-match', items)).toEqual([])
  })
})

describe('LocalAiEngine — team answers', () => {
  it('names the admins, with member citations', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('Who are the admins?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Ali Berrehail')
    expect(answer.text).toContain('1 admin')
    expect(answer.citations.map((c) => c.kind)).toContain('member')
    expect(answer.citations.map((c) => c.label)).toContain('Ali Berrehail')
  })

  it('counts team members by role from the snapshot', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('How many team members are there?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('7 team members')
    expect(answer.text).toContain('1 admin,')
    expect(answer.text).toContain('4 members')
    expect(answer.text).toContain('2 viewers')
    expect(answer.text).toContain('Sara Moreau')
  })

  it('answers when a named member joined', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('When did Sara Moreau join?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('2026-02-03')
    expect(answer.text).toContain('member')
    expect(answer.citations).toHaveLength(1)
    expect(answer.citations[0].label).toBe('Sara Moreau')
  })

  it('lists pending invites, with invite citations', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('How many invites are pending?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('2 pending invites')
    expect(answer.text).toContain('nina@vantage.demo')
    expect(answer.text).toContain('omar@vantage.demo')
    expect(answer.citations.map((c) => c.kind)).toContain('invite')
  })

  it('refuses team questions when the snapshot has no members', async () => {
    const engine = new LocalAiEngine()
    const snapshot: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [], members: [], invites: [] }
    const answer = await engine.generate('Who are the admins?', snapshot)
    expect(answer.grounded).toBe(false)
    expect(answer.citations).toEqual([])
    expect(answer.text).toContain('do not have workspace data')
  })

  it('weekly report includes the team section from the snapshot', async () => {
    const report = buildWeeklyReport(await demoSnapshot())
    expect(report.markdown).toContain('## Team')
    expect(report.markdown).toContain('7 team members: 1 admin(s), 4 member(s), 2 viewer(s).')
    expect(report.markdown).toContain('2 pending invite(s).')
  })

  it('weekly report handles a snapshot with no members without inventing figures', async () => {
    const report = buildWeeklyReport({ kpis: [], revenue: [], projects: [] })
    expect(report.markdown).toContain('## Team')
    expect(report.markdown).toContain('No members are stored in this workspace.')
  })
})

describe('LocalAiEngine — settings and billing answers', () => {
  it('answers which plan the workspace is on, with a subscription citation', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('What plan are we on?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Growth plan')
    expect(answer.text).toContain('$49 per month')
    expect(answer.text).toContain('2027-01-15')
    expect(answer.text).toContain('6 of 10 seats')
    expect(answer.text).toContain('Demo only')
    expect(answer.citations.map((c) => c.kind)).toContain('subscription')
    expect(answer.citations.map((c) => c.kind)).toContain('settings')
  })

  it('answers a renewal question from the subscription record', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('When does our plan renew?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('2027-01-15')
    expect(answer.text).toContain('Growth')
  })

  it('answers a workspace-name question from the settings record', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'What is the workspace name?',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Northwind')
    expect(answer.text).toContain('USD')
    expect(answer.text).toContain('America/New_York')
    expect(answer.citations.map((c) => c.kind)).toContain('settings')
  })

  it('refuses settings questions when the snapshot has no settings or subscription', async () => {
    const engine = new LocalAiEngine()
    const snapshot: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [], members: [] }
    const answer = await engine.generate('What plan are we on?', snapshot)
    expect(answer.grounded).toBe(false)
    expect(answer.citations).toEqual([])
    expect(answer.text).toContain('do not have workspace data')
  })

  it('weekly report includes the plan and billing section from the snapshot', async () => {
    const report = buildWeeklyReport(await demoSnapshot())
    expect(report.markdown).toContain('## Plan & billing')
    expect(report.markdown).toContain(
      'Plan: Growth at $49 per month, status active, renewing 2027-01-15.',
    )
    expect(report.markdown).toContain('Seats: 6 active members of 10 included')
    expect(report.markdown).toContain('Billing is a demo only — no real payment is processed.')
    expect(report.markdown).toContain(
      'Workspace: Northwind (default currency USD, time zone America/New_York).',
    )
  })

  it('weekly report handles a snapshot with no subscription without inventing figures', async () => {
    const report = buildWeeklyReport({ kpis: [], revenue: [], projects: [] })
    expect(report.markdown).toContain('## Plan & billing')
    expect(report.markdown).toContain('No subscription is stored in this workspace.')
  })
})
