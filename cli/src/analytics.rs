//! Analytics computations (Rust).
//!
//! Pure functions over the dataset, mirroring
//! `src/analytics/analytics.ts` in TypeScript exactly: same inputs
//! produce the same outputs, including the one-decimal rounding rules.

use crate::dataset::{Cohort, FunnelStage, RevenuePoint};

/// Round a ratio (0..1) to a one-decimal percentage, mirroring
/// `Math.round(ratio * 1000) / 10` in the TypeScript implementation.
fn round1(ratio: f64) -> f64 {
    (ratio * 1000.0).round() / 10.0
}

/// Mirrors the TypeScript `RevenueSummary` interface.
#[derive(Debug, Clone, PartialEq)]
pub struct RevenueSummary {
    pub total: f64,
    pub average: f64,
    pub first: Option<RevenuePoint>,
    pub last: Option<RevenuePoint>,
    /// Percentage change from first to last month; None on an empty
    /// series or a zero first month. NOT rounded (callers format it).
    pub growth_pct: Option<f64>,
    pub arr: Option<f64>,
    pub mrr: Option<f64>,
}

/// Sum, mean, first/last points, growth, ARR and MRR of a series.
pub fn compute_revenue_summary(series: &[RevenuePoint]) -> RevenueSummary {
    let empty = RevenueSummary {
        total: 0.0,
        average: 0.0,
        first: None,
        last: None,
        growth_pct: None,
        arr: None,
        mrr: None,
    };
    if series.is_empty() {
        return empty;
    }
    let total: f64 = series.iter().map(|p| p.revenue as f64).sum();
    let first = series.first().unwrap().clone();
    let last = series.last().unwrap().clone();
    RevenueSummary {
        total,
        average: total / series.len() as f64,
        first: Some(first.clone()),
        last: Some(last.clone()),
        growth_pct: if first.revenue == 0 {
            None
        } else {
            Some((last.revenue as f64 - first.revenue as f64) / first.revenue as f64 * 100.0)
        },
        arr: Some(last.revenue as f64 * 12.0),
        mrr: Some(last.revenue as f64),
    }
}

/// Mirrors the TypeScript `CohortRetentionRow`: one percentage per
/// month after signup, `None` where the cohort has no data yet.
#[derive(Debug, Clone, PartialEq)]
pub struct CohortRetentionRow {
    pub cohort: String,
    pub customers: u32,
    pub months: Vec<Option<f64>>,
}

/// Retention percentages per cohort, rounded to one decimal.
pub fn compute_cohort_retention(cohorts: &[Cohort]) -> Vec<CohortRetentionRow> {
    let max_months = cohorts.iter().map(|c| c.retained.len()).max().unwrap_or(0);
    cohorts
        .iter()
        .map(|cohort| {
            let months = (0..max_months)
                .map(|month| {
                    if month >= cohort.retained.len() || cohort.customers == 0 {
                        None
                    } else {
                        Some(round1(
                            cohort.retained[month] as f64 / cohort.customers as f64,
                        ))
                    }
                })
                .collect();
            CohortRetentionRow {
                cohort: cohort.cohort.clone(),
                customers: cohort.customers,
                months,
            }
        })
        .collect()
}

/// Mean retention for a given month after signup, across the cohorts
/// that have data for that month; `None` when none do.
pub fn average_retention(rows: &[CohortRetentionRow], month: usize) -> Option<f64> {
    let values: Vec<f64> = rows
        .iter()
        .filter_map(|row| row.months.get(month).copied().flatten())
        .collect();
    if values.is_empty() {
        return None;
    }
    let mean = values.iter().sum::<f64>() / values.len() as f64;
    Some((mean * 10.0).round() / 10.0)
}

/// Mirrors the TypeScript `FunnelStageRate`.
#[derive(Debug, Clone, PartialEq)]
pub struct FunnelStageRate {
    pub stage: String,
    pub count: u32,
    /// Share of the previous stage that reached this one; `None` for
    /// the first stage. Rounded to one decimal.
    pub rate_from_previous: Option<f64>,
    /// Share of the first stage that reached this one.
    pub rate_overall: f64,
}

/// Per-stage conversion rates, rounded to one decimal.
pub fn compute_funnel_rates(stages: &[FunnelStage]) -> Vec<FunnelStageRate> {
    if stages.is_empty() {
        return Vec::new();
    }
    let first_count = stages[0].count;
    stages
        .iter()
        .enumerate()
        .map(|(index, stage)| FunnelStageRate {
            stage: stage.stage.clone(),
            count: stage.count,
            rate_from_previous: if index == 0 || stages[index - 1].count == 0 {
                None
            } else {
                Some(round1(stage.count as f64 / stages[index - 1].count as f64))
            },
            rate_overall: if first_count == 0 {
                0.0
            } else {
                round1(stage.count as f64 / first_count as f64)
            },
        })
        .collect()
}

/// Overall signup -> paid conversion rate; `None` with no stages.
pub fn overall_funnel_conversion(stages: &[FunnelStage]) -> Option<f64> {
    compute_funnel_rates(stages)
        .last()
        .map(|rate| rate.rate_overall)
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::dataset::Dataset;

    fn test_data() -> Dataset {
        let path = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("data")
            .join("seed.json");
        Dataset::load(&path).expect("seed.json must load")
    }

    #[test]
    fn revenue_summary_matches_the_dashboard() {
        let data = test_data();
        let summary = compute_revenue_summary(&data.revenue);
        assert_eq!(summary.total, 440440.0);
        assert!((summary.average - 440440.0 / 12.0).abs() < 1e-9);
        assert_eq!(summary.first.as_ref().unwrap().month, "Jan");
        assert_eq!(summary.last.as_ref().unwrap().month, "Dec");
        let growth = summary.growth_pct.unwrap();
        assert!((growth - 70.03521126760563).abs() < 1e-9, "growth {growth}");
        assert_eq!(summary.arr, Some(579480.0));
        assert_eq!(summary.mrr, Some(48290.0));
    }

    #[test]
    fn revenue_summary_empty_series() {
        let summary = compute_revenue_summary(&[]);
        assert_eq!(summary.total, 0.0);
        assert_eq!(summary.first, None);
        assert_eq!(summary.growth_pct, None);
        assert_eq!(summary.arr, None);
    }

    #[test]
    fn revenue_summary_zero_first_month_has_no_growth() {
        let series = vec![
            RevenuePoint {
                id: "z1".into(),
                month: "Jan".into(),
                revenue: 0,
            },
            RevenuePoint {
                id: "z2".into(),
                month: "Feb".into(),
                revenue: 100,
            },
        ];
        let summary = compute_revenue_summary(&series);
        assert_eq!(summary.growth_pct, None);
        assert_eq!(summary.arr, Some(1200.0));
    }

    #[test]
    fn cohort_retention_matches_the_dashboard() {
        let data = test_data();
        let rows = compute_cohort_retention(&data.cohorts);
        assert_eq!(rows.len(), 6);
        assert_eq!(
            rows[0].months,
            vec![
                Some(100.0),
                Some(98.3),
                Some(95.8),
                Some(94.2),
                Some(92.5),
                Some(90.8)
            ]
        );
        // Jun is the newest cohort: only month 0 exists.
        assert_eq!(rows[5].months[0], Some(100.0));
        assert!(rows[5].months[1..].iter().all(|m| m.is_none()));
        assert!(compute_cohort_retention(&[]).is_empty());
    }

    #[test]
    fn average_retention_matches_the_dashboard() {
        let data = test_data();
        let rows = compute_cohort_retention(&data.cohorts);
        assert_eq!(average_retention(&rows, 1), Some(98.0));
        assert_eq!(average_retention(&rows, 5), Some(90.8));
        assert_eq!(average_retention(&rows, 99), None);
        assert_eq!(average_retention(&[], 0), None);
    }

    #[test]
    fn funnel_rates_match_the_dashboard() {
        let data = test_data();
        let rates = compute_funnel_rates(&data.funnel);
        assert_eq!(rates.len(), 3);
        assert_eq!(rates[0].rate_from_previous, None);
        assert_eq!(rates[0].rate_overall, 100.0);
        assert_eq!(rates[1].rate_from_previous, Some(61.0));
        assert_eq!(rates[1].rate_overall, 61.0);
        assert_eq!(rates[2].rate_from_previous, Some(43.7));
        assert_eq!(rates[2].rate_overall, 26.6);
        assert_eq!(overall_funnel_conversion(&data.funnel), Some(26.6));
        assert!(compute_funnel_rates(&[]).is_empty());
        assert_eq!(overall_funnel_conversion(&[]), None);
    }
}
