package main

import (
	"path/filepath"
	"runtime"
	"testing"
)

// testDataset loads the real seed file so the tests run against the
// same numbers the app ships.
func testDataset(t *testing.T) *Dataset {
	t.Helper()
	_, file, _, ok := runtime.Caller(0)
	if !ok {
		t.Fatal("could not locate test file")
	}
	path := filepath.Join(filepath.Dir(file), "..", "data", "seed.json")
	data, err := loadDataset(path)
	if err != nil {
		t.Fatalf("loadDataset(%s): %v", path, err)
	}
	return data
}

func floatPtr(v float64) *float64 { return &v }

func TestComputeRevenueSummary(t *testing.T) {
	data := testDataset(t)
	summary := ComputeRevenueSummary(data.Revenue)
	if summary.Total != 440440 {
		t.Errorf("total = %v, want 440440", summary.Total)
	}
	if summary.Average != 440440.0/12 {
		t.Errorf("average = %v, want %v", summary.Average, 440440.0/12)
	}
	if summary.First == nil || summary.First.Month != "Jan" || summary.First.Revenue != 28400 {
		t.Errorf("first = %+v, want Jan 28400", summary.First)
	}
	if summary.Last == nil || summary.Last.Month != "Dec" || summary.Last.Revenue != 48290 {
		t.Errorf("last = %+v, want Dec 48290", summary.Last)
	}
	if summary.GrowthPct == nil || *summary.GrowthPct < 70.03 || *summary.GrowthPct > 70.04 {
		t.Errorf("growthPct = %v, want ~70.035", summary.GrowthPct)
	}
	if summary.ARR == nil || *summary.ARR != 579480 {
		t.Errorf("ARR = %v, want 579480", summary.ARR)
	}
	if summary.MRR == nil || *summary.MRR != 48290 {
		t.Errorf("MRR = %v, want 48290", summary.MRR)
	}
}

func TestComputeRevenueSummaryEmpty(t *testing.T) {
	summary := ComputeRevenueSummary(nil)
	if summary.Total != 0 || summary.Average != 0 {
		t.Errorf("empty series totals = %v/%v, want 0/0", summary.Total, summary.Average)
	}
	if summary.First != nil || summary.Last != nil ||
		summary.GrowthPct != nil || summary.ARR != nil || summary.MRR != nil {
		t.Errorf("empty series should have no first/last/growth/ARR/MRR: %+v", summary)
	}
	zeroFirst := ComputeRevenueSummary([]RevenuePoint{
		{ID: "z1", Month: "Jan", Revenue: 0},
		{ID: "z2", Month: "Feb", Revenue: 100},
	})
	if zeroFirst.GrowthPct != nil {
		t.Errorf("zero first month should give no growth rate, got %v", *zeroFirst.GrowthPct)
	}
}

func TestComputeCohortRetention(t *testing.T) {
	data := testDataset(t)
	rows := ComputeCohortRetention(data.Cohorts)
	if len(rows) != 6 {
		t.Fatalf("rows = %d, want 6", len(rows))
	}
	jan := rows[0]
	want := []float64{100.0, 98.3, 95.8, 94.2, 92.5, 90.8}
	if len(jan.Months) != len(want) {
		t.Fatalf("Jan months = %d, want %d", len(jan.Months), len(want))
	}
	for i, expected := range want {
		if jan.Months[i] == nil || *jan.Months[i] != expected {
			t.Errorf("Jan month %d = %v, want %v", i, jan.Months[i], expected)
		}
	}
	// Jun is the newest cohort: only month 0 exists.
	jun := rows[5]
	if jun.Months[0] == nil || *jun.Months[0] != 100.0 {
		t.Errorf("Jun month 0 = %v, want 100.0", jun.Months[0])
	}
	for i := 1; i < len(jun.Months); i++ {
		if jun.Months[i] != nil {
			t.Errorf("Jun month %d = %v, want nil", i, *jun.Months[i])
		}
	}
	if got := ComputeCohortRetention(nil); len(got) != 0 {
		t.Errorf("no cohorts should give no rows, got %d", len(got))
	}
}

func TestAverageRetention(t *testing.T) {
	data := testDataset(t)
	rows := ComputeCohortRetention(data.Cohorts)
	month1 := AverageRetention(rows, 1)
	if month1 == nil || *month1 != 98.0 {
		t.Errorf("month-1 average = %v, want 98.0", month1)
	}
	month5 := AverageRetention(rows, 5)
	if month5 == nil || *month5 != 90.8 {
		t.Errorf("month-5 average = %v, want 90.8", month5)
	}
	if got := AverageRetention(rows, 99); got != nil {
		t.Errorf("out-of-range month should give nil, got %v", *got)
	}
	if got := AverageRetention(nil, 0); got != nil {
		t.Errorf("no rows should give nil, got %v", *got)
	}
}

func TestComputeFunnelRates(t *testing.T) {
	data := testDataset(t)
	rates := ComputeFunnelRates(data.Funnel)
	if len(rates) != 3 {
		t.Fatalf("rates = %d, want 3", len(rates))
	}
	if rates[0].RateFromPrevious != nil || rates[0].RateOverall != 100.0 {
		t.Errorf("first stage = %+v, want no previous rate and 100%% overall", rates[0])
	}
	if rates[1].RateFromPrevious == nil || *rates[1].RateFromPrevious != 61.0 {
		t.Errorf("trial previous rate = %v, want 61.0", rates[1].RateFromPrevious)
	}
	if rates[1].RateOverall != 61.0 {
		t.Errorf("trial overall rate = %v, want 61.0", rates[1].RateOverall)
	}
	if rates[2].RateFromPrevious == nil || *rates[2].RateFromPrevious != 43.7 {
		t.Errorf("paid previous rate = %v, want 43.7", rates[2].RateFromPrevious)
	}
	if rates[2].RateOverall != 26.6 {
		t.Errorf("paid overall rate = %v, want 26.6", rates[2].RateOverall)
	}
	overall := OverallFunnelConversion(data.Funnel)
	if overall == nil || *overall != 26.6 {
		t.Errorf("overall conversion = %v, want 26.6", overall)
	}
	if got := ComputeFunnelRates(nil); len(got) != 0 {
		t.Errorf("no stages should give no rates, got %d", len(got))
	}
	if got := OverallFunnelConversion(nil); got != nil {
		t.Errorf("no stages should give no overall conversion, got %v", *got)
	}
}

func TestLoadDatasetRejectsBadData(t *testing.T) {
	data := testDataset(t)
	// Funnel final stage no longer matches the KPI.
	broken := *data
	broken.Funnel = []FunnelStage{
		{ID: "f1", Stage: "Signed up", Count: 4820},
		{ID: "f2", Stage: "Paid", Count: 9999},
	}
	if err := broken.validate(); err == nil {
		t.Error("validate should reject a funnel that disagrees with the KPI")
	}
	// Cycle referencing a missing work item.
	broken = *data
	broken.Cycles = []Cycle{
		{ID: "cyX", Name: "Broken", StartDate: "2026-12-01",
			EndDate: "2026-12-14", WorkItemIDs: []string{"no-such-item"}},
	}
	if err := broken.validate(); err == nil {
		t.Error("validate should reject a cycle with an unknown work item")
	}
	// Done item without a completed date.
	broken = *data
	broken.WorkItems = []WorkItem{
		{ID: "wX", Title: "Broken", ProjectID: "p1", Project: "X",
			Status: "done", Assignee: "A", Priority: "high", DueDate: "2026-12-01"},
	}
	if err := broken.validate(); err == nil {
		t.Error("validate should reject a done item without a completed date")
	}
}
