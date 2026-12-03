package main

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
)

// newTestServer wires every handler against the real seed dataset.
func newTestServer(t *testing.T) *http.ServeMux {
	t.Helper()
	store := testDataset(t)
	mux := http.NewServeMux()
	mux.HandleFunc("/health", handleHealth)
	mux.HandleFunc("/api/kpis", listHandler(store.KPIs))
	mux.HandleFunc("/api/revenue", listHandler(store.Revenue))
	mux.HandleFunc("/api/projects", listHandler(store.Projects))
	mux.HandleFunc("/api/work-items", listHandler(store.WorkItems))
	mux.HandleFunc("/api/cycles", listHandler(store.Cycles))
	mux.HandleFunc("/api/cohorts", listHandler(store.Cohorts))
	mux.HandleFunc("/api/funnel", listHandler(store.Funnel))
	mux.HandleFunc("/api/members", listHandler(store.Members))
	mux.HandleFunc("/api/invites", listHandler(store.Invites))
	mux.HandleFunc("/api/activity-log", listHandler(store.ActivityLog))
	mux.HandleFunc("/api/settings", listHandler(store.WorkspaceSettings))
	mux.HandleFunc("/api/billing", listHandler(store.Subscription))
	mux.HandleFunc("/api/analytics", handleAnalytics(store))
	return mux
}

func get(t *testing.T, mux *http.ServeMux, path string) *httptest.ResponseRecorder {
	t.Helper()
	req := httptest.NewRequest(http.MethodGet, path, nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	return rec
}

func TestHealth(t *testing.T) {
	rec := get(t, newTestServer(t), "/health")
	if rec.Code != http.StatusOK {
		t.Fatalf("health status = %d, want 200", rec.Code)
	}
	var body map[string]string
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("health body is not JSON: %v", err)
	}
	if body["status"] != "ok" {
		t.Errorf("health status = %q, want ok", body["status"])
	}
}

func TestListEndpointsReturnFullCollections(t *testing.T) {
	mux := newTestServer(t)
	cases := map[string]int{
		"/api/kpis":         4,
		"/api/revenue":      12,
		"/api/projects":     4,
		"/api/work-items":   12,
		"/api/cycles":       3,
		"/api/cohorts":      6,
		"/api/funnel":       3,
		"/api/members":      7,
		"/api/invites":      3,
		"/api/activity-log": 5,
		"/api/settings":     1,
		"/api/billing":      1,
	}
	for path, wantTotal := range cases {
		rec := get(t, mux, path)
		if rec.Code != http.StatusOK {
			t.Errorf("%s status = %d, want 200", path, rec.Code)
			continue
		}
		var body struct {
			Items json.RawMessage `json:"items"`
			Total int             `json:"total"`
		}
		if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
			t.Errorf("%s body is not JSON: %v", path, err)
			continue
		}
		if body.Total != wantTotal {
			t.Errorf("%s total = %d, want %d", path, body.Total, wantTotal)
		}
	}
}

func TestListSearch(t *testing.T) {
	mux := newTestServer(t)
	rec := get(t, mux, "/api/work-items?search=login")
	var body struct {
		Items []WorkItem `json:"items"`
		Total int        `json:"total"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("search body is not JSON: %v", err)
	}
	if body.Total != 1 || body.Items[0].ID != "w10" {
		t.Errorf("search=login total = %d, want 1 (w10)", body.Total)
	}
	// Search is case-insensitive and matches any string field.
	rec = get(t, mux, "/api/projects?search=ACME")
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("search body is not JSON: %v", err)
	}
	if body.Total != 1 {
		t.Errorf("search=ACME total = %d, want 1", body.Total)
	}
}

func TestListPagination(t *testing.T) {
	mux := newTestServer(t)
	rec := get(t, mux, "/api/revenue?limit=5&offset=5")
	var body struct {
		Items    []RevenuePoint `json:"items"`
		Total    int            `json:"total"`
		Page     int            `json:"page"`
		PageSize int            `json:"pageSize"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("pagination body is not JSON: %v", err)
	}
	if body.Total != 12 || len(body.Items) != 5 {
		t.Errorf("page = total %d items %d, want 12 and 5", body.Total, len(body.Items))
	}
	if body.Items[0].Month != "Jun" || body.Page != 2 || body.PageSize != 5 {
		t.Errorf("page = %+v, want first item Jun, page 2, pageSize 5", body)
	}
	// Offset past the end returns an empty page, not an error.
	rec = get(t, mux, "/api/revenue?offset=99")
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("offset body is not JSON: %v", err)
	}
	if len(body.Items) != 0 || body.Total != 12 {
		t.Errorf("offset=99 = %d items, want 0 (total still 12)", len(body.Items))
	}
}

func TestListBadPagination(t *testing.T) {
	mux := newTestServer(t)
	for _, path := range []string{
		"/api/revenue?limit=-1",
		"/api/revenue?offset=-2",
		"/api/revenue?limit=abc",
	} {
		rec := get(t, mux, path)
		if rec.Code != http.StatusBadRequest {
			t.Errorf("%s status = %d, want 400", path, rec.Code)
		}
	}
}

func TestMethodNotAllowed(t *testing.T) {
	mux := newTestServer(t)
	req := httptest.NewRequest(http.MethodPost, "/api/projects", nil)
	rec := httptest.NewRecorder()
	mux.ServeHTTP(rec, req)
	if rec.Code != http.StatusMethodNotAllowed {
		t.Errorf("POST status = %d, want 405", rec.Code)
	}
}

func TestSettingsAndBillingEndpoints(t *testing.T) {
	mux := newTestServer(t)

	rec := get(t, mux, "/api/settings")
	if rec.Code != http.StatusOK {
		t.Fatalf("settings status = %d, want 200", rec.Code)
	}
	var settingsBody struct {
		Items []WorkspaceSettings `json:"items"`
		Total int                 `json:"total"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &settingsBody); err != nil {
		t.Fatalf("settings body is not JSON: %v", err)
	}
	if settingsBody.Total != 1 {
		t.Fatalf("settings total = %d, want 1", settingsBody.Total)
	}
	settings := settingsBody.Items[0]
	if settings.WorkspaceName != "Northwind" || settings.DefaultCurrency != "USD" ||
		settings.Timezone != "America/New_York" {
		t.Errorf("settings = %+v, want Northwind / USD / America/New_York", settings)
	}

	rec = get(t, mux, "/api/billing")
	if rec.Code != http.StatusOK {
		t.Fatalf("billing status = %d, want 200", rec.Code)
	}
	var billingBody struct {
		Items []Subscription `json:"items"`
		Total int            `json:"total"`
	}
	if err := json.Unmarshal(rec.Body.Bytes(), &billingBody); err != nil {
		t.Fatalf("billing body is not JSON: %v", err)
	}
	if billingBody.Total != 1 {
		t.Fatalf("billing total = %d, want 1", billingBody.Total)
	}
	sub := billingBody.Items[0]
	if sub.PlanName != "Growth" || sub.PriceMonthly != 49 ||
		sub.SeatsIncluded != 10 || sub.WorkspacesIncluded != 3 ||
		sub.RenewalDate != "2027-01-15" || sub.Status != "active" {
		t.Errorf("subscription = %+v, want Growth $49 10 seats 3 workspaces 2027-01-15 active", sub)
	}
}

func TestDatasetValidationRejectsBadBilling(t *testing.T) {
	data := testDataset(t)

	badPlan := *data
	badPlan.Subscription = []Subscription{{
		ID: "sub1", PlanName: "Enterprise", PriceMonthly: 49,
		SeatsIncluded: 10, WorkspacesIncluded: 3,
		RenewalDate: "2027-01-15", Status: "active",
	}}
	if err := badPlan.validate(); err == nil {
		t.Error("validate accepted an unknown plan")
	}

	badRenewal := *data
	badRenewal.Subscription = []Subscription{{
		ID: "sub1", PlanName: "Growth", PriceMonthly: 49,
		SeatsIncluded: 10, WorkspacesIncluded: 3,
		RenewalDate: "2026-06-15", Status: "active",
	}}
	if err := badRenewal.validate(); err == nil {
		t.Error("validate accepted a renewal date in the past")
	}

	tooFewSeats := *data
	tooFewSeats.Subscription = []Subscription{{
		ID: "sub1", PlanName: "Growth", PriceMonthly: 49,
		SeatsIncluded: 3, WorkspacesIncluded: 3,
		RenewalDate: "2027-01-15", Status: "active",
	}}
	if err := tooFewSeats.validate(); err == nil {
		t.Error("validate accepted a plan whose seats do not match the catalogue")
	}
}

func TestAnalyticsEndpoint(t *testing.T) {
	rec := get(t, newTestServer(t), "/api/analytics")
	if rec.Code != http.StatusOK {
		t.Fatalf("analytics status = %d, want 200", rec.Code)
	}
	var body AnalyticsResponse
	if err := json.Unmarshal(rec.Body.Bytes(), &body); err != nil {
		t.Fatalf("analytics body is not JSON: %v", err)
	}
	if body.Revenue.Total != 440440 {
		t.Errorf("analytics revenue total = %v, want 440440", body.Revenue.Total)
	}
	if body.OverallConversion == nil || *body.OverallConversion != 26.6 {
		t.Errorf("analytics overall conversion = %v, want 26.6", body.OverallConversion)
	}
	if body.Month1RetentionAvg == nil || *body.Month1RetentionAvg != 98.0 {
		t.Errorf("analytics month-1 retention = %v, want 98.0", body.Month1RetentionAvg)
	}
	if len(body.Funnel) != 3 || len(body.CohortRetention) != 6 {
		t.Errorf("analytics funnel/cohorts = %d/%d, want 3/6",
			len(body.Funnel), len(body.CohortRetention))
	}
}
