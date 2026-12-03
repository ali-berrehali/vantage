// Analytics computations (Go).
//
// Pure functions over the dataset, mirroring src/analytics/analytics.ts
// in TypeScript exactly: same inputs produce the same outputs,
// including the one-decimal rounding rules. Served pre-computed at
// /api/analytics so the dashboard can read the numbers without
// re-implementing the math.

package main

import "math"

// round1 rounds a ratio (0..1) to a one-decimal percentage, mirroring
// Math.round(ratio * 1000) / 10 in the TypeScript implementation.
func round1(ratio float64) float64 {
	return math.Round(ratio*1000) / 10
}

// RevenueSummary mirrors the TypeScript RevenueSummary interface.
type RevenueSummary struct {
	Total     float64        `json:"total"`
	Average   float64        `json:"average"`
	First     *RevenuePoint  `json:"first"`
	Last      *RevenuePoint  `json:"last"`
	GrowthPct *float64       `json:"growthPct"`
	ARR       *float64       `json:"arr"`
	MRR       *float64       `json:"mrr"`
}

// ComputeRevenueSummary sums a series and derives growth, ARR and MRR.
// GrowthPct is nil on an empty series or a zero first month, and is
// NOT rounded (callers format it), exactly like the TypeScript code.
func ComputeRevenueSummary(series []RevenuePoint) RevenueSummary {
	summary := RevenueSummary{}
	if len(series) == 0 {
		return summary
	}
	total := 0.0
	for _, point := range series {
		total += float64(point.Revenue)
	}
	first := series[0]
	last := series[len(series)-1]
	summary.Total = total
	summary.Average = total / float64(len(series))
	summary.First = &first
	summary.Last = &last
	if first.Revenue != 0 {
		growth := (float64(last.Revenue) - float64(first.Revenue)) /
			float64(first.Revenue) * 100
		summary.GrowthPct = &growth
	}
	arr := float64(last.Revenue) * 12
	mrr := float64(last.Revenue)
	summary.ARR = &arr
	summary.MRR = &mrr
	return summary
}

// CohortRetentionRow mirrors the TypeScript CohortRetentionRow: one
// percentage per month after signup, nil where the cohort has no data
// yet for that month.
type CohortRetentionRow struct {
	Cohort    string     `json:"cohort"`
	Customers int        `json:"customers"`
	Months    []*float64 `json:"months"`
}

// ComputeCohortRetention returns retention percentages per cohort,
// rounded to one decimal.
func ComputeCohortRetention(cohorts []Cohort) []CohortRetentionRow {
	maxMonths := 0
	for _, cohort := range cohorts {
		if len(cohort.Retained) > maxMonths {
			maxMonths = len(cohort.Retained)
		}
	}
	rows := make([]CohortRetentionRow, 0, len(cohorts))
	for _, cohort := range cohorts {
		row := CohortRetentionRow{
			Cohort:    cohort.Cohort,
			Customers: cohort.Customers,
			Months:    make([]*float64, maxMonths),
		}
		for month := 0; month < maxMonths; month++ {
			if month >= len(cohort.Retained) || cohort.Customers == 0 {
				continue
			}
			pct := round1(float64(cohort.Retained[month]) /
				float64(cohort.Customers))
			row.Months[month] = &pct
		}
		rows = append(rows, row)
	}
	return rows
}

// AverageRetention is the mean retention for a given month after
// signup, across the cohorts that have data for that month; nil when
// no cohort has data.
func AverageRetention(rows []CohortRetentionRow, month int) *float64 {
	sum := 0.0
	count := 0
	for _, row := range rows {
		if month < len(row.Months) && row.Months[month] != nil {
			sum += *row.Months[month]
			count++
		}
	}
	if count == 0 {
		return nil
	}
	avg := math.Round(sum/float64(count)*10) / 10
	return &avg
}

// FunnelStageRate mirrors the TypeScript FunnelStageRate.
type FunnelStageRate struct {
	Stage            string   `json:"stage"`
	Count            int      `json:"count"`
	RateFromPrevious *float64 `json:"rateFromPrevious"`
	RateOverall      float64  `json:"rateOverall"`
}

// ComputeFunnelRates returns per-stage conversion rates, rounded to
// one decimal.
func ComputeFunnelRates(stages []FunnelStage) []FunnelStageRate {
	if len(stages) == 0 {
		return nil
	}
	firstCount := stages[0].Count
	rates := make([]FunnelStageRate, 0, len(stages))
	for i, stage := range stages {
		rate := FunnelStageRate{Stage: stage.Stage, Count: stage.Count}
		if i > 0 && stages[i-1].Count != 0 {
			pct := round1(float64(stage.Count) / float64(stages[i-1].Count))
			rate.RateFromPrevious = &pct
		}
		if firstCount == 0 {
			rate.RateOverall = 0
		} else {
			rate.RateOverall = round1(float64(stage.Count) / float64(firstCount))
		}
		rates = append(rates, rate)
	}
	return rates
}

// OverallFunnelConversion is the signup -> paid rate, or nil with no
// stages.
func OverallFunnelConversion(stages []FunnelStage) *float64 {
	rates := ComputeFunnelRates(stages)
	if len(rates) == 0 {
		return nil
	}
	overall := rates[len(rates)-1].RateOverall
	return &overall
}

// AnalyticsResponse is the body of /api/analytics: the revenue
// summary, the funnel rates with the overall conversion, and the
// cohort retention table with the month-1 average.
type AnalyticsResponse struct {
	Revenue            RevenueSummary       `json:"revenue"`
	Funnel             []FunnelStageRate    `json:"funnel"`
	OverallConversion  *float64             `json:"overallConversion"`
	CohortRetention    []CohortRetentionRow `json:"cohortRetention"`
	Month1RetentionAvg *float64             `json:"month1RetentionAvg"`
}

// ComputeAnalytics builds the full /api/analytics response.
func ComputeAnalytics(data *Dataset) AnalyticsResponse {
	retention := ComputeCohortRetention(data.Cohorts)
	return AnalyticsResponse{
		Revenue:            ComputeRevenueSummary(data.Revenue),
		Funnel:             ComputeFunnelRates(data.Funnel),
		OverallConversion:  OverallFunnelConversion(data.Funnel),
		CohortRetention:    retention,
		Month1RetentionAvg: AverageRetention(retention, 1),
	}
}
