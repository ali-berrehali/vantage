// ============================================================================
// Vantage analytics library (C++).
//
// Pure analytics computations over the Vantage demo dataset, mirroring
// src/analytics/analytics.ts in TypeScript exactly: same inputs produce
// the same outputs, including the one-decimal rounding rules. The
// library has no I/O and no dependencies beyond the C++ standard
// library, so it can be embedded anywhere the numbers are needed
// (native tooling, a performance-critical service, or a WebAssembly
// module compiled from this same source).
//
// Build and test: see cpp/Makefile (make test).
// ============================================================================

#pragma once

#include <optional>
#include <string>
#include <vector>

namespace vantage {

// ---------------------------------------------------------------------------
// Input records (field-for-field mirrors of the TypeScript types)
// ---------------------------------------------------------------------------

struct RevenuePoint {
    std::string id;
    std::string month;
    double revenue;
};

struct Cohort {
    std::string id;
    std::string cohort;  // signup month, e.g. "Jan"
    int customers;
    // retained[i] = customers still subscribed i months after signup;
    // retained[0] always equals customers.
    std::vector<int> retained;
};

struct FunnelStage {
    std::string id;
    std::string stage;
    int count;
};

// ---------------------------------------------------------------------------
// Revenue summary
// ---------------------------------------------------------------------------

struct RevenueSummary {
    double total = 0;
    double average = 0;
    std::optional<RevenuePoint> first;
    std::optional<RevenuePoint> last;
    // Percentage change from first to last month; empty on an empty
    // series or a zero first month. NOT rounded (callers format it).
    std::optional<double> growth_pct;
    std::optional<double> arr;  // annualised run rate (MRR x 12)
    std::optional<double> mrr;  // latest monthly revenue
};

// Sum, mean, first/last points, growth, ARR and MRR of a series.
RevenueSummary compute_revenue_summary(const std::vector<RevenuePoint>& series);

// ---------------------------------------------------------------------------
// Cohort retention
// ---------------------------------------------------------------------------

struct CohortRetentionRow {
    std::string cohort;
    int customers;
    // Retention percentage for each month after signup (month 0 is
    // always 100), rounded to one decimal. nullopt where the cohort
    // has no data yet for that month. Length equals the longest
    // cohort history in the dataset.
    std::vector<std::optional<double>> months;
};

// Retention percentages per cohort, rounded to one decimal.
std::vector<CohortRetentionRow> compute_cohort_retention(
    const std::vector<Cohort>& cohorts);

// Mean retention for a given month after signup, across the cohorts
// that have data for that month; nullopt when none do.
std::optional<double> average_retention(
    const std::vector<CohortRetentionRow>& rows, std::size_t month);

// ---------------------------------------------------------------------------
// Funnel conversion
// ---------------------------------------------------------------------------

struct FunnelStageRate {
    std::string stage;
    int count;
    // Share of the previous stage that reached this one; nullopt for
    // the first stage. Rounded to one decimal.
    std::optional<double> rate_from_previous;
    // Share of the first stage that reached this one.
    double rate_overall;
};

// Per-stage conversion rates, rounded to one decimal.
std::vector<FunnelStageRate> compute_funnel_rates(
    const std::vector<FunnelStage>& stages);

// Overall signup -> paid conversion rate; nullopt with no stages.
std::optional<double> overall_funnel_conversion(
    const std::vector<FunnelStage>& stages);

}  // namespace vantage
