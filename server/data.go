// Dataset types and loading.
//
// The structs mirror the TypeScript record types in src/data/demo.ts
// field for field, and the JSON tags match the keys scripts/seed.py
// writes into data/seed.json, so the Go server and the web app always
// agree on the shape of a record.

package main

import (
	"encoding/json"
	"fmt"
	"os"
	"strconv"
	"strings"
)

// Kpi is one dashboard KPI card.
type Kpi struct {
	ID             string `json:"id"`
	Label          string `json:"label"`
	Value          string `json:"value"`
	Delta          string `json:"delta"`
	DeltaDirection string `json:"delta_direction"`
	Hint           string `json:"hint"`
}

// RevenuePoint is one month of the revenue series.
type RevenuePoint struct {
	ID      string `json:"id"`
	Month   string `json:"month"`
	Revenue int    `json:"revenue"`
}

// Project is one workspace project.
type Project struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Owner    string `json:"owner"`
	Status   string `json:"status"` // active | paused | completed
	Progress int    `json:"progress"`
	Health   string `json:"health"` // on-track | at-risk | blocked
}

// Cohort is one monthly signup cohort. Retained[i] is the number of
// customers from this cohort still subscribed i months after signup.
type Cohort struct {
	ID        string `json:"id"`
	Cohort    string `json:"cohort"`
	Customers int    `json:"customers"`
	Retained  []int  `json:"retained"`
}

// FunnelStage is one stage of the signup -> trial -> paid funnel.
type FunnelStage struct {
	ID    string `json:"id"`
	Stage string `json:"stage"`
	Count int    `json:"count"`
}

// WorkItem is one unit of work on a project board.
type WorkItem struct {
	ID            string `json:"id"`
	Title         string `json:"title"`
	ProjectID     string `json:"project_id"`
	Project       string `json:"project"`
	Status        string `json:"status"` // todo | doing | done
	Assignee      string `json:"assignee"`
	Priority      string `json:"priority"` // low | medium | high
	DueDate       string `json:"due_date"`
	CompletedDate *string `json:"completed_date,omitempty"`
}

// Cycle is one time-boxed sprint.
type Cycle struct {
	ID          string   `json:"id"`
	Name        string   `json:"name"`
	StartDate   string   `json:"start_date"`
	EndDate     string   `json:"end_date"`
	WorkItemIDs []string `json:"work_item_ids"`
}

// Member is one workspace member.
type Member struct {
	ID         string `json:"id"`
	Name       string `json:"name"`
	Email      string `json:"email"`
	Role       string `json:"role"`   // admin | member | viewer
	Status     string `json:"status"` // active | invited
	JoinedDate string `json:"joined_date"`
}

// Invite is one invitation to join the workspace.
type Invite struct {
	ID       string `json:"id"`
	Email    string `json:"email"`
	Role     string `json:"role"`   // admin | member | viewer
	Status   string `json:"status"` // pending | accepted
	SentDate string `json:"sent_date"`
}

// ActivityLogEntry is one entry of the team activity log.
type ActivityLogEntry struct {
	ID        string `json:"id"`
	Actor     string `json:"actor"`
	Action    string `json:"action"`
	Target    string `json:"target"`
	Timestamp string `json:"timestamp"`
}

// Dataset is the whole seed document from data/seed.json.
type Dataset struct {
	KPIs        []Kpi              `json:"kpis"`
	Revenue     []RevenuePoint     `json:"revenue"`
	Projects    []Project          `json:"projects"`
	Cohorts     []Cohort           `json:"cohorts"`
	Funnel      []FunnelStage      `json:"funnel"`
	WorkItems   []WorkItem         `json:"work_items"`
	Cycles      []Cycle            `json:"cycles"`
	Members     []Member           `json:"members"`
	Invites     []Invite           `json:"invites"`
	ActivityLog []ActivityLogEntry `json:"activity_log"`
}

// loadDataset reads and decodes a seed.json file, then checks the
// same invariants scripts/seed.py enforces so a stale or hand-edited
// file fails loudly at startup instead of serving wrong numbers.
func loadDataset(path string) (*Dataset, error) {
	raw, err := os.ReadFile(path)
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", path, err)
	}
	var data Dataset
	if err := json.Unmarshal(raw, &data); err != nil {
		return nil, fmt.Errorf("decode %s: %w", path, err)
	}
	if err := data.validate(); err != nil {
		return nil, fmt.Errorf("dataset %s is inconsistent: %w", path, err)
	}
	return &data, nil
}

// validate checks the invariants the app relies on: the funnel's
// final stage equals the Active workspaces KPI, every work item
// referenced by a cycle exists, and every done item has a date.
func (d *Dataset) validate() error {
	if len(d.Funnel) == 0 || len(d.KPIs) == 0 {
		return fmt.Errorf("dataset needs at least one funnel stage and one KPI")
	}
	// The KPI value is formatted with a thousands separator ("1,284").
	active := -1
	for _, kpi := range d.KPIs {
		if kpi.ID == "active-users" {
			clean := strings.ReplaceAll(kpi.Value, ",", "")
			n, err := strconv.Atoi(clean)
			if err != nil {
				return fmt.Errorf("active-users KPI value %q is not a number", kpi.Value)
			}
			active = n
		}
	}
	if active < 0 {
		return fmt.Errorf("dataset has no active-users KPI")
	}
	if d.Funnel[len(d.Funnel)-1].Count != active {
		return fmt.Errorf("funnel final stage %d != active workspaces KPI %d",
			d.Funnel[len(d.Funnel)-1].Count, active)
	}
	known := make(map[string]bool, len(d.WorkItems))
	for _, item := range d.WorkItems {
		known[item.ID] = true
		if item.Status == "done" && item.CompletedDate == nil {
			return fmt.Errorf("done work item %s has no completed date", item.ID)
		}
	}
	for _, cycle := range d.Cycles {
		for _, id := range cycle.WorkItemIDs {
			if !known[id] {
				return fmt.Errorf("cycle %s references unknown work item %s", cycle.ID, id)
			}
		}
	}
	return nil
}
