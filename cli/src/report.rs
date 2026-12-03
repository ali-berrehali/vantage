//! Generated reports (Rust).
//!
//! Markdown builders over the dataset, mirroring `src/ai/reports.ts`
//! in TypeScript: a weekly business summary and a churn-risk summary.
//! The CLI prints them to stdout (or writes them with `--out`); the
//! web app renders the same Markdown in the AI workspace.

use crate::analytics::{
    average_retention, compute_cohort_retention, compute_funnel_rates, compute_revenue_summary,
};
use crate::dataset::{Dataset, Project};

/// Format a number as `$48,290` (US thousands separators).
pub fn money(n: f64) -> String {
    let rounded = n.round() as i64;
    let negative = rounded < 0;
    let digits: Vec<char> = rounded.abs().to_string().chars().collect();
    let mut grouped = String::new();
    for (i, ch) in digits.iter().enumerate() {
        if i > 0 && (digits.len() - i).is_multiple_of(3) {
            grouped.push(',');
        }
        grouped.push(*ch);
    }
    format!("{}${}", if negative { "-" } else { "" }, grouped)
}

/// Today's date as YYYY-MM-DD (UTC), matching the TypeScript
/// `new Date().toISOString().slice(0, 10)`.
pub fn today_iso() -> String {
    // Days since the Unix epoch, from the system clock, converted to a
    // civil date with Howard Hinnant's algorithm (no date dependency).
    let secs = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);
    let days = secs.div_euclid(86_400);
    let z = days + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z.rem_euclid(146_097);
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let day = (doy - (153 * mp + 2) / 5 + 1) as u32;
    let month = if mp < 10 { mp + 3 } else { mp - 9 } as u32;
    let year = if month <= 2 { y + 1 } else { y };
    format!("{year:04}-{month:02}-{day:02}")
}

// ---------------------------------------------------------------------------
// Attention insights (mirrors src/ai/insights.ts)
// ---------------------------------------------------------------------------

/// One "what needs attention today" insight, naming the record that
/// produced it. Nothing here is invented.
#[derive(Debug, Clone, PartialEq)]
pub struct AttentionInsight {
    pub id: String,
    /// high | medium
    pub severity: &'static str,
    pub title: String,
    pub detail: String,
    pub record_id: String,
}

fn insight_for(project: &Project) -> Option<AttentionInsight> {
    let base_id = project.id.clone();
    if project.health == "blocked" {
        return Some(AttentionInsight {
            id: format!("insight-blocked-{base_id}"),
            severity: "high",
            title: format!("{} is blocked", project.name),
            detail: format!(
                "Blocked at {}% complete. Owner: {}.",
                project.progress, project.owner
            ),
            record_id: project.id.clone(),
        });
    }
    if project.health == "at-risk" {
        return Some(AttentionInsight {
            id: format!("insight-atrisk-{base_id}"),
            severity: "high",
            title: format!("{} is at risk", project.name),
            detail: format!(
                "Only {}% complete. Owner: {}.",
                project.progress, project.owner
            ),
            record_id: project.id.clone(),
        });
    }
    if project.status == "paused" {
        return Some(AttentionInsight {
            id: format!("insight-paused-{base_id}"),
            severity: "medium",
            title: format!("{} is paused", project.name),
            detail: format!(
                "Paused at {}% complete. Owner: {}.",
                project.progress, project.owner
            ),
            record_id: project.id.clone(),
        });
    }
    None
}

/// High severity first, then medium; stable order within a severity.
pub fn compute_insights(data: &Dataset) -> Vec<AttentionInsight> {
    let mut insights: Vec<AttentionInsight> =
        data.projects.iter().filter_map(insight_for).collect();
    insights.sort_by_key(|i| if i.severity == "high" { 0 } else { 1 });
    insights
}

// ---------------------------------------------------------------------------
// Weekly business summary (mirrors buildWeeklyReport)
// ---------------------------------------------------------------------------

fn analytics_lines(data: &Dataset) -> Vec<String> {
    let mut lines = Vec::new();
    let summary = compute_revenue_summary(&data.revenue);
    if let (Some(mrr), Some(arr)) = (summary.mrr, summary.arr) {
        let growth = match summary.growth_pct {
            Some(g) => format!("; 12-month revenue growth: {g:.1}%."),
            None => ".".to_string(),
        };
        lines.push(format!(
            "- MRR: {}; ARR run rate: {}{}",
            money(mrr),
            money(arr),
            growth
        ));
    }
    let funnel_rates = compute_funnel_rates(&data.funnel);
    if !funnel_rates.is_empty() {
        let overall = funnel_rates.last().unwrap().rate_overall;
        let stages: Vec<String> = funnel_rates
            .iter()
            .map(|r| format!("{} {}", r.stage, r.count))
            .collect();
        lines.push(format!(
            "- Signup to paid conversion: {overall}% overall ({}).",
            stages.join(" → ")
        ));
    }
    let retention_rows = compute_cohort_retention(&data.cohorts);
    if let Some(month1) = average_retention(&retention_rows, 1) {
        lines.push(format!("- Average month-1 cohort retention: {month1}%."));
    }
    lines
}

/// Build the weekly business summary as Markdown.
pub fn build_weekly_report(data: &Dataset) -> String {
    let first = data.revenue.first();
    let last = data.revenue.last();
    let growth = match (first, last) {
        (Some(f), Some(l)) if f.revenue != 0 => {
            format!(
                "{:.1}%",
                (l.revenue as f64 - f.revenue as f64) / f.revenue as f64 * 100.0
            )
        }
        _ => "n/a".to_string(),
    };
    let insights = compute_insights(data);
    let analytics = analytics_lines(data);
    let mut lines: Vec<String> = vec![
        "# Weekly business summary".to_string(),
        String::new(),
        format!(
            "Generated {} from workspace data by the Vantage CLI.",
            today_iso()
        ),
        String::new(),
        "## Key metrics".to_string(),
        String::new(),
    ];
    for kpi in &data.kpis {
        lines.push(format!(
            "- {}: {} ({} vs last month)",
            kpi.label, kpi.value, kpi.delta
        ));
    }
    lines.push(String::new());
    lines.push("## Revenue".to_string());
    lines.push(String::new());
    match (first, last) {
        (Some(f), Some(l)) => lines.push(format!(
            "- Revenue grew from {} in {} to {} in {} ({} over 12 months).",
            money(f.revenue as f64),
            f.month,
            money(l.revenue as f64),
            l.month,
            growth
        )),
        _ => lines.push("- No revenue series is stored in this workspace.".to_string()),
    }
    lines.push(String::new());
    lines.push("## Analytics".to_string());
    lines.push(String::new());
    if analytics.is_empty() {
        lines.push("- No analytics data is stored in this workspace.".to_string());
    } else {
        lines.extend(analytics);
    }
    lines.push(String::new());
    lines.push("## Projects".to_string());
    lines.push(String::new());
    for p in &data.projects {
        lines.push(format!(
            "- {}: {}% complete, {}, {}, owner {}.",
            p.name,
            p.progress,
            p.health.replace('-', " "),
            p.status,
            p.owner
        ));
    }
    lines.push(String::new());
    lines.push("## Work items".to_string());
    lines.push(String::new());
    if data.work_items.is_empty() {
        lines.push("- No work items are stored in this workspace.".to_string());
    } else {
        let todo = data
            .work_items
            .iter()
            .filter(|w| w.status == "todo")
            .count();
        let doing = data
            .work_items
            .iter()
            .filter(|w| w.status == "doing")
            .count();
        let done = data
            .work_items
            .iter()
            .filter(|w| w.status == "done")
            .count();
        lines.push(format!(
            "- {todo} to do, {doing} in progress, {done} done, of {} work items in total.",
            data.work_items.len()
        ));
        for p in &data.projects {
            let scoped: Vec<_> = data
                .work_items
                .iter()
                .filter(|w| w.project_id == p.id)
                .collect();
            let done_count = scoped.iter().filter(|w| w.status == "done").count();
            lines.push(format!(
                "- {}: {} of {} work items done.",
                p.name,
                done_count,
                scoped.len()
            ));
        }
    }
    lines.push(String::new());
    lines.push("## Team".to_string());
    lines.push(String::new());
    if data.members.is_empty() {
        lines.push("- No members are stored in this workspace.".to_string());
    } else {
        let admins = data.members.iter().filter(|m| m.role == "admin").count();
        let members = data.members.iter().filter(|m| m.role == "member").count();
        let viewers = data.members.iter().filter(|m| m.role == "viewer").count();
        lines.push(format!(
            "- {} team members: {admins} admin(s), {members} member(s), {viewers} viewer(s).",
            data.members.len()
        ));
        let pending = data
            .invites
            .iter()
            .filter(|i| i.status == "pending")
            .count();
        lines.push(format!("- {pending} pending invite(s)."));
    }
    lines.push(String::new());
    lines.push("## Plan & billing".to_string());
    lines.push(String::new());
    match data.subscription.first() {
        Some(sub) => {
            lines.push(format!(
                "- Plan: {} at ${} per month, status {}, renewing {}.",
                sub.plan_name, sub.price_monthly, sub.status, sub.renewal_date
            ));
            let active = data.members.iter().filter(|m| m.status == "active").count();
            lines.push(format!(
                "- Seats: {active} active members of {} included; workspaces: 1 of {} included.",
                sub.seats_included, sub.workspaces_included
            ));
            lines.push("- Billing is a demo only — no real payment is processed.".to_string());
        }
        None => {
            lines.push("- No subscription is stored in this workspace.".to_string());
        }
    }
    if let Some(settings) = data.workspace_settings.first() {
        lines.push(format!(
            "- Workspace: {} (default currency {}, time zone {}).",
            settings.workspace_name, settings.default_currency, settings.timezone
        ));
    }
    lines.push(String::new());
    lines.push("## What needs attention today".to_string());
    lines.push(String::new());
    if insights.is_empty() {
        lines.push("- Nothing needs attention: every project is on track.".to_string());
    } else {
        for insight in &insights {
            lines.push(format!("- {}. {}", insight.title, insight.detail));
        }
    }
    lines.push(String::new());
    lines.join("\n")
}

// ---------------------------------------------------------------------------
// Churn-risk summary (mirrors buildChurnRiskReport)
// ---------------------------------------------------------------------------

/// Build the churn-risk summary as Markdown.
pub fn build_churn_risk_report(data: &Dataset) -> String {
    let churn = data.kpis.iter().find(|k| k.id == "churn");
    let mut lines: Vec<String> = vec![
        "# Churn-risk summary".to_string(),
        String::new(),
        format!(
            "Generated {} from workspace data by the Vantage CLI.",
            today_iso()
        ),
        String::new(),
        "## Churn".to_string(),
        String::new(),
    ];
    match churn {
        Some(kpi) => lines.push(format!(
            "- Monthly churn rate: {} ({} vs last month; lower is better).",
            kpi.value, kpi.delta
        )),
        None => lines.push("- No churn KPI is stored in this workspace.".to_string()),
    }
    lines.push(String::new());
    lines.push("## What this workspace can (and cannot) say".to_string());
    lines.push(String::new());
    lines.push(
        "- The workspace stores a workspace-level churn rate only. It does not \
         store per-account churn risk, so no individual account can be named \
         as at risk of churning."
            .to_string(),
    );
    lines.push(
        "- Projects that are blocked or at risk may signal delivery risk; \
         see the weekly business summary for the current list."
            .to_string(),
    );
    lines.push(String::new());
    lines.push("## Projects by health".to_string());
    lines.push(String::new());
    for p in &data.projects {
        lines.push(format!(
            "- {}: {}, {}% complete.",
            p.name,
            p.health.replace('-', " "),
            p.progress
        ));
    }
    lines.push(String::new());
    lines.join("\n")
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
    fn money_formats_with_thousands_separators() {
        assert_eq!(money(48290.0), "$48,290");
        assert_eq!(money(579480.0), "$579,480");
        assert_eq!(money(0.0), "$0");
        assert_eq!(money(999.0), "$999");
    }

    #[test]
    fn today_iso_is_a_valid_date() {
        let today = today_iso();
        assert_eq!(today.len(), 10, "today {today}");
        assert_eq!(&today[4..5], "-");
        assert_eq!(&today[7..8], "-");
        let year: u32 = today[0..4].parse().unwrap();
        assert!((2026..=2030).contains(&year), "year {year}");
    }

    #[test]
    fn insights_name_the_records_that_produced_them() {
        let data = test_data();
        let insights = compute_insights(&data);
        assert_eq!(insights.len(), 2, "two projects need attention");
        assert_eq!(insights[0].title, "Acme billing migration is at risk");
        assert_eq!(insights[0].severity, "high");
        assert_eq!(insights[1].title, "Beacon mobile app launch is blocked");
        assert_eq!(insights[1].severity, "high");
    }

    #[test]
    fn weekly_report_contains_the_key_figures() {
        let data = test_data();
        let report = build_weekly_report(&data);
        assert!(report.contains("# Weekly business summary"));
        assert!(report.contains("MRR: $48,290; ARR run rate: $579,480"));
        assert!(report.contains("Signup to paid conversion: 26.6% overall"));
        assert!(report.contains("Average month-1 cohort retention: 98%"));
        assert!(report.contains("Acme billing migration is at risk"));
        assert!(report.contains("Beacon mobile app launch is blocked"));
        assert!(report.contains("7 team members: 1 admin(s), 4 member(s), 2 viewer(s)"));
        assert!(report.contains("2 pending invite(s)"));
        assert!(report.contains("5 to do, 4 in progress, 3 done"));
        assert!(report.contains("## Plan & billing"));
        assert!(
            report.contains("Plan: Growth at $49 per month, status active, renewing 2027-01-15.")
        );
        assert!(report.contains("Seats: 6 active members of 10 included"));
        assert!(report.contains("Billing is a demo only — no real payment is processed."));
        assert!(report
            .contains("Workspace: Northwind (default currency USD, time zone America/New_York)."));
    }

    #[test]
    fn churn_report_is_honest_about_its_limits() {
        let data = test_data();
        let report = build_churn_risk_report(&data);
        assert!(report.contains("Monthly churn rate: 2.1%"));
        assert!(report.contains("does not store per-account churn risk"));
        assert!(report.contains("Acme billing migration: at risk, 45% complete."));
    }
}
