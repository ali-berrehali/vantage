//! Dataset types and loading for the Vantage CLI.
//!
//! The structs mirror the TypeScript record types in `src/data/demo.ts`
//! field for field, and the serde renames match the keys
//! `scripts/seed.py` writes into `data/seed.json`, so the CLI, the Go
//! server, and the web app always work from the same numbers.

use serde::Deserialize;
use std::fs;
use std::path::Path;

/// One dashboard KPI card.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Kpi {
    pub id: String,
    pub label: String,
    pub value: String,
    pub delta: String,
    pub delta_direction: String,
    pub hint: String,
}

/// One month of the revenue series.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct RevenuePoint {
    pub id: String,
    pub month: String,
    pub revenue: i64,
}

/// One workspace project.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Project {
    pub id: String,
    pub name: String,
    pub owner: String,
    /// active | paused | completed
    pub status: String,
    /// 0-100
    pub progress: u8,
    /// on-track | at-risk | blocked
    pub health: String,
}

/// One monthly signup cohort. `retained[i]` is the number of customers
/// from this cohort still subscribed `i` months after signup.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Cohort {
    pub id: String,
    pub cohort: String,
    pub customers: u32,
    pub retained: Vec<u32>,
}

/// One stage of the signup -> trial -> paid funnel.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct FunnelStage {
    pub id: String,
    pub stage: String,
    pub count: u32,
}

/// One unit of work on a project board.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct WorkItem {
    pub id: String,
    pub title: String,
    pub project_id: String,
    /// Project name, denormalised for display.
    pub project: String,
    /// todo | doing | done
    pub status: String,
    pub assignee: String,
    /// low | medium | high
    pub priority: String,
    pub due_date: String,
    #[serde(default)]
    pub completed_date: Option<String>,
}

/// One time-boxed cycle (sprint).
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Cycle {
    pub id: String,
    pub name: String,
    pub start_date: String,
    pub end_date: String,
    #[serde(default)]
    pub work_item_ids: Vec<String>,
}

/// One workspace member.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Member {
    pub id: String,
    pub name: String,
    pub email: String,
    /// admin | member | viewer
    pub role: String,
    /// active | invited
    pub status: String,
    pub joined_date: String,
}

/// One invitation to join the workspace.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct Invite {
    pub id: String,
    pub email: String,
    pub role: String,
    /// pending | accepted
    pub status: String,
    pub sent_date: String,
}

/// One entry of the team activity log.
#[derive(Debug, Clone, Deserialize, PartialEq)]
pub struct ActivityLogEntry {
    pub id: String,
    pub actor: String,
    pub action: String,
    pub target: String,
    pub timestamp: String,
}

/// The whole seed document from `data/seed.json`.
#[derive(Debug, Clone, Deserialize)]
pub struct Dataset {
    #[serde(default)]
    pub kpis: Vec<Kpi>,
    #[serde(default)]
    pub revenue: Vec<RevenuePoint>,
    #[serde(default)]
    pub projects: Vec<Project>,
    #[serde(default)]
    pub cohorts: Vec<Cohort>,
    #[serde(default)]
    pub funnel: Vec<FunnelStage>,
    #[serde(default)]
    pub work_items: Vec<WorkItem>,
    #[serde(default)]
    pub cycles: Vec<Cycle>,
    #[serde(default)]
    pub members: Vec<Member>,
    #[serde(default)]
    pub invites: Vec<Invite>,
    #[serde(default)]
    pub activity_log: Vec<ActivityLogEntry>,
}

impl Dataset {
    /// Read and decode a seed.json file, then check the same
    /// invariants `scripts/seed.py` enforces, so a stale or
    /// hand-edited file fails loudly instead of producing wrong
    /// reports.
    pub fn load(path: &Path) -> Result<Dataset, String> {
        let raw =
            fs::read_to_string(path).map_err(|e| format!("read {}: {}", path.display(), e))?;
        let data: Dataset =
            serde_json::from_str(&raw).map_err(|e| format!("decode {}: {}", path.display(), e))?;
        data.validate()?;
        Ok(data)
    }

    fn validate(&self) -> Result<(), String> {
        if self.funnel.is_empty() || self.kpis.is_empty() {
            return Err("dataset needs at least one funnel stage and one KPI".to_string());
        }
        let active = self
            .kpis
            .iter()
            .find(|k| k.id == "active-users")
            .ok_or("dataset has no active-users KPI")?;
        let parsed: u32 =
            active.value.replace(',', "").parse().map_err(|_| {
                format!("active-users KPI value {:?} is not a number", active.value)
            })?;
        if self.funnel.last().unwrap().count != parsed {
            return Err(format!(
                "funnel final stage {} != active workspaces KPI {}",
                self.funnel.last().unwrap().count,
                parsed
            ));
        }
        let known: std::collections::HashSet<&str> =
            self.work_items.iter().map(|w| w.id.as_str()).collect();
        for item in &self.work_items {
            if item.status == "done" && item.completed_date.is_none() {
                return Err(format!("done work item {} has no completed_date", item.id));
            }
        }
        for cycle in &self.cycles {
            for id in &cycle.work_item_ids {
                if !known.contains(id.as_str()) {
                    return Err(format!(
                        "cycle {} references unknown work item {}",
                        cycle.id, id
                    ));
                }
            }
        }
        Ok(())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn test_data_path() -> std::path::PathBuf {
        std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("..")
            .join("data")
            .join("seed.json")
    }

    #[test]
    fn loads_the_real_seed_file() {
        let data = Dataset::load(&test_data_path()).expect("seed.json must load");
        assert_eq!(data.kpis.len(), 4);
        assert_eq!(data.revenue.len(), 12);
        assert_eq!(data.projects.len(), 4);
        assert_eq!(data.cohorts.len(), 6);
        assert_eq!(data.funnel.len(), 3);
        assert_eq!(data.work_items.len(), 12);
        assert_eq!(data.cycles.len(), 3);
        assert_eq!(data.members.len(), 7);
        assert_eq!(data.invites.len(), 3);
        assert_eq!(data.activity_log.len(), 5);
    }

    #[test]
    fn missing_file_is_an_error() {
        let err = Dataset::load(std::path::Path::new("no-such-file.json")).unwrap_err();
        assert!(err.contains("read"), "error mentions the read: {err}");
    }

    #[test]
    fn validation_rejects_a_funnel_that_disagrees_with_the_kpi() {
        let mut data = Dataset::load(&test_data_path()).unwrap();
        data.funnel.last_mut().unwrap().count = 9999;
        assert!(data.validate().is_err());
    }

    #[test]
    fn validation_rejects_a_done_item_without_a_date() {
        let mut data = Dataset::load(&test_data_path()).unwrap();
        data.work_items[0].completed_date = None;
        assert!(data.validate().is_err());
    }
}
