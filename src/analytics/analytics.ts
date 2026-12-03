/**
 * Analytics computations (Phase 4).
 *
 * Pure functions over the demo dataset: revenue summary, cohort
 * retention, and funnel conversion rates. No I/O, no invented figures —
 * every number comes from the records passed in.
 */

import type { Cohort, FunnelStage, RevenuePoint } from '../data/demo'

export interface RevenueSummary {
  /** Sum of monthly revenue over the whole series. */
  total: number
  /** Mean monthly revenue. */
  average: number
  /** First and last points of the series. */
  first: RevenuePoint | null
  last: RevenuePoint | null
  /** Percentage change from the first to the last month, or null. */
  growthPct: number | null
  /** Annualized run rate from the latest month (MRR × 12), or null. */
  arr: number | null
  /** Latest monthly revenue (MRR), or null. */
  mrr: number | null
}

export function computeRevenueSummary(series: RevenuePoint[]): RevenueSummary {
  if (series.length === 0) {
    return { total: 0, average: 0, first: null, last: null, growthPct: null, arr: null, mrr: null }
  }
  const total = series.reduce((sum, point) => sum + point.revenue, 0)
  const first = series[0]
  const last = series[series.length - 1]
  return {
    total,
    average: total / series.length,
    first,
    last,
    growthPct:
      first.revenue === 0
        ? null
        : ((last.revenue - first.revenue) / first.revenue) * 100,
    arr: last.revenue * 12,
    mrr: last.revenue,
  }
}

export interface CohortRetentionRow {
  cohort: string
  customers: number
  /**
   * Retention percentage for each month after signup (month 0 is
   * always 100). `null` where the cohort has no data yet for that
   * month. Length equals the longest cohort history in the dataset.
   */
  months: (number | null)[]
}

/** Retention percentages per cohort, rounded to one decimal. */
export function computeCohortRetention(cohorts: Cohort[]): CohortRetentionRow[] {
  const maxMonths = cohorts.reduce(
    (max, cohort) => Math.max(max, cohort.retained.length),
    0,
  )
  return cohorts.map((cohort) => ({
    cohort: cohort.cohort,
    customers: cohort.customers,
    months: Array.from({ length: maxMonths }, (_, month) => {
      const retained = cohort.retained[month]
      if (retained === undefined || cohort.customers === 0) return null
      return Math.round((retained / cohort.customers) * 1000) / 10
    }),
  }))
}

/**
 * Mean retention for a given month after signup, across the cohorts
 * that have data for that month. Null when no cohort has data.
 */
export function averageRetention(rows: CohortRetentionRow[], month: number): number | null {
  const values = rows
    .map((row) => row.months[month])
    .filter((value): value is number => typeof value === 'number')
  if (values.length === 0) return null
  const mean = values.reduce((sum, value) => sum + value, 0) / values.length
  return Math.round(mean * 10) / 10
}

export interface FunnelStageRate {
  stage: string
  count: number
  /** Share of the previous stage that reached this one (null for the first stage). */
  rateFromPrevious: number | null
  /** Share of the first stage that reached this one. */
  rateOverall: number
}

/** Per-stage conversion rates, rounded to one decimal. */
export function computeFunnelRates(stages: FunnelStage[]): FunnelStageRate[] {
  if (stages.length === 0) return []
  const firstCount = stages[0].count
  return stages.map((stage, index) => {
    const previous = index === 0 ? null : stages[index - 1]
    return {
      stage: stage.stage,
      count: stage.count,
      rateFromPrevious:
        previous === null || previous.count === 0
          ? null
          : Math.round((stage.count / previous.count) * 1000) / 10,
      rateOverall:
        firstCount === 0
          ? 0
          : Math.round((stage.count / firstCount) * 1000) / 10,
    }
  })
}

/** Overall signup → paid conversion rate, or null with no stages. */
export function overallFunnelConversion(stages: FunnelStage[]): number | null {
  const rates = computeFunnelRates(stages)
  if (rates.length === 0) return null
  return rates[rates.length - 1].rateOverall
}
