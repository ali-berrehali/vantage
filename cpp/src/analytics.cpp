// Vantage analytics library — implementation.
//
// Mirrors src/analytics/analytics.ts exactly. Rounding rule: one
// decimal place via round(value * 1000) / 10, the C++ equivalent of
// the TypeScript Math.round(x * 1000) / 10 used there. Both round half
// away from zero, and all inputs here are non-negative, so the two
// implementations agree bit-for-bit on the demo dataset.

#include "vantage/analytics.hpp"

#include <algorithm>
#include <cmath>

namespace vantage {

namespace {

// Round a ratio (0..1) to a one-decimal percentage, mirroring
// Math.round(ratio * 1000) / 10 in the TypeScript implementation.
double round1(double ratio) {
    return std::round(ratio * 1000.0) / 10.0;
}

}  // namespace

RevenueSummary compute_revenue_summary(const std::vector<RevenuePoint>& series) {
    RevenueSummary summary;
    if (series.empty()) {
        return summary;
    }
    double total = 0;
    for (const RevenuePoint& point : series) {
        total += point.revenue;
    }
    summary.total = total;
    summary.average = total / static_cast<double>(series.size());
    summary.first = series.front();
    summary.last = series.back();
    if (series.front().revenue != 0) {
        summary.growth_pct =
            (series.back().revenue - series.front().revenue) /
            series.front().revenue * 100.0;
    }
    summary.arr = series.back().revenue * 12;
    summary.mrr = series.back().revenue;
    return summary;
}

std::vector<CohortRetentionRow> compute_cohort_retention(
    const std::vector<Cohort>& cohorts) {
    std::size_t max_months = 0;
    for (const Cohort& cohort : cohorts) {
        max_months = std::max(max_months, cohort.retained.size());
    }
    std::vector<CohortRetentionRow> rows;
    rows.reserve(cohorts.size());
    for (const Cohort& cohort : cohorts) {
        CohortRetentionRow row;
        row.cohort = cohort.cohort;
        row.customers = cohort.customers;
        row.months.reserve(max_months);
        for (std::size_t month = 0; month < max_months; ++month) {
            if (month >= cohort.retained.size() || cohort.customers == 0) {
                row.months.push_back(std::nullopt);
                continue;
            }
            row.months.push_back(round1(
                static_cast<double>(cohort.retained[month]) /
                static_cast<double>(cohort.customers)));
        }
        rows.push_back(std::move(row));
    }
    return rows;
}

std::optional<double> average_retention(
    const std::vector<CohortRetentionRow>& rows, std::size_t month) {
    double sum = 0;
    std::size_t count = 0;
    for (const CohortRetentionRow& row : rows) {
        if (month < row.months.size() && row.months[month].has_value()) {
            sum += row.months[month].value();
            ++count;
        }
    }
    if (count == 0) {
        return std::nullopt;
    }
    return std::round(sum / static_cast<double>(count) * 10.0) / 10.0;
}

std::vector<FunnelStageRate> compute_funnel_rates(
    const std::vector<FunnelStage>& stages) {
    std::vector<FunnelStageRate> rates;
    if (stages.empty()) {
        return rates;
    }
    const int first_count = stages.front().count;
    rates.reserve(stages.size());
    for (std::size_t i = 0; i < stages.size(); ++i) {
        FunnelStageRate rate;
        rate.stage = stages[i].stage;
        rate.count = stages[i].count;
        if (i == 0) {
            rate.rate_from_previous = std::nullopt;
        } else if (stages[i - 1].count == 0) {
            rate.rate_from_previous = std::nullopt;
        } else {
            rate.rate_from_previous = round1(
                static_cast<double>(stages[i].count) /
                static_cast<double>(stages[i - 1].count));
        }
        rate.rate_overall = first_count == 0
            ? 0.0
            : round1(static_cast<double>(stages[i].count) /
                     static_cast<double>(first_count));
        rates.push_back(std::move(rate));
    }
    return rates;
}

std::optional<double> overall_funnel_conversion(
    const std::vector<FunnelStage>& stages) {
    const std::vector<FunnelStageRate> rates = compute_funnel_rates(stages);
    if (rates.empty()) {
        return std::nullopt;
    }
    return rates.back().rate_overall;
}

}  // namespace vantage
