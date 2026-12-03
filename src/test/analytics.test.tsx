import { beforeEach, describe, expect, it } from 'vitest'
import {
  averageRetention,
  buildCohortCsv,
  buildFunnelCsv,
  buildRevenueCsv,
  computeCohortRetention,
  computeFunnelRates,
  computeRevenueSummary,
  downloadCsv,
  escapeCsvCell,
  isValidEmail,
  loadDigestSettings,
  overallFunnelConversion,
  parseRecipients,
  saveDigestSettings,
  toCsv,
  type DigestStorage,
} from '../analytics'
import { buildWeeklyReport, loadWorkspaceSnapshot, LocalAiEngine } from '../ai'
import type { WorkspaceSnapshot } from '../ai'
import { createDemoProviders, seedCohorts, seedFunnel, seedRevenueSeries } from '../data/provider'

function fakeStorage(): DigestStorage & { data: Record<string, string> } {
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

import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { ToastProvider } from '../components/ui/Toast'
import { DataProvider } from '../data/DataProvider'
import AnalyticsPage from '../pages/AnalyticsPage'

function renderAnalyticsPage() {
  return render(
    <MemoryRouter initialEntries={['/analytics']}>
      <DataProvider>
        <ToastProvider>
          <Routes>
            <Route path="/analytics" element={<AnalyticsPage />} />
          </Routes>
        </ToastProvider>
      </DataProvider>
    </MemoryRouter>,
  )
}

describe('AnalyticsPage', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('renders revenue, retention, funnel, and digest sections from demo data', async () => {
    renderAnalyticsPage()
    expect(await screen.findByRole('heading', { name: 'Analytics' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Revenue trend' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Cohort retention' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Signup funnel' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Scheduled digest' })).toBeInTheDocument()
    // Revenue summary cards and tables show the demo figures.
    expect(screen.getByText('$579,480')).toBeInTheDocument()
    expect(screen.getByText('$440,440')).toBeInTheDocument()
    expect(screen.getByText('26.6%')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export revenue CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export retention CSV' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Export funnel CSV' })).toBeInTheDocument()
    // The digest is labelled a demo/stub with no email sent.
    expect(screen.getByText(/Demo only — no email is ever sent/)).toBeInTheDocument()
  })

  it('saves valid digest settings and shows them as saved', async () => {
    const user = userEvent.setup()
    renderAnalyticsPage()
    await screen.findByRole('heading', { name: 'Scheduled digest' })
    await user.type(screen.getByLabelText('Recipients'), 'team@example.com')
    await user.click(screen.getByRole('button', { name: 'Save digest settings' }))
    expect(await screen.findByText(/Digest saved: weekly/)).toBeInTheDocument()
    expect(loadDigestSettings()).toEqual({
      frequency: 'weekly',
      recipients: ['team@example.com'],
    })
  })

  it('rejects an invalid recipient address with an inline error', async () => {
    const user = userEvent.setup()
    renderAnalyticsPage()
    await screen.findByRole('heading', { name: 'Scheduled digest' })
    await user.type(screen.getByLabelText('Recipients'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Save digest settings' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('not a valid email address')
    expect(loadDigestSettings().recipients).toEqual([])
  })
})

describe('computeRevenueSummary', () => {
  it('totals, averages, growth, MRR, and ARR match the demo series', () => {
    const summary = computeRevenueSummary(seedRevenueSeries)
    expect(summary.total).toBe(440440)
    expect(summary.average).toBeCloseTo(36703.33, 1)
    expect(summary.mrr).toBe(48290)
    expect(summary.arr).toBe(579480)
    expect(summary.growthPct).toBeCloseTo(70.0, 1)
    expect(summary.first?.month).toBe('Jan')
    expect(summary.last?.month).toBe('Dec')
  })

  it('handles an empty series without inventing figures', () => {
    const summary = computeRevenueSummary([])
    expect(summary.total).toBe(0)
    expect(summary.average).toBe(0)
    expect(summary.first).toBeNull()
    expect(summary.last).toBeNull()
    expect(summary.growthPct).toBeNull()
    expect(summary.arr).toBeNull()
    expect(summary.mrr).toBeNull()
  })

  it('returns null growth when the first month is zero', () => {
    const summary = computeRevenueSummary([
      { id: 'a', month: 'Jan', revenue: 0 },
      { id: 'b', month: 'Feb', revenue: 100 },
    ])
    expect(summary.growthPct).toBeNull()
  })
})

describe('computeCohortRetention', () => {
  it('computes per-month retention percentages, null past the cohort history', () => {
    const rows = computeCohortRetention(seedCohorts)
    const jan = rows.find((row) => row.cohort === 'Jan')
    expect(jan?.customers).toBe(120)
    expect(jan?.months[0]).toBe(100)
    expect(jan?.months[1]).toBe(98.3)
    expect(jan?.months[5]).toBe(90.8)
    const jun = rows.find((row) => row.cohort === 'Jun')
    expect(jun?.months[0]).toBe(100)
    expect(jun?.months[1]).toBeNull()
    expect(jun?.months[5]).toBeNull()
  })

  it('averages month-1 retention across cohorts with data', () => {
    const rows = computeCohortRetention(seedCohorts)
    expect(averageRetention(rows, 1)).toBe(98.0)
    expect(averageRetention(rows, 5)).toBe(90.8)
    expect(averageRetention(rows, 6)).toBeNull()
    expect(averageRetention([], 1)).toBeNull()
  })

  it('returns an empty list for no cohorts', () => {
    expect(computeCohortRetention([])).toEqual([])
  })
})

describe('computeFunnelRates', () => {
  it('computes stage and overall conversion from the demo funnel', () => {
    const rates = computeFunnelRates(seedFunnel)
    expect(rates).toHaveLength(3)
    expect(rates[0].rateFromPrevious).toBeNull()
    expect(rates[0].rateOverall).toBe(100)
    expect(rates[1].rateFromPrevious).toBe(61.0)
    expect(rates[1].rateOverall).toBe(61.0)
    expect(rates[2].rateFromPrevious).toBe(43.7)
    expect(rates[2].rateOverall).toBe(26.6)
    expect(overallFunnelConversion(seedFunnel)).toBe(26.6)
  })

  it('returns empty rates and null overall conversion for no stages', () => {
    expect(computeFunnelRates([])).toEqual([])
    expect(overallFunnelConversion([])).toBeNull()
  })
})

describe('CSV generation', () => {
  it('quotes cells containing commas, quotes, or newlines (RFC 4180)', () => {
    expect(escapeCsvCell('plain')).toBe('plain')
    expect(escapeCsvCell('a,b')).toBe('"a,b"')
    expect(escapeCsvCell('say "hi"')).toBe('"say ""hi"""')
    expect(escapeCsvCell('line1\nline2')).toBe('"line1\nline2"')
    expect(toCsv(['A', 'B'], [['x,y', 2]])).toBe('A,B\n"x,y",2\n')
  })

  it('builds a revenue CSV with monthly rows plus total and average', () => {
    const csv = buildRevenueCsv(seedRevenueSeries)
    expect(csv.filename).toMatch(/^revenue-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(csv.content).toContain('Month,Revenue (USD)')
    expect(csv.content).toContain('Dec,48290')
    expect(csv.content).toContain('Total,440440')
    expect(csv.content).toContain('Average,36703')
  })

  it('builds a cohort CSV with percentages and an average row', () => {
    const csv = buildCohortCsv(seedCohorts)
    expect(csv.filename).toMatch(/^cohort-retention-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(csv.content).toContain('Cohort,Customers,Month 0 retention (%)')
    expect(csv.content).toContain('Jan,120,100,98.3')
    expect(csv.content).toContain('Average,,100,98')
  })

  it('builds a funnel CSV with per-stage and overall conversion', () => {
    const csv = buildFunnelCsv(seedFunnel)
    expect(csv.filename).toMatch(/^funnel-\d{4}-\d{2}-\d{2}\.csv$/)
    expect(csv.content).toContain('Stage,Count,Conversion from previous stage (%),Conversion overall (%)')
    expect(csv.content).toContain('Started trial,2940,61,61')
    expect(csv.content).toContain('Paid,1284,43.7,26.6')
  })

  it('downloadCsv returns false when the environment has no createObjectURL', () => {
    expect(typeof URL.createObjectURL).toBe('undefined')
    expect(downloadCsv(buildRevenueCsv(seedRevenueSeries))).toBe(false)
  })
})

describe('Digest settings — localStorage-backed (demo/stub)', () => {
  it('saves and reloads frequency and recipients', () => {
    const storage = fakeStorage()
    expect(loadDigestSettings(storage).frequency).toBe('weekly')
    expect(loadDigestSettings(storage).recipients).toEqual([])

    const saved = saveDigestSettings(
      { frequency: 'monthly', recipients: ['team@example.com', 'finance@example.com'] },
      storage,
    )
    expect(saved.ok).toBe(true)
    expect(saved.settings).toEqual({
      frequency: 'monthly',
      recipients: ['team@example.com', 'finance@example.com'],
    })
    expect(loadDigestSettings(storage)).toEqual(saved.settings)
  })

  it('rejects empty recipients and invalid addresses without overwriting', () => {
    const storage = fakeStorage()
    saveDigestSettings({ frequency: 'daily', recipients: ['team@example.com'] }, storage)

    const empty = saveDigestSettings({ frequency: 'daily', recipients: [] }, storage)
    expect(empty.ok).toBe(false)
    expect(empty.error).toContain('at least one recipient')
    expect(loadDigestSettings(storage).recipients).toEqual(['team@example.com'])

    const invalid = saveDigestSettings(
      { frequency: 'daily', recipients: ['not-an-email'] },
      storage,
    )
    expect(invalid.ok).toBe(false)
    expect(invalid.error).toContain('not-an-email')
    expect(loadDigestSettings(storage).recipients).toEqual(['team@example.com'])
  })

  it('returns defaults for corrupt stored data', () => {
    const storage = fakeStorage()
    storage.setItem('vantage-analytics-digest-v1', 'not-json{')
    expect(loadDigestSettings(storage)).toEqual({ frequency: 'weekly', recipients: [] })
  })

  it('parses comma-separated recipients and validates emails', () => {
    expect(parseRecipients('a@example.com, b@example.com , ,')).toEqual([
      'a@example.com',
      'b@example.com',
    ])
    expect(isValidEmail('team@example.com')).toBe(true)
    expect(isValidEmail('no-at-sign')).toBe(false)
    expect(isValidEmail('missing-domain@')).toBe(false)
  })
})

describe('Demo providers — analytics seeds', () => {
  it('seed cohort and funnel providers, consistent with the KPIs', async () => {
    const providers = createDemoProviders()
    const cohorts = await providers.cohortProvider.list()
    expect(cohorts.total).toBe(6)
    expect(cohorts.items[0].customers).toBe(120)
    const funnel = await providers.funnelProvider.list()
    expect(funnel.total).toBe(3)
    // The funnel's final stage matches the Active workspaces KPI.
    const kpis = await providers.kpiProvider.list()
    const active = kpis.items.find((kpi) => kpi.id === 'active-users')
    expect(funnel.items[funnel.items.length - 1].count).toBe(
      Number(active?.value.replace(/,/g, '')),
    )
    // The revenue series ends at the MRR KPI.
    const revenue = await providers.revenueProvider.list()
    const mrr = kpis.items.find((kpi) => kpi.id === 'mrr')
    expect(revenue.items[revenue.items.length - 1].revenue).toBe(
      Number(mrr?.value.replace(/[$,]/g, '')),
    )
  })
})

describe('LocalAiEngine — analytics grounding', () => {
  it('answers a funnel question with conversion rates, cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate(
      'What is the funnel conversion rate?',
      await demoSnapshot(),
    )
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('26.6%')
    expect(answer.text).toContain('2,940')
    expect(answer.text).toContain('1,284')
    expect(answer.citations.some((c) => c.kind === 'funnel')).toBe(true)
    expect(answer.citations).toHaveLength(3)
  })

  it('answers a retention question with average month-1 retention and churn, cited', async () => {
    const engine = new LocalAiEngine()
    const answer = await engine.generate('How is retention doing?', await demoSnapshot())
    expect(answer.grounded).toBe(true)
    expect(answer.text).toContain('98%')
    expect(answer.text).toContain('2.1%')
    expect(answer.citations.some((c) => c.kind === 'cohort')).toBe(true)
    expect(answer.citations.some((c) => c.kind === 'kpi' && c.id === 'churn')).toBe(true)
  })

  it('refuses funnel and retention questions when the snapshot has no analytics data', async () => {
    const engine = new LocalAiEngine()
    const empty: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [] }
    const funnel = await engine.generate('What is the funnel conversion rate?', empty)
    expect(funnel.grounded).toBe(false)
    expect(funnel.citations).toHaveLength(0)
    const retention = await engine.generate('How is retention doing?', empty)
    expect(retention.grounded).toBe(false)
    expect(retention.citations).toHaveLength(0)
  })
})

describe('Weekly report — analytics section', () => {
  it('cites MRR, ARR, funnel conversion, and retention', async () => {
    const report = buildWeeklyReport(await demoSnapshot())
    expect(report.markdown).toContain('## Analytics')
    expect(report.markdown).toContain('$48,290')
    expect(report.markdown).toContain('$579,480')
    expect(report.markdown).toContain('26.6%')
    expect(report.markdown).toContain('98%')
  })

  it('states the analytics gap honestly for an empty snapshot', () => {
    const empty: WorkspaceSnapshot = { kpis: [], revenue: [], projects: [] }
    const report = buildWeeklyReport(empty)
    expect(report.markdown).toContain('No analytics data is stored')
  })
})
