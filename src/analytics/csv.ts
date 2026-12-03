/**
 * CSV export (Phase 4).
 *
 * Builds CSV text from exactly the data the Analytics charts and
 * tables show, and triggers a browser download — the same pattern as
 * `downloadMarkdown` in `src/ai/reports.ts`, shared here so every
 * export uses one quoting and download path.
 */

import type { Cohort, FunnelStage, RevenuePoint } from '../data/demo'
import {
  averageRetention,
  computeCohortRetention,
  computeFunnelRates,
  computeRevenueSummary,
} from './analytics'

function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * Escape one CSV cell: quote when it contains a comma, quote, or
 * newline, doubling embedded quotes (RFC 4180).
 */
export function escapeCsvCell(value: string | number): string {
  const text = String(value)
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`
  }
  return text
}

/** Join headers + rows into CSV text (CRLF-free, LF line endings). */
export function toCsv(headers: string[], rows: (string | number)[][]): string {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ]
  return `${lines.join('\n')}\n`
}

export interface CsvExport {
  filename: string
  content: string
}

export function buildRevenueCsv(series: RevenuePoint[]): CsvExport {
  const summary = computeRevenueSummary(series)
  const rows = series.map((point) => [point.month, point.revenue])
  rows.push(['Total', summary.total])
  rows.push(['Average', Math.round(summary.average)])
  return {
    filename: `revenue-${todayIso()}.csv`,
    content: toCsv(['Month', 'Revenue (USD)'], rows),
  }
}

export function buildCohortCsv(cohorts: Cohort[]): CsvExport {
  const rows = computeCohortRetention(cohorts)
  const maxMonths = rows.reduce((max, row) => Math.max(max, row.months.length), 0)
  const headers = [
    'Cohort',
    'Customers',
    ...Array.from({ length: maxMonths }, (_, i) => `Month ${i} retention (%)`),
  ]
  const body = rows.map((row) => [
    row.cohort,
    row.customers,
    ...row.months.map((value) => (value === null ? '' : value)),
  ])
  const averageRow: (string | number)[] = [
    'Average',
    '',
    ...Array.from({ length: maxMonths }, (_, i) => averageRetention(rows, i) ?? ''),
  ]
  return {
    filename: `cohort-retention-${todayIso()}.csv`,
    content: toCsv(headers, [...body, averageRow]),
  }
}

export function buildFunnelCsv(stages: FunnelStage[]): CsvExport {
  const rates = computeFunnelRates(stages)
  return {
    filename: `funnel-${todayIso()}.csv`,
    content: toCsv(
      ['Stage', 'Count', 'Conversion from previous stage (%)', 'Conversion overall (%)'],
      rates.map((rate) => [
        rate.stage,
        rate.count,
        rate.rateFromPrevious === null ? '' : rate.rateFromPrevious,
        rate.rateOverall,
      ]),
    ),
  }
}

/**
 * Trigger a browser download of `content` as a `.csv` file. Returns
 * false when the environment cannot create object URLs (e.g. jsdom
 * without a stub) instead of throwing.
 */
export function downloadCsv(exportFile: CsvExport): boolean {
  try {
    if (typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return false
    }
    const blob = new Blob([exportFile.content], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = exportFile.filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
    return true
  } catch {
    return false
  }
}
