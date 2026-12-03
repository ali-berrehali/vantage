// Tests for the Vantage analytics library (cpp/).
//
// A dependency-free harness: every check is a CHECK macro, the binary
// exits non-zero on the first failure and prints the failing line.
// Expected values are the same numbers the TypeScript test suite
// asserts in src/test/analytics.test.tsx, so the two implementations
// are verified against each other.
//
// Build and run: make test (from cpp/).

#include <cmath>
#include <iostream>
#include <string>

#include "vantage/analytics.hpp"

namespace {

int failures = 0;

void check(bool condition, const std::string& what, int line) {
    if (!condition) {
        std::cerr << "FAIL (line " << line << "): " << what << "\n";
        ++failures;
    }
}

#define CHECK(cond, what) check((cond), (what), __LINE__)

bool near(double a, double b, double eps = 1e-9) {
    return std::fabs(a - b) < eps;
}

// The 12-month demo revenue series from src/data/provider.ts.
const std::vector<vantage::RevenuePoint> kRevenue = {
    {"r1", "Jan", 28400}, {"r2", "Feb", 30100}, {"r3", "Mar", 29750},
    {"r4", "Apr", 32400}, {"r5", "May", 31800}, {"r6", "Jun", 35200},
    {"r7", "Jul", 37900}, {"r8", "Aug", 36800}, {"r9", "Sep", 40100},
    {"r10", "Oct", 43500}, {"r11", "Nov", 46200}, {"r12", "Dec", 48290},
};

const std::vector<vantage::Cohort> kCohorts = {
    {"c1", "Jan", 120, {120, 118, 115, 113, 111, 109}},
    {"c2", "Feb", 140, {140, 137, 134, 132, 130}},
    {"c3", "Mar", 165, {165, 162, 158, 155}},
    {"c4", "Apr", 150, {150, 147, 144}},
    {"c5", "May", 180, {180, 176}},
    {"c6", "Jun", 210, {210}},
};

const std::vector<vantage::FunnelStage> kFunnel = {
    {"f1", "Signed up", 4820},
    {"f2", "Started trial", 2940},
    {"f3", "Paid", 1284},
};

void test_revenue_summary() {
    const auto s = vantage::compute_revenue_summary(kRevenue);
    CHECK(near(s.total, 440440), "revenue total is 440440");
    CHECK(near(s.average, 440440.0 / 12), "revenue average is total / 12");
    CHECK(s.first && s.first->month == "Jan" && near(s.first->revenue, 28400),
          "first point is Jan 28400");
    CHECK(s.last && s.last->month == "Dec" && near(s.last->revenue, 48290),
          "last point is Dec 48290");
    CHECK(s.growth_pct && near(*s.growth_pct, 19890.0 / 28400 * 100),
          "growth is (48290 - 28400) / 28400 * 100");
    CHECK(s.arr && near(*s.arr, 579480), "ARR is Dec revenue x 12");
    CHECK(s.mrr && near(*s.mrr, 48290), "MRR is Dec revenue");

    const auto empty = vantage::compute_revenue_summary({});
    CHECK(near(empty.total, 0) && near(empty.average, 0), "empty series totals 0");
    CHECK(!empty.first && !empty.last, "empty series has no first/last");
    CHECK(!empty.growth_pct && !empty.arr && !empty.mrr,
          "empty series has no growth/ARR/MRR");

    const auto zero_first = vantage::compute_revenue_summary(
        {{"z1", "Jan", 0}, {"z2", "Feb", 100}});
    CHECK(!zero_first.growth_pct, "zero first month gives no growth rate");
    CHECK(zero_first.arr && near(*zero_first.arr, 1200),
          "ARR still computed with a zero first month");
}

void test_cohort_retention() {
    const auto rows = vantage::compute_cohort_retention(kCohorts);
    CHECK(rows.size() == 6, "one row per cohort");
    const auto& jan = rows[0];
    CHECK(jan.cohort == "Jan" && jan.customers == 120, "Jan row identity");
    CHECK(jan.months.size() == 6, "row length is the longest history");
    const std::vector<double> expected = {100.0, 98.3, 95.8, 94.2, 92.5, 90.8};
    for (std::size_t m = 0; m < expected.size(); ++m) {
        CHECK(jan.months[m] && near(*jan.months[m], expected[m]),
              "Jan retention month " + std::to_string(m));
    }
    // Jun is the newest cohort: only month 0 exists, the rest is empty.
    const auto& jun = rows[5];
    CHECK(jun.months[0] && near(*jun.months[0], 100.0), "Jun month 0 is 100");
    for (std::size_t m = 1; m < jun.months.size(); ++m) {
        CHECK(!jun.months[m], "Jun has no data past month 0");
    }
    // No data at all: zero customers yields no percentages.
    const auto zero = vantage::compute_cohort_retention(
        {{"c0", "Jan", 0, {0, 0}}});
    CHECK(!zero[0].months[0] && !zero[0].months[1],
          "zero-customer cohort has no percentages");
    CHECK(vantage::compute_cohort_retention({}).empty(),
          "no cohorts gives no rows");
}

void test_average_retention() {
    const auto rows = vantage::compute_cohort_retention(kCohorts);
    const auto month1 = vantage::average_retention(rows, 1);
    CHECK(month1 && near(*month1, 98.0),
          "average month-1 retention is 98.0%");
    const auto month5 = vantage::average_retention(rows, 5);
    CHECK(month5 && near(*month5, 90.8),
          "month 5 has only the Jan cohort (90.8%)");
    CHECK(!vantage::average_retention(rows, 99),
          "out-of-range month has no average");
    CHECK(!vantage::average_retention({}, 0), "no rows gives no average");
}

void test_funnel_rates() {
    const auto rates = vantage::compute_funnel_rates(kFunnel);
    CHECK(rates.size() == 3, "one rate per stage");
    CHECK(!rates[0].rate_from_previous && near(rates[0].rate_overall, 100.0),
          "first stage: no previous rate, 100% overall");
    CHECK(rates[1].rate_from_previous &&
              near(*rates[1].rate_from_previous, 61.0),
          "trial is 61.0% of signups");
    CHECK(near(rates[1].rate_overall, 61.0), "trial is 61.0% overall");
    CHECK(rates[2].rate_from_previous &&
              near(*rates[2].rate_from_previous, 43.7),
          "paid is 43.7% of trials");
    CHECK(near(rates[2].rate_overall, 26.6), "paid is 26.6% overall");

    const auto overall = vantage::overall_funnel_conversion(kFunnel);
    CHECK(overall && near(*overall, 26.6),
          "overall conversion is the last stage's overall rate");
    CHECK(vantage::compute_funnel_rates({}).empty(),
          "no stages gives no rates");
    CHECK(!vantage::overall_funnel_conversion({}),
          "no stages gives no overall conversion");

    // Zero first stage: overall rates are 0, previous rates stay null.
    const auto zero_first = vantage::compute_funnel_rates(
        {{"f1", "Signed up", 0}, {"f2", "Paid", 0}});
    CHECK(near(zero_first[1].rate_overall, 0.0),
          "zero first stage gives 0% overall");
    CHECK(!zero_first[1].rate_from_previous,
          "zero previous stage gives no previous rate");
}

}  // namespace

int main() {
    test_revenue_summary();
    test_cohort_retention();
    test_average_retention();
    test_funnel_rates();
    if (failures == 0) {
        std::cout << "All C++ analytics tests passed.\n";
        return 0;
    }
    std::cerr << failures << " test(s) failed.\n";
    return 1;
}
