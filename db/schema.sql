-- ============================================================================
-- Vantage — PostgreSQL schema
-- ============================================================================
-- The full Vantage data model, matching the TypeScript record types in
-- src/data/demo.ts one table per collection. Load this file, then the
-- generated demo data in db/seed.sql:
--
--     psql "$DATABASE_URL" -f db/schema.sql
--     psql "$DATABASE_URL" -f db/seed.sql
--
-- Design notes:
--   * Enum types mirror the TypeScript union types exactly, so a value
--     the app cannot represent is rejected by the database too.
--   * Identifiers are the short stable ids from the demo dataset
--     (e.g. 'p1', 'w12'), not serials, so seed data and the app agree.
--   * Cohort retention is stored as a plain integer array where
--     retained[i] is the number of customers still subscribed i months
--     after signup; retained[0] always equals customers (enforced by
--     a CHECK constraint).
--   * All timestamps are timestamptz; the demo log stores UTC values.
-- ============================================================================

BEGIN;

-- Case-insensitive email columns need the citext extension.
CREATE EXTENSION IF NOT EXISTS citext;

-- Helper for the cohort retention check: every element of the array
-- must lie between lo and hi (inclusive). CHECK constraints cannot
-- contain subqueries, so the check is expressed through this function.
CREATE OR REPLACE FUNCTION int_array_within_bounds(
    arr integer[], lo integer, hi integer
) RETURNS boolean
LANGUAGE sql IMMUTABLE AS $$
    SELECT bool_and(v >= lo AND v <= hi) FROM unnest(arr) AS v;
$$;

-- ---------------------------------------------------------------------------
-- Enumerated types (mirror the TypeScript union types in src/data/demo.ts)
-- ---------------------------------------------------------------------------

CREATE TYPE kpi_delta_direction AS ENUM ('up', 'down');
CREATE TYPE project_status AS ENUM ('active', 'paused', 'completed');
CREATE TYPE project_health AS ENUM ('on-track', 'at-risk', 'blocked');
CREATE TYPE work_item_status AS ENUM ('todo', 'doing', 'done');
CREATE TYPE work_item_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE member_role AS ENUM ('admin', 'member', 'viewer');
CREATE TYPE member_status AS ENUM ('active', 'invited');
CREATE TYPE invite_status AS ENUM ('pending', 'accepted');
CREATE TYPE subscription_status AS ENUM ('active', 'past_due', 'cancelled', 'trialing');

-- ---------------------------------------------------------------------------
-- Dashboard: KPIs and revenue series
-- ---------------------------------------------------------------------------

CREATE TABLE kpis (
    id               text PRIMARY KEY,
    label            text NOT NULL,
    value            text NOT NULL,
    delta            text NOT NULL,
    delta_direction  kpi_delta_direction NOT NULL,
    hint             text NOT NULL
);

CREATE TABLE revenue (
    id       text PRIMARY KEY,
    month    text NOT NULL,
    revenue  integer NOT NULL CHECK (revenue >= 0),
    -- One point per calendar month, in series order.
    position integer NOT NULL UNIQUE CHECK (position >= 1)
);

-- ---------------------------------------------------------------------------
-- Projects, work items, cycles
-- ---------------------------------------------------------------------------

CREATE TABLE projects (
    id       text PRIMARY KEY,
    name     text NOT NULL,
    owner    text NOT NULL,
    status   project_status NOT NULL,
    progress integer NOT NULL CHECK (progress >= 0 AND progress <= 100),
    health   project_health NOT NULL
);

CREATE TABLE work_items (
    id             text PRIMARY KEY,
    title          text NOT NULL,
    project_id     text NOT NULL REFERENCES projects (id),
    -- Project name, denormalised for display (projects are the source
    -- of truth); kept in sync by the application.
    project        text NOT NULL,
    status         work_item_status NOT NULL,
    assignee       text NOT NULL,
    priority       work_item_priority NOT NULL,
    due_date       date NOT NULL,
    -- Set only when the item is done; the cycle burndown counts it.
    completed_date date,
    CHECK (status = 'done' AND completed_date IS NOT NULL
        OR status <> 'done' AND completed_date IS NULL),
    CHECK (completed_date IS NULL OR completed_date <= due_date + 30)
);

CREATE TABLE cycles (
    id         text PRIMARY KEY,
    name       text NOT NULL,
    start_date date NOT NULL,
    end_date   date NOT NULL,
    CHECK (end_date >= start_date)
);

-- Cycle scope: which work items a cycle counts in its burndown.
CREATE TABLE cycle_work_items (
    cycle_id     text NOT NULL REFERENCES cycles (id) ON DELETE CASCADE,
    work_item_id text NOT NULL REFERENCES work_items (id) ON DELETE CASCADE,
    PRIMARY KEY (cycle_id, work_item_id)
);

-- ---------------------------------------------------------------------------
-- Analytics: cohorts and funnel
-- ---------------------------------------------------------------------------

CREATE TABLE cohorts (
    id        text PRIMARY KEY,
    cohort    text NOT NULL UNIQUE,  -- signup month, e.g. 'Jan'
    customers integer NOT NULL CHECK (customers > 0),
    -- retained[i] = customers still subscribed i months after signup.
    retained  integer[] NOT NULL,
    CHECK (cardinality(retained) >= 1),
    CHECK (retained[1] = customers),
    CHECK (int_array_within_bounds(retained, 0, customers))
);

CREATE TABLE funnel_stages (
    id       text PRIMARY KEY,
    stage    text NOT NULL,
    count    integer NOT NULL CHECK (count >= 0),
    -- Stage order in the funnel (1 = first).
    position integer NOT NULL UNIQUE CHECK (position >= 1)
);

-- ---------------------------------------------------------------------------
-- Team: members, invites, activity log
-- ---------------------------------------------------------------------------

CREATE TABLE members (
    id          text PRIMARY KEY,
    name        text NOT NULL,
    email       citext NOT NULL UNIQUE,
    role        member_role NOT NULL,
    status      member_status NOT NULL,
    joined_date date NOT NULL
);

CREATE TABLE invites (
    id        text PRIMARY KEY,
    email     citext NOT NULL,
    role      member_role NOT NULL,
    status    invite_status NOT NULL,
    sent_date date NOT NULL
);

CREATE TABLE activity_log (
    id        text PRIMARY KEY,
    actor     text NOT NULL,
    action    text NOT NULL,  -- verb phrase, e.g. 'invited'
    target    text NOT NULL,  -- person or email the action targeted
    timestamp timestamptz NOT NULL
);

-- ---------------------------------------------------------------------------
-- Settings & billing: workspace settings and the subscription
-- ---------------------------------------------------------------------------

-- One row per workspace; the demo has exactly one (Northwind). The
-- currency and time-zone lists mirror SUPPORTED_CURRENCIES and
-- SUPPORTED_TIMEZONES in src/settings/settings.ts, and the name
-- length mirrors the 80-character form validation there.
CREATE TABLE workspace_settings (
    id               text PRIMARY KEY,
    workspace_name   text NOT NULL
        CHECK (char_length(workspace_name) >= 1 AND char_length(workspace_name) <= 80),
    default_currency text NOT NULL CHECK (default_currency IN ('USD', 'EUR', 'GBP')),
    timezone         text NOT NULL CHECK (timezone IN (
        'UTC', 'America/New_York', 'America/Los_Angeles', 'Europe/London',
        'Europe/Paris', 'Asia/Tokyo', 'Australia/Sydney'
    ))
);

-- The workspace subscription. Billing is a stub: no real payment is
-- processed and no card is stored, so there is no payment-method
-- table. price_monthly is whole dollars per month; the renewal date
-- is in the future relative to the December 2026 demo data.
CREATE TABLE subscriptions (
    id                  text PRIMARY KEY,
    plan_name           text NOT NULL CHECK (plan_name IN ('Starter', 'Growth', 'Scale')),
    price_monthly       integer NOT NULL CHECK (price_monthly >= 0),
    seats_included      integer NOT NULL CHECK (seats_included > 0),
    workspaces_included integer NOT NULL CHECK (workspaces_included > 0),
    renewal_date        date NOT NULL,
    status              subscription_status NOT NULL
);

-- ---------------------------------------------------------------------------
-- Indexes for the queries the app actually runs
-- ---------------------------------------------------------------------------

CREATE INDEX idx_work_items_project_id ON work_items (project_id);
CREATE INDEX idx_work_items_status ON work_items (status);
CREATE INDEX idx_work_items_due_date ON work_items (due_date);
CREATE INDEX idx_work_items_assignee ON work_items (assignee);
CREATE INDEX idx_cycle_work_items_item ON cycle_work_items (work_item_id);
CREATE INDEX idx_members_role ON members (role);
CREATE INDEX idx_members_status ON members (status);
CREATE INDEX idx_invites_status ON invites (status);
CREATE INDEX idx_invites_email ON invites (email);
CREATE INDEX idx_activity_log_timestamp ON activity_log (timestamp DESC);
CREATE INDEX idx_revenue_position ON revenue (position);
CREATE INDEX idx_funnel_position ON funnel_stages (position);

-- ---------------------------------------------------------------------------
-- Consistency views used by the app and the reports
-- ---------------------------------------------------------------------------

-- Per-project work-item roll-up (the Modules tab reads this).
CREATE VIEW project_work_summary AS
SELECT
    p.id AS project_id,
    p.name AS project_name,
    count(w.id) AS total_items,
    count(w.id) FILTER (WHERE w.status = 'done') AS done_items,
    count(w.id) FILTER (WHERE w.status = 'doing') AS doing_items,
    count(w.id) FILTER (WHERE w.status = 'todo') AS todo_items,
    CASE WHEN count(w.id) = 0 THEN 0
         ELSE round(
             count(w.id) FILTER (WHERE w.status = 'done')::numeric
             / count(w.id) * 100
         )::integer
    END AS done_pct
FROM projects p
LEFT JOIN work_items w ON w.project_id = p.id
GROUP BY p.id, p.name;

-- Funnel conversion rates, rounded to one decimal like the app.
CREATE VIEW funnel_rates AS
SELECT
    f.id,
    f.stage,
    f.count,
    f.position,
    CASE WHEN f.position = 1 THEN NULL
         ELSE round(
             f.count::numeric
             / lag(f.count) OVER (ORDER BY f.position) * 100, 1
         )
    END AS rate_from_previous,
    round(
        f.count::numeric
        / first_value(f.count) OVER (ORDER BY f.position) * 100, 1
    ) AS rate_overall
FROM funnel_stages f;

COMMIT;
