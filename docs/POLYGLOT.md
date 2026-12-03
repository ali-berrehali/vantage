# Polyglot — five languages, one dataset

Vantage is a TypeScript web app, and it is also a polyglot project:
the same workspace dataset is produced, served, computed, reported
on, and stored by five more languages, each doing a job the web app
cannot do alone. Every piece is real, tested, and used — nothing here
exists only to colour the language bar.

The single source of truth is `scripts/seed.py`. It holds the demo
dataset (the same values as `src/data/provider.ts`) and generates two
files the other languages consume:

| File | Consumers |
| ---- | --------- |
| `data/seed.json` | Go API server (`server/`), Rust CLI (`cli/`) |
| `db/seed.sql` | PostgreSQL, after `db/schema.sql` |

Regenerate both after any dataset change:

```bash
python3 scripts/seed.py            # writes data/seed.json + db/seed.sql
python3 scripts/seed.py --check    # validate only, write nothing
```

## Python — seed-data generator / ETL (`scripts/`)

`seed.py` (591 lines) holds the dataset as typed dataclasses, checks
it for internal consistency (funnel final stage == Active workspaces
KPI, month-1 retention averages ~98%, every cycle reference
resolves, done items carry a completion date, the subscription
matches its plan and covers the active members, its renewal date is
in the future, and the workspace settings use supported currency and
time-zone values), and emits the JSON and SQL above. `test_seed.py`
(21 tests) covers the dataset shape, the consistency rules, the SQL
output (including the NOT NULL `position` columns), determinism, and
the CLI.

```bash
python3 -m pytest scripts/test_seed.py   # 21 tests
python3 -m unittest scripts.test_seed -v # same suite, no pytest needed
```

## Go — API server (`server/`)

`server/` (690 lines + 449 test lines, standard library only) is the
reference backend the TypeScript `RestDataProvider` stub is waiting
for: it loads `data/seed.json`, validates it at startup, and serves
every collection as JSON, plus `/api/analytics` with the revenue
summary, funnel rates, and cohort retention pre-computed, and
`/api/settings` and `/api/billing` for the workspace settings and
the subscription. List endpoints support `?search=` and `?limit=`/
`?offset=`, mirroring the TypeScript `DataProvider` list options.

```bash
go test ./...                                  # 16 tests
go run . -data ../data/seed.json -addr :8080   # then curl localhost:8080/health
```

## Rust — CLI reports (`cli/`)

`cli/` (1,508 lines) is `vantage-cli`: it reads `data/seed.json`
and prints the same reports the web app builds in the AI workspace —
the weekly business summary and churn-risk summary as Markdown —
plus an analytics summary and record listings, and `settings show`
and `billing` for the workspace settings and the current plan. The
analytics math and the report builders mirror
`src/analytics/analytics.ts` and `src/ai/reports.ts` exactly,
including the rounding rules and the honest "no data" fallbacks, and
the weekly report carries the same Plan & billing section.

```bash
cargo test        # 20 tests
cargo clippy --all-targets   # 0 warnings
cargo fmt --check # formatted
cargo run --release -- --data ../data/seed.json analytics
cargo run --release -- --data ../data/seed.json report weekly
cargo run --release -- --data ../data/seed.json list work-items --status done
cargo run --release -- --data ../data/seed.json settings show
cargo run --release -- --data ../data/seed.json billing
```

## C++ — analytics library (`cpp/`)

`cpp/` (243 lines + 166 test lines, C++17, no dependencies) is a
static library with the same analytics computations — revenue
summary, cohort retention, funnel rates — so the numbers can be
embedded anywhere the TypeScript cannot run (native tooling, a
performance-critical service, or a WebAssembly module compiled from
this same source). The test suite asserts the same expected values
as the TypeScript tests in `src/test/analytics.test.tsx`, so the two
implementations are verified against each other.

Settings & billing were deliberately NOT added here: the slice is
CRUD plus display (a settings row, a subscription row, seat counts),
with no computation to mirror — the only arithmetic is a usage
ratio, a one-line division already covered by the TypeScript and
Rust implementations. Adding a token C++ file would be dead weight
on the language bar, against this project's rule that every piece
is real and used.

```bash
make test   # builds libvantage_analytics.a + test binary, runs it
make lib    # library only
```

## SQL — PostgreSQL schema (`db/`)

`db/schema.sql` (263 lines) is the full data model as PostgreSQL:
one table per collection, enum types mirroring the TypeScript union
types, foreign keys, CHECK constraints (progress 0–100, done items
carry a completion date, cohort `retained[0]` equals customers and
never exceeds it, workspace name 1–80 characters, currency and
time zone on the supported lists, plan name on the catalogue,
price/seats/workspaces non-negative), indexes for the queries the
app runs, and two views (`project_work_summary`, `funnel_rates`) the
app's Modules tab and analytics read. `db/seed.sql` (generated, 73
INSERTs) loads the demo dataset; both files parse cleanly (validated
with `pglast`) and were loaded end-to-end into PostgreSQL 16: all row
counts match, both views return the dashboard's numbers, and the
CHECK constraints reject bad rows.

```bash
psql "$DATABASE_URL" -f db/schema.sql
psql "$DATABASE_URL" -f db/seed.sql
```

## Language map

| Language | Folder | Role | Lines* |
| -------- | ------ | ---- | ------ |
| TypeScript | `src/` | Web app | — |
| Rust | `cli/` | CLI reports | 1,508 |
| Go | `server/` | API server | 1,139 |
| Python | `scripts/` | Seed generator / ETL | 818 |
| SQL | `db/` | PostgreSQL schema + seed | 363 |
| C++ | `cpp/` | Analytics library | 448 |

\* Source + tests; `db/seed.sql` and `data/seed.json` are generated
files, counted in their generator's language (Python).
