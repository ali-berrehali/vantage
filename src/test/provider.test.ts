import { describe, expect, it } from 'vitest'
import {
  DataProviderNotConfiguredError,
  InMemoryDataProvider,
  NotFoundError,
  RestDataProvider,
  createDemoProviders,
  seedKpis,
  seedProjects,
  seedRevenueSeries,
  type DataProvider,
} from '../data/provider'
import type { Project } from '../data/demo'

const seed: Project[] = [
  { id: 'a', name: 'Alpha', owner: 'Ann', status: 'active', progress: 10, health: 'on-track' },
  { id: 'b', name: 'Beta', owner: 'Bob', status: 'paused', progress: 50, health: 'at-risk' },
  { id: 'c', name: 'Gamma', owner: 'Ann', status: 'active', progress: 90, health: 'blocked' },
]

function fresh(): InMemoryDataProvider<Project> {
  return new InMemoryDataProvider<Project>(seed)
}

describe('InMemoryDataProvider', () => {
  it('lists all rows with a total', async () => {
    const result = await fresh().list()
    expect(result.items).toHaveLength(3)
    expect(result.total).toBe(3)
    expect(result.page).toBe(1)
  })

  it('returns copies, so callers cannot mutate stored rows', async () => {
    const provider = fresh()
    const result = await provider.list()
    result.items[0].name = 'Mutated'
    const again = await provider.getOne('a')
    expect(again?.name).toBe('Alpha')
  })

  it('does not share state between providers seeded from the same array', async () => {
    const first = fresh()
    const second = fresh()
    await first.delete('a')
    expect((await second.list()).total).toBe(3)
  })

  it('gets one row by id and returns null for a missing id', async () => {
    const provider = fresh()
    expect((await provider.getOne('b'))?.name).toBe('Beta')
    expect(await provider.getOne('missing')).toBeNull()
  })

  it('creates a row with a generated id', async () => {
    const provider = fresh()
    const created = await provider.create({
      name: 'Delta',
      owner: 'Dee',
      status: 'active',
      progress: 0,
      health: 'on-track',
    })
    expect(created.id).toMatch(/^generated-/)
    expect((await provider.list()).total).toBe(4)
    expect((await provider.getOne(created.id))?.name).toBe('Delta')
  })

  it('updates a row and throws NotFoundError for a missing id', async () => {
    const provider = fresh()
    const updated = await provider.update('b', { progress: 55, status: 'active' })
    expect(updated.progress).toBe(55)
    expect(updated.status).toBe('active')
    expect(updated.name).toBe('Beta')
    await expect(provider.update('missing', { progress: 1 })).rejects.toThrow(
      NotFoundError,
    )
  })

  it('deletes a row and reports false for a missing id', async () => {
    const provider = fresh()
    expect(await provider.delete('c')).toBe(true)
    expect((await provider.list()).total).toBe(2)
    expect(await provider.delete('c')).toBe(false)
  })

  it('filters by exact field match', async () => {
    const result = await fresh().list({ filter: { owner: 'Ann' } })
    expect(result.total).toBe(2)
    expect(result.items.map((p) => p.id)).toEqual(['a', 'c'])
  })

  it('ignores undefined filter values', async () => {
    const result = await fresh().list({
      filter: { owner: 'Ann', status: undefined },
    })
    expect(result.total).toBe(2)
  })

  it('searches case-insensitively across string fields', async () => {
    const result = await fresh().list({ search: 'BETA' })
    expect(result.items.map((p) => p.id)).toEqual(['b'])
    const byOwner = await fresh().list({ search: 'ann' })
    expect(byOwner.total).toBe(2)
  })

  it('sorts ascending and descending by a field', async () => {
    const asc = await fresh().list({ sortBy: 'progress', sortDirection: 'asc' })
    expect(asc.items.map((p) => p.id)).toEqual(['a', 'b', 'c'])
    const desc = await fresh().list({ sortBy: 'name', sortDirection: 'desc' })
    expect(desc.items.map((p) => p.id)).toEqual(['c', 'b', 'a'])
  })

  it('paginates and reports the pre-pagination total', async () => {
    const page1 = await fresh().list({ page: 1, pageSize: 2 })
    expect(page1.items).toHaveLength(2)
    expect(page1.total).toBe(3)
    expect(page1.pageSize).toBe(2)
    const page2 = await fresh().list({ page: 2, pageSize: 2 })
    expect(page2.items).toHaveLength(1)
    expect(page2.items[0].id).toBe('c')
    const beyond = await fresh().list({ page: 5, pageSize: 2 })
    expect(beyond.items).toHaveLength(0)
    expect(beyond.total).toBe(3)
  })

  it('combines filter, search, sort, and pagination', async () => {
    const result = await fresh().list({
      filter: { status: 'active' },
      search: 'a',
      sortBy: 'progress',
      sortDirection: 'desc',
      page: 1,
      pageSize: 1,
    })
    expect(result.total).toBe(2)
    expect(result.items[0].id).toBe('c')
  })
})

describe('RestDataProvider (stub)', () => {
  it('throws a clear not-configured error on every method', async () => {
    const provider: DataProvider<Project> = new RestDataProvider<Project>()
    await expect(provider.list()).rejects.toThrow(
      DataProviderNotConfiguredError,
    )
    await expect(provider.list()).rejects.toThrow(/not configured/i)
    await expect(provider.getOne('a')).rejects.toThrow(
      DataProviderNotConfiguredError,
    )
    await expect(
      provider.create({
        name: 'X',
        owner: 'Y',
        status: 'active',
        progress: 0,
        health: 'on-track',
      }),
    ).rejects.toThrow(DataProviderNotConfiguredError)
    await expect(provider.update('a', { progress: 1 })).rejects.toThrow(
      DataProviderNotConfiguredError,
    )
    await expect(provider.delete('a')).rejects.toThrow(
      DataProviderNotConfiguredError,
    )
  })

  it('also fails when a base URL is passed but no backend exists', async () => {
    const provider = new RestDataProvider<Project>('https://example.invalid')
    await expect(provider.list()).rejects.toThrow(
      DataProviderNotConfiguredError,
    )
  })
})

describe('demo providers', () => {
  it('seeds KPIs, revenue, and projects from the demo dataset', async () => {
    const { kpiProvider, revenueProvider, projectProvider } =
      createDemoProviders()
    expect((await kpiProvider.list()).total).toBe(seedKpis.length)
    expect((await revenueProvider.list()).total).toBe(seedRevenueSeries.length)
    expect((await projectProvider.list()).total).toBe(seedProjects.length)
    expect((await kpiProvider.getOne('mrr'))?.value).toBe('$48,290')
    const atRisk = await projectProvider.list({ filter: { health: 'at-risk' } })
    expect(atRisk.items.map((p) => p.id)).toEqual(['p2'])
  })
})
