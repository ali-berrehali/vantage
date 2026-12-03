import { describe, expect, it } from 'vitest'
import { loadWorkspaceSnapshot, LocalAiEngine } from '../ai'
import { buildBurndown, computeModuleRollups, moveStatus, nextStatus, previousStatus } from '../projects'
import type { Cycle, WorkItem } from '../data/demo'
import { createDemoProviders, seedCycles, seedProjects, seedWorkItems } from '../data/provider'

const engine = new LocalAiEngine()

async function demoSnapshot() {
  return loadWorkspaceSnapshot(createDemoProviders())
}

describe('work-item move helpers', () => {
  it('moves forward and backward through To do / Doing / Done', () => {
    expect(nextStatus('todo')).toBe('doing')
    expect(nextStatus('doing')).toBe('done')
    expect(nextStatus('done')).toBeNull()
    expect(previousStatus('done')).toBe('doing')
    expect(previousStatus('doing')).toBe('todo')
    expect(previousStatus('todo')).toBeNull()
    expect(moveStatus('todo', 'next')).toBe('doing')
    expect(moveStatus('done', 'previous')).toBe('doing')
    expect(moveStatus('todo', 'previous')).toBeNull()
    expect(moveStatus('done', 'next')).toBeNull()
  })
})

describe('work-item and cycle providers', () => {
  it('seed 12 work items across the 4 demo projects', async () => {
    const { workItemProvider, cycleProvider } = createDemoProviders()
    expect((await workItemProvider.list()).total).toBe(seedWorkItems.length)
    expect((await workItemProvider.list()).total).toBe(12)
    const northwind = await workItemProvider.list({ filter: { projectId: 'p1' } })
    expect(northwind.total).toBe(3)
    const doing = await workItemProvider.list({ filter: { status: 'doing' } })
    expect(doing.total).toBe(4)
    expect((await cycleProvider.list()).total).toBe(seedCycles.length)
    expect((await cycleProvider.list()).total).toBe(3)
    expect((await cycleProvider.getOne('cy1'))?.name).toBe(
      'Cycle 7 — December launch push',
    )
  })

  it('updates a work item status through the provider (board move)', async () => {
    const { workItemProvider } = createDemoProviders()
    const updated = await workItemProvider.update('w3', { status: 'doing' })
    expect(updated.status).toBe('doing')
    expect(updated.title).toBe('Prototype the guided setup checklist')
    expect((await workItemProvider.getOne('w3'))?.status).toBe('doing')
    // The seed data is untouched by the provider copy.
    expect(seedWorkItems.find((item) => item.id === 'w3')?.status).toBe('todo')
  })

  it('creates and deletes a work item and a cycle', async () => {
    const { workItemProvider, cycleProvider } = createDemoProviders()
    const created = await workItemProvider.create({
      title: 'New item',
      projectId: 'p1',
      project: 'Northwind onboarding revamp',
      status: 'todo',
      assignee: 'A. Haddad',
      priority: 'low',
      dueDate: '2026-12-20',
    })
    expect(created.id).toMatch(/^generated-/)
    expect((await workItemProvider.list()).total).toBe(13)
    expect(await workItemProvider.delete(created.id)).toBe(true)
    expect((await workItemProvider.list()).total).toBe(12)

    const cycle = await cycleProvider.create({
      name: 'Cycle 10',
      startDate: '2027-01-12',
      endDate: '2027-01-25',
      workItemIds: [],
    })
    expect((await cycleProvider.list()).total).toBe(4)
    expect(await cycleProvider.delete(cycle.id)).toBe(true)
    expect((await cycleProvider.list()).total).toBe(3)
  })

  it('updates a cycle scope through the provider', async () => {
    const { cycleProvider } = createDemoProviders()
    const updated = await cycleProvider.update('cy3', {
      workItemIds: ['w11'],
    })
    expect(updated.workItemIds).toEqual(['w11'])
  })
})

describe('cycle burndown math', () => {
  const cycle: Cycle = {
    id: 'test',
    name: 'Test cycle',
    startDate: '2026-12-01',
    endDate: '2026-12-07',
    workItemIds: ['a', 'b', 'c', 'd'],
  }
  const items: WorkItem[] = [
    { id: 'a', title: 'A', projectId: 'p1', project: 'P1', status: 'done', assignee: 'Ann', priority: 'high', dueDate: '2026-12-02', completedDate: '2026-12-01' },
    { id: 'b', title: 'B', projectId: 'p1', project: 'P1', status: 'done', assignee: 'Ann', priority: 'medium', dueDate: '2026-12-03', completedDate: '2026-12-03' },
    { id: 'c', title: 'C', projectId: 'p1', project: 'P1', status: 'doing', assignee: 'Ann', priority: 'low', dueDate: '2026-12-05' },
    { id: 'd', title: 'D', projectId: 'p1', project: 'P1', status: 'todo', assignee: 'Ann', priority: 'low', dueDate: '2026-12-06' },
  ]

  it('burns the ideal line linearly to zero and counts completions', () => {
    const burndown = buildBurndown(cycle, items, '2026-12-04')
    expect(burndown.total).toBe(4)
    expect(burndown.done).toBe(2)
    expect(burndown.remaining).toBe(2)
    expect(burndown.status).toBe('active')
    expect(burndown.points).toHaveLength(7)
    expect(burndown.points[0]).toMatchObject({ date: '2026-12-01', ideal: 4, actual: 3 })
    expect(burndown.points[2]).toMatchObject({ date: '2026-12-03', ideal: 2.7, actual: 2 })
    expect(burndown.points[6]).toMatchObject({ date: '2026-12-07', ideal: 0, actual: null })
    // Future days inside a running cycle are not yet known.
    expect(burndown.points[4].actual).toBeNull()
  })

  it('handles an empty cycle: every point is zero remaining', () => {
    const empty: Cycle = { ...cycle, workItemIds: [] }
    const burndown = buildBurndown(empty, items, '2026-12-04')
    expect(burndown.total).toBe(0)
    expect(burndown.done).toBe(0)
    expect(burndown.remaining).toBe(0)
    expect(burndown.points.every((p) => p.ideal === 0)).toBe(true)
    expect(burndown.points[0].actual).toBe(0)
    expect(
      burndown.points.every((p) => p.actual === 0 || p.actual === null),
    ).toBe(true)
  })

  it('handles a cycle that has not started: status not-started, actual unknown', () => {
    const burndown = buildBurndown(cycle, items, '2026-11-25')
    expect(burndown.status).toBe('not-started')
    expect(burndown.points.every((p) => p.actual === null)).toBe(true)
    expect(burndown.points[0].ideal).toBe(4)
    expect(burndown.points[6].ideal).toBe(0)
  })

  it('handles a cycle that has ended: final point shows what was left undone', () => {
    const burndown = buildBurndown(cycle, items, '2026-12-10')
    expect(burndown.status).toBe('ended')
    expect(burndown.points[6]).toMatchObject({ date: '2026-12-07', ideal: 0, actual: 2 })
    expect(burndown.points.every((p) => p.actual !== null)).toBe(true)
  })

  it('counts a done item without a completed date only from the end date', () => {
    const noDate: WorkItem[] = [
      { id: 'a', title: 'A', projectId: 'p1', project: 'P1', status: 'done', assignee: 'Ann', priority: 'high', dueDate: '2026-12-02' },
    ]
    const oneItemCycle: Cycle = { ...cycle, workItemIds: ['a'] }
    const burndown = buildBurndown(oneItemCycle, noDate, '2026-12-10')
    expect(burndown.points[0].actual).toBe(1)
    expect(burndown.points[6].actual).toBe(0)
  })

  it('ignores cycle ids that do not resolve to real work items', () => {
    const ghost: Cycle = { ...cycle, workItemIds: ['a', 'missing'] }
    const burndown = buildBurndown(ghost, items, '2026-12-04')
    expect(burndown.total).toBe(1)
  })

  it('matches the seeded active cycle on a fixed date', () => {
    const seeded = seedCycles[0]
    const burndown = buildBurndown(seeded, seedWorkItems, '2026-12-04')
    expect(burndown.total).toBe(8)
    expect(burndown.done).toBe(3)
    expect(burndown.remaining).toBe(5)
    expect(burndown.points).toHaveLength(14)
    expect(burndown.points[0].ideal).toBe(8)
    expect(burndown.points[13].ideal).toBe(0)
  })
})

describe('module progress roll-ups', () => {
  it('rolls up done counts and percentages per project', () => {
    const rollups = computeModuleRollups(seedProjects, seedWorkItems)
    expect(rollups).toHaveLength(4)
    const northwind = rollups.find((r) => r.project.id === 'p1')!
    expect(northwind).toMatchObject({ total: 3, done: 1, doing: 1, todo: 1, percentComplete: 33 })
    const beacon = rollups.find((r) => r.project.id === 'p4')!
    expect(beacon).toMatchObject({ total: 3, done: 0, percentComplete: 0 })
  })

  it('reports 0% (never NaN) for a project with no work items', () => {
    const rollups = computeModuleRollups(seedProjects, [])
    expect(rollups.every((r) => r.total === 0 && r.percentComplete === 0)).toBe(true)
  })
})

describe('AI engine: work items and cycles', () => {
  it('answers how many work items are in progress overall', async () => {
    const snapshot = await demoSnapshot()
    const answer = await engine.generate(
      'How many work items are in progress?',
      snapshot,
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('4 work items are in progress')
    expect(answer.citations).toHaveLength(4)
    expect(answer.citations.every((c) => c.kind === 'work-item')).toBe(true)
  })

  it('answers how many items are in progress in one named project', async () => {
    const snapshot = await demoSnapshot()
    const answer = await engine.generate(
      'How many work items are in progress in Acme billing migration?',
      snapshot,
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('1 work item is in progress in Acme billing migration')
    expect(answer.text).toContain('Migrate proration rules to the new engine')
    expect(answer.citations).toHaveLength(1)
  })

  it('summarises work items by status when no status is asked for', async () => {
    const snapshot = await demoSnapshot()
    const answer = await engine.generate(
      'What work items do we have?',
      snapshot,
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('12 work items: 5 to do, 4 in progress, 3 done')
  })

  it('answers cycle questions with scope and done counts', async () => {
    const snapshot = await demoSnapshot()
    const answer = await engine.generate('What cycles do we have?', snapshot)
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('Cycle 7 — December launch push')
    expect(answer.text).toContain('8 work items in scope, 3 done')
    expect(answer.citations.every((c) => c.kind === 'cycle')).toBe(true)
  })

  it('refuses work-item questions with no grounding instead of inventing figures', async () => {
    const snapshot = await demoSnapshot()
    snapshot.workItems = []
    const answer = await engine.generate(
      'How many work items are in progress?',
      snapshot,
    )
    expect(answer.grounded).toBe(false)
    expect(answer.citations).toHaveLength(0)
  })

  it('snapshot includes work items and cycles from the providers', async () => {
    const snapshot = await demoSnapshot()
    expect(snapshot.workItems).toHaveLength(12)
    expect(snapshot.cycles).toHaveLength(3)
  })
})
