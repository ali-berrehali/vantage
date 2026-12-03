#!/usr/bin/env python3
"""Vantage seed-data generator (ETL).

Single source of truth for the Vantage demo dataset. The values below
mirror the TypeScript seed data in ``src/data/provider.ts`` exactly, so
every language in this repository works from the same numbers.

Outputs
-------
``data/seed.json``
    One JSON document with every collection (KPIs, revenue series,
    projects, cohorts, funnel, work items, cycles, members, invites,
    activity log, workspace settings, subscription). Read by the Go
    API server (``server/``) and the Rust CLI (``cli/``) as their data
    source.
``db/seed.sql``
    ``INSERT`` statements for the PostgreSQL schema in
    ``db/schema.sql``. Load ``schema.sql`` first, then this file, to
    stand up the demo dataset in a real database.

Usage
-----
Generate both files (writes are deterministic: same input, same bytes)::

    python3 scripts/seed.py --out data/seed.json --sql db/seed.sql

Validate the generated files without writing anything::

    python3 scripts/seed.py --check

Every number in the dataset is checked for internal consistency
before anything is written: the funnel's final stage must equal the
"Active workspaces" KPI (1,284), cohort month-1 retention must average
about 98% (matching the 2.1% monthly churn KPI), and every work item
referenced by a cycle must exist.

Requires Python 3.11+ (standard library only).
"""

from __future__ import annotations

import argparse
import json
import sys
from dataclasses import asdict, dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_JSON = ROOT / "data" / "seed.json"
DEFAULT_SQL = ROOT / "db" / "seed.sql"


# ---------------------------------------------------------------------------
# Dataset (mirrors src/data/provider.ts)
# ---------------------------------------------------------------------------

@dataclass
class Kpi:
    id: str
    label: str
    value: str
    delta: str
    delta_direction: str
    hint: str


KPIS: list[Kpi] = [
    Kpi("mrr", "Monthly recurring revenue", "$48,290", "+12.4%", "up",
        "Up 12.4 percent versus last month"),
    Kpi("active-users", "Active workspaces", "1,284", "+8.1%", "up",
        "Up 8.1 percent versus last month"),
    Kpi("churn", "Monthly churn rate", "2.1%", "-0.4 pts", "down",
        "Down 0.4 points versus last month; lower is better"),
    Kpi("ai-tasks", "AI tasks completed", "9,412", "+31.7%", "up",
        "Up 31.7 percent versus last month"),
]


@dataclass
class RevenuePoint:
    id: str
    month: str
    revenue: int


REVENUE: list[RevenuePoint] = [
    RevenuePoint("r1", "Jan", 28400),
    RevenuePoint("r2", "Feb", 30100),
    RevenuePoint("r3", "Mar", 29750),
    RevenuePoint("r4", "Apr", 32400),
    RevenuePoint("r5", "May", 31800),
    RevenuePoint("r6", "Jun", 35200),
    RevenuePoint("r7", "Jul", 37900),
    RevenuePoint("r8", "Aug", 36800),
    RevenuePoint("r9", "Sep", 40100),
    RevenuePoint("r10", "Oct", 43500),
    RevenuePoint("r11", "Nov", 46200),
    RevenuePoint("r12", "Dec", 48290),
]


@dataclass
class Project:
    id: str
    name: str
    owner: str
    status: str  # active | paused | completed
    progress: int  # 0-100
    health: str  # on-track | at-risk | blocked


PROJECTS: list[Project] = [
    Project("p1", "Northwind onboarding revamp", "A. Haddad", "active", 72, "on-track"),
    Project("p2", "Acme billing migration", "S. Moreau", "active", 45, "at-risk"),
    Project("p3", "Helios AI assistant rollout", "J. Okafor", "active", 88, "on-track"),
    Project("p4", "Beacon mobile app launch", "L. Fontaine", "paused", 30, "blocked"),
]


@dataclass
class Cohort:
    id: str
    cohort: str  # signup month, e.g. "Jan"
    customers: int
    retained: list[int]  # retained[i] = customers still subscribed i months after signup


COHORTS: list[Cohort] = [
    Cohort("c1", "Jan", 120, [120, 118, 115, 113, 111, 109]),
    Cohort("c2", "Feb", 140, [140, 137, 134, 132, 130]),
    Cohort("c3", "Mar", 165, [165, 162, 158, 155]),
    Cohort("c4", "Apr", 150, [150, 147, 144]),
    Cohort("c5", "May", 180, [180, 176]),
    Cohort("c6", "Jun", 210, [210]),
]


@dataclass
class FunnelStage:
    id: str
    stage: str
    count: int


FUNNEL: list[FunnelStage] = [
    FunnelStage("f1", "Signed up", 4820),
    FunnelStage("f2", "Started trial", 2940),
    FunnelStage("f3", "Paid", 1284),
]


@dataclass
class WorkItem:
    id: str
    title: str
    project_id: str
    project: str  # project name, denormalised for display
    status: str  # todo | doing | done
    assignee: str
    priority: str  # low | medium | high
    due_date: str  # ISO date YYYY-MM-DD
    completed_date: str | None = None  # set only when done


WORK_ITEMS: list[WorkItem] = [
    # Northwind onboarding revamp (p1)
    WorkItem("w1", "Map the current onboarding flow", "p1",
             "Northwind onboarding revamp", "done", "A. Haddad", "high",
             "2026-12-02", "2026-12-01"),
    WorkItem("w2", "Draft the new welcome email sequence", "p1",
             "Northwind onboarding revamp", "doing", "S. Moreau", "medium",
             "2026-12-09"),
    WorkItem("w3", "Prototype the guided setup checklist", "p1",
             "Northwind onboarding revamp", "todo", "J. Okafor", "high",
             "2026-12-16"),
    # Acme billing migration (p2)
    WorkItem("w4", "Audit legacy invoices for mismatched totals", "p2",
             "Acme billing migration", "done", "S. Moreau", "high",
             "2026-12-03", "2026-12-03"),
    WorkItem("w5", "Migrate proration rules to the new engine", "p2",
             "Acme billing migration", "doing", "L. Fontaine", "high",
             "2026-12-11"),
    WorkItem("w6", "Write the billing cutover runbook", "p2",
             "Acme billing migration", "todo", "A. Haddad", "medium",
             "2026-12-18"),
    # Helios AI assistant rollout (p3)
    WorkItem("w7", "Ship the grounded-answer citations UI", "p3",
             "Helios AI assistant rollout", "done", "J. Okafor", "medium",
             "2026-12-01", "2026-11-30"),
    WorkItem("w8", "Add saved prompts to the AI workspace", "p3",
             "Helios AI assistant rollout", "doing", "J. Okafor", "medium",
             "2026-12-10"),
    WorkItem("w9", "Measure answer grounding rate for the week", "p3",
             "Helios AI assistant rollout", "todo", "S. Moreau", "low",
             "2026-12-17"),
    # Beacon mobile app launch (p4)
    WorkItem("w10", "Fix the launch-blocking login crash", "p4",
             "Beacon mobile app launch", "doing", "L. Fontaine", "high",
             "2026-12-08"),
    WorkItem("w11", "Prepare the app-store screenshots", "p4",
             "Beacon mobile app launch", "todo", "A. Haddad", "medium",
             "2026-12-15"),
    WorkItem("w12", "Draft the launch announcement post", "p4",
             "Beacon mobile app launch", "todo", "L. Fontaine", "low",
             "2026-12-19"),
]


@dataclass
class Cycle:
    id: str
    name: str
    start_date: str  # ISO dates, inclusive on both ends
    end_date: str
    work_item_ids: list[str] = field(default_factory=list)


CYCLES: list[Cycle] = [
    Cycle("cy1", "Cycle 7 — December launch push",
          "2026-12-01", "2026-12-14",
          ["w1", "w2", "w3", "w4", "w5", "w7", "w8", "w10"]),
    Cycle("cy2", "Cycle 8 — Cutover and polish",
          "2026-12-15", "2026-12-28",
          ["w6", "w9", "w11", "w12"]),
    Cycle("cy3", "Cycle 9 — Planning (empty)",
          "2026-12-29", "2027-01-11", []),
]


@dataclass
class Member:
    id: str
    name: str
    email: str
    role: str  # admin | member | viewer
    status: str  # active | invited
    joined_date: str  # ISO date; for an invited member, the invite date


MEMBERS: list[Member] = [
    Member("m1", "Ali Berrehail", "admin@vantage.demo", "admin", "active", "2026-01-15"),
    Member("m2", "Sara Moreau", "member@vantage.demo", "member", "active", "2026-02-03"),
    Member("m3", "Jon Okafor", "viewer@vantage.demo", "viewer", "active", "2026-03-10"),
    Member("m4", "Lena Fontaine", "lena@vantage.demo", "member", "active", "2026-04-22"),
    Member("m5", "Marco Reyes", "marco@vantage.demo", "member", "active", "2026-06-08"),
    Member("m6", "Priya Nair", "priya@vantage.demo", "viewer", "active", "2026-09-14"),
    Member("m7", "Tom Becker", "tom@vantage.demo", "member", "invited", "2026-11-30"),
]


@dataclass
class Invite:
    id: str
    email: str
    role: str  # admin | member | viewer
    status: str  # pending | accepted
    sent_date: str  # ISO date


INVITES: list[Invite] = [
    Invite("i1", "nina@vantage.demo", "member", "pending", "2026-12-01"),
    Invite("i2", "omar@vantage.demo", "viewer", "pending", "2026-12-02"),
    Invite("i3", "priya@vantage.demo", "viewer", "accepted", "2026-09-14"),
]


@dataclass
class ActivityLogEntry:
    id: str
    actor: str
    action: str  # verb phrase that reads after the actor, e.g. "invited"
    target: str
    timestamp: str  # ISO 8601 UTC


ACTIVITY_LOG: list[ActivityLogEntry] = [
    ActivityLogEntry("a1", "Ali Berrehail", "invited", "Priya Nair", "2026-09-14T09:12:00Z"),
    ActivityLogEntry("a2", "Ali Berrehail", "changed the role of",
                     "Sara Moreau from viewer to member", "2026-10-05T14:30:00Z"),
    ActivityLogEntry("a3", "Ali Berrehail", "invited", "Tom Becker", "2026-11-30T11:05:00Z"),
    ActivityLogEntry("a4", "Ali Berrehail", "invited", "nina@vantage.demo", "2026-12-01T10:20:00Z"),
    ActivityLogEntry("a5", "Ali Berrehail", "invited", "omar@vantage.demo", "2026-12-02T15:44:00Z"),
]


@dataclass
class WorkspaceSettings:
    id: str
    workspace_name: str
    default_currency: str  # ISO 4217, one of SUPPORTED_CURRENCIES
    timezone: str  # IANA id, one of SUPPORTED_TIMEZONES


SUPPORTED_CURRENCIES = ("USD", "EUR", "GBP")
SUPPORTED_TIMEZONES = (
    "UTC",
    "America/New_York",
    "America/Los_Angeles",
    "Europe/London",
    "Europe/Paris",
    "Asia/Tokyo",
    "Australia/Sydney",
)

# One row: the demo workspace belongs to Northwind, the customer
# behind the first demo project.
WORKSPACE_SETTINGS: list[WorkspaceSettings] = [
    WorkspaceSettings("ws1", "Northwind", "USD", "America/New_York"),
]


@dataclass
class Subscription:
    id: str
    plan_name: str  # one of PLANS
    price_monthly: int  # whole dollars per month
    seats_included: int
    workspaces_included: int
    renewal_date: str  # ISO date YYYY-MM-DD, in the future
    status: str  # active | past_due | cancelled | trialing


# The plan catalogue (mirrors src/settings/settings.ts). Growth is
# the seeded plan: its 10 seats cover the 6 active members and its
# 3 workspaces cover the single demo workspace.
PLANS: dict[str, tuple[int, int, int]] = {
    # name: (price_monthly, seats_included, workspaces_included)
    "Starter": (19, 3, 1),
    "Growth": (49, 10, 3),
    "Scale": (99, 25, 10),
}

# Billing is a stub: no real payment is processed and no card is
# stored. The renewal date is in the future relative to the December
# 2026 demo data.
SUBSCRIPTIONS: list[Subscription] = [
    Subscription("sub1", "Growth", 49, 10, 3, "2027-01-15", "active"),
]


# ---------------------------------------------------------------------------
# Serialisation
# ---------------------------------------------------------------------------

def build_dataset() -> dict:
    """Return the whole demo dataset as plain JSON-ready data."""
    return {
        "kpis": [asdict(k) for k in KPIS],
        "revenue": [asdict(r) for r in REVENUE],
        "projects": [asdict(p) for p in PROJECTS],
        "cohorts": [asdict(c) for c in COHORTS],
        "funnel": [asdict(f) for f in FUNNEL],
        "work_items": [asdict(w) for w in WORK_ITEMS],
        "cycles": [asdict(c) for c in CYCLES],
        "members": [asdict(m) for m in MEMBERS],
        "invites": [asdict(i) for i in INVITES],
        "activity_log": [asdict(a) for a in ACTIVITY_LOG],
        "workspace_settings": [asdict(s) for s in WORKSPACE_SETTINGS],
        "subscription": [asdict(s) for s in SUBSCRIPTIONS],
    }


def _sql_literal(value: object) -> str:
    """Render a Python value as a PostgreSQL literal."""
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, int):
        return str(value)
    if isinstance(value, list):
        inner = ", ".join(_sql_literal(v) for v in value)
        return f"ARRAY[{inner}]"
    escaped = str(value).replace("'", "''")
    return f"'{escaped}'"


def build_seed_sql() -> str:
    """Render INSERT statements for ``db/schema.sql`` from the dataset.

    The order respects foreign keys: projects before work items, work
    items before cycles, and the cycle/item link table last. Every
    statement is idempotent (``ON CONFLICT ... DO NOTHING``), so the
    file can be re-run safely.
    """
    lines = [
        "-- Vantage demo seed data.",
        "-- Generated by scripts/seed.py — do not edit by hand.",
        "-- Load db/schema.sql first, then this file.",
        "",
    ]
    tables: list[tuple[str, list[str], list[dict]]] = [
        ("kpis", ["id", "label", "value", "delta", "delta_direction", "hint"],
         [asdict(k) for k in KPIS]),
        ("revenue", ["id", "month", "revenue", "position"],
         [{**asdict(r), "position": i + 1} for i, r in enumerate(REVENUE)]),
        ("projects", ["id", "name", "owner", "status", "progress", "health"],
         [asdict(p) for p in PROJECTS]),
        ("cohorts", ["id", "cohort", "customers", "retained"],
         [asdict(c) for c in COHORTS]),
        ("funnel_stages", ["id", "stage", "count", "position"],
         [{**asdict(f), "position": i + 1} for i, f in enumerate(FUNNEL)]),
        ("work_items",
         ["id", "title", "project_id", "project", "status", "assignee",
          "priority", "due_date", "completed_date"],
         [asdict(w) for w in WORK_ITEMS]),
        ("members", ["id", "name", "email", "role", "status", "joined_date"],
         [asdict(m) for m in MEMBERS]),
        ("invites", ["id", "email", "role", "status", "sent_date"],
         [asdict(i) for i in INVITES]),
        ("activity_log", ["id", "actor", "action", "target", "timestamp"],
         [asdict(a) for a in ACTIVITY_LOG]),
        ("workspace_settings", ["id", "workspace_name", "default_currency", "timezone"],
         [asdict(s) for s in WORKSPACE_SETTINGS]),
        ("subscriptions",
         ["id", "plan_name", "price_monthly", "seats_included",
          "workspaces_included", "renewal_date", "status"],
         [asdict(s) for s in SUBSCRIPTIONS]),
    ]
    for table, columns, rows in tables:
        lines.append(f"-- {table} ({len(rows)} rows)")
        for row in rows:
            values = ", ".join(_sql_literal(row[c]) for c in columns)
            lines.append(
                f"INSERT INTO {table} ({', '.join(columns)}) "
                f"VALUES ({values}) ON CONFLICT (id) DO NOTHING;"
            )
        lines.append("")
    lines.append("-- cycles (link table populated after work_items)")
    for cycle in CYCLES:
        row = asdict(cycle)
        values = ", ".join(
            _sql_literal(row[c]) for c in ("id", "name", "start_date", "end_date")
        )
        lines.append(
            "INSERT INTO cycles (id, name, start_date, end_date) "
            f"VALUES ({values}) ON CONFLICT (id) DO NOTHING;"
        )
        for item_id in cycle.work_item_ids:
            lines.append(
                "INSERT INTO cycle_work_items (cycle_id, work_item_id) "
                f"VALUES ('{cycle.id}', '{item_id}') "
                "ON CONFLICT (cycle_id, work_item_id) DO NOTHING;"
            )
    lines.append("")
    return "\n".join(lines)


# ---------------------------------------------------------------------------
# Consistency checks
# ---------------------------------------------------------------------------

def check_consistency() -> list[str]:
    """Return a list of problems found in the dataset (empty = clean).

    These are the same invariants the TypeScript app relies on:
    the funnel's final stage must match the "Active workspaces" KPI,
    cohort month-1 retention must average about 98% (the 2.1% churn
    KPI), and every cycle reference must resolve.
    """
    problems: list[str] = []

    active = next((k for k in KPIS if k.id == "active-users"), None)
    if active is None:
        problems.append("missing 'active-users' KPI")
    elif FUNNEL[-1].count != int(active.value.replace(",", "")):
        problems.append(
            f"funnel final stage ({FUNNEL[-1].count}) does not match "
            f"Active workspaces KPI ({active.value})"
        )

    month1 = [
        round(c.retained[1] / c.customers * 100, 1)
        for c in COHORTS if len(c.retained) > 1
    ]
    if month1:
        average = round(sum(month1) / len(month1), 1)
        if not 96.0 <= average <= 99.5:
            problems.append(f"average month-1 retention {average}% is outside 96-99.5%")

    known_items = {w.id for w in WORK_ITEMS}
    for cycle in CYCLES:
        for item_id in cycle.work_item_ids:
            if item_id not in known_items:
                problems.append(f"cycle {cycle.id} references unknown work item {item_id}")

    project_ids = {p.id for p in PROJECTS}
    for item in WORK_ITEMS:
        if item.project_id not in project_ids:
            problems.append(f"work item {item.id} references unknown project {item.project_id}")
        if item.status == "done" and item.completed_date is None:
            problems.append(f"done work item {item.id} has no completed_date")
        if item.status != "done" and item.completed_date is not None:
            problems.append(f"work item {item.id} is not done but has a completed_date")

    for cohort in COHORTS:
        if cohort.retained and cohort.retained[0] != cohort.customers:
            problems.append(f"cohort {cohort.id} retained[0] != customers")
        if any(r > cohort.customers for r in cohort.retained):
            problems.append(f"cohort {cohort.id} has retained > customers")

    for settings in WORKSPACE_SETTINGS:
        name = settings.workspace_name.strip()
        if not name:
            problems.append(f"workspace settings {settings.id} has a blank name")
        if len(name) > 80:
            problems.append(f"workspace settings {settings.id} name is over 80 characters")
        if settings.default_currency not in SUPPORTED_CURRENCIES:
            problems.append(
                f"workspace settings {settings.id} currency "
                f"{settings.default_currency} is not supported"
            )
        if settings.timezone not in SUPPORTED_TIMEZONES:
            problems.append(
                f"workspace settings {settings.id} time zone "
                f"{settings.timezone} is not supported"
            )

    active_members = sum(1 for m in MEMBERS if m.status == "active")
    for sub in SUBSCRIPTIONS:
        plan = PLANS.get(sub.plan_name)
        if plan is None:
            problems.append(f"subscription {sub.id} plan {sub.plan_name} is unknown")
            continue
        price, seats, workspaces = plan
        if (sub.price_monthly, sub.seats_included, sub.workspaces_included) != plan:
            problems.append(
                f"subscription {sub.id} does not match the {sub.plan_name} plan "
                f"(${price}/mo, {seats} seats, {workspaces} workspaces)"
            )
        if sub.price_monthly < 0:
            problems.append(f"subscription {sub.id} has a negative price")
        if sub.seats_included < active_members:
            problems.append(
                f"subscription {sub.id} covers {sub.seats_included} seats "
                f"but {active_members} members are active"
            )
        # The demo data is set in December 2026; the renewal must be
        # in the future relative to it.
        if sub.renewal_date <= "2026-12-31":
            problems.append(
                f"subscription {sub.id} renewal {sub.renewal_date} is not in the future"
            )
        if sub.status not in ("active", "past_due", "cancelled", "trialing"):
            problems.append(f"subscription {sub.id} status {sub.status} is unknown")

    return problems


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------

def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Generate the Vantage demo dataset (JSON + SQL seed).")
    parser.add_argument("--out", type=Path, default=DEFAULT_JSON,
                        help="JSON output path (default: data/seed.json)")
    parser.add_argument("--sql", type=Path, default=DEFAULT_SQL,
                        help="SQL seed output path (default: db/seed.sql)")
    parser.add_argument("--check", action="store_true",
                        help="validate the dataset and exit without writing")
    args = parser.parse_args(argv)

    problems = check_consistency()
    if problems:
        for problem in problems:
            print(f"error: {problem}", file=sys.stderr)
        return 1

    if args.check:
        print("dataset is consistent")
        return 0

    dataset = build_dataset()
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(dataset, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )
    args.sql.parent.mkdir(parents=True, exist_ok=True)
    args.sql.write_text(build_seed_sql(), encoding="utf-8")
    counts = {key: len(value) for key, value in dataset.items()}
    summary = ", ".join(f"{key}={n}" for key, n in counts.items())
    print(f"wrote {args.out} ({summary})")
    print(f"wrote {args.sql}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
