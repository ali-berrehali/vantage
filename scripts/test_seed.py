"""Tests for the seed-data generator (scripts/seed.py).

Run with pytest or the standard library runner::

    python3 -m pytest scripts/test_seed.py
    python3 -m unittest scripts.test_seed -v
"""

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

import seed as seed_module  # noqa: E402


class TestDatasetShape(unittest.TestCase):
    def setUp(self):
        self.dataset = seed_module.build_dataset()

    def test_all_collections_present(self):
        expected = {
            "kpis", "revenue", "projects", "cohorts", "funnel",
            "work_items", "cycles", "members", "invites", "activity_log",
            "workspace_settings", "subscription",
        }
        self.assertEqual(set(self.dataset), expected)

    def test_collection_sizes_match_typescript_seed(self):
        self.assertEqual(len(self.dataset["kpis"]), 4)
        self.assertEqual(len(self.dataset["revenue"]), 12)
        self.assertEqual(len(self.dataset["projects"]), 4)
        self.assertEqual(len(self.dataset["cohorts"]), 6)
        self.assertEqual(len(self.dataset["funnel"]), 3)
        self.assertEqual(len(self.dataset["work_items"]), 12)
        self.assertEqual(len(self.dataset["cycles"]), 3)
        self.assertEqual(len(self.dataset["members"]), 7)
        self.assertEqual(len(self.dataset["invites"]), 3)
        self.assertEqual(len(self.dataset["activity_log"]), 5)
        self.assertEqual(len(self.dataset["workspace_settings"]), 1)
        self.assertEqual(len(self.dataset["subscription"]), 1)

    def test_settings_and_subscription_match_typescript_seed(self):
        settings = self.dataset["workspace_settings"][0]
        self.assertEqual(settings, {
            "id": "ws1",
            "workspace_name": "Northwind",
            "default_currency": "USD",
            "timezone": "America/New_York",
        })
        sub = self.dataset["subscription"][0]
        self.assertEqual(sub, {
            "id": "sub1",
            "plan_name": "Growth",
            "price_monthly": 49,
            "seats_included": 10,
            "workspaces_included": 3,
            "renewal_date": "2027-01-15",
            "status": "active",
        })

    def test_ids_are_unique_within_each_collection(self):
        for key, rows in self.dataset.items():
            ids = [row["id"] for row in rows]
            self.assertEqual(len(ids), len(set(ids)), f"duplicate id in {key}")

    def test_json_serialisation_round_trip(self):
        text = json.dumps(self.dataset, ensure_ascii=False)
        self.assertEqual(json.loads(text), self.dataset)

    def test_key_figures(self):
        kpis = {k["id"]: k for k in self.dataset["kpis"]}
        self.assertEqual(kpis["mrr"]["value"], "$48,290")
        self.assertEqual(kpis["churn"]["value"], "2.1%")
        revenue = self.dataset["revenue"]
        self.assertEqual(revenue[0]["revenue"], 28400)
        self.assertEqual(revenue[-1]["revenue"], 48290)
        self.assertEqual(sum(p["revenue"] for p in revenue), 440440)


class TestConsistency(unittest.TestCase):
    def test_dataset_is_consistent(self):
        self.assertEqual(seed_module.check_consistency(), [])

    def test_funnel_matches_active_workspaces_kpi(self):
        kpis = {k.id: k for k in seed_module.KPIS}
        active = int(kpis["active-users"].value.replace(",", ""))
        self.assertEqual(seed_module.FUNNEL[-1].count, active)

    def test_month1_retention_averages_about_98_percent(self):
        month1 = [
            c.retained[1] / c.customers * 100
            for c in seed_module.COHORTS if len(c.retained) > 1
        ]
        average = sum(month1) / len(month1)
        self.assertAlmostEqual(average, 98.0, delta=1.0)

    def test_every_cycle_reference_resolves(self):
        known = {w.id for w in seed_module.WORK_ITEMS}
        for cycle in seed_module.CYCLES:
            for item_id in cycle.work_item_ids:
                self.assertIn(item_id, known)

    def test_subscription_matches_its_plan_and_covers_active_members(self):
        sub = seed_module.SUBSCRIPTIONS[0]
        price, seats, workspaces = seed_module.PLANS[sub.plan_name]
        self.assertEqual(
            (sub.price_monthly, sub.seats_included, sub.workspaces_included),
            (price, seats, workspaces))
        active = sum(1 for m in seed_module.MEMBERS if m.status == "active")
        self.assertEqual(active, 6)
        self.assertGreaterEqual(sub.seats_included, active)
        self.assertGreater(sub.renewal_date, "2026-12-31")

    def test_subscription_with_unknown_plan_is_inconsistent(self):
        sub = seed_module.SUBSCRIPTIONS[0]
        original = sub.plan_name
        try:
            sub.plan_name = "Enterprise"
            problems = seed_module.check_consistency()
            self.assertTrue(
                any("unknown" in p and "Enterprise" in p for p in problems))
        finally:
            sub.plan_name = original

    def test_subscription_with_past_renewal_is_inconsistent(self):
        sub = seed_module.SUBSCRIPTIONS[0]
        original = sub.renewal_date
        try:
            sub.renewal_date = "2026-01-15"
            problems = seed_module.check_consistency()
            self.assertTrue(any("not in the future" in p for p in problems))
        finally:
            sub.renewal_date = original

    def test_settings_with_unsupported_currency_is_inconsistent(self):
        settings = seed_module.WORKSPACE_SETTINGS[0]
        original = settings.default_currency
        try:
            settings.default_currency = "DZD"
            problems = seed_module.check_consistency()
            self.assertTrue(any("not supported" in p for p in problems))
        finally:
            settings.default_currency = original


class TestSqlOutput(unittest.TestCase):
    def test_seed_sql_has_one_insert_per_row(self):
        sql = seed_module.build_seed_sql()
        inserts = [line for line in sql.splitlines()
                   if line.startswith("INSERT INTO")]
        # 4 kpis + 12 revenue + 4 projects + 6 cohorts + 3 funnel
        # + 12 work items + 7 members + 3 invites + 5 activity
        # + 1 workspace settings + 1 subscription
        # + 3 cycles + 12 cycle links = 73
        self.assertEqual(len(inserts), 73)

    def test_seed_sql_has_settings_and_subscription_inserts(self):
        sql = seed_module.build_seed_sql()
        settings = [line for line in sql.splitlines()
                    if line.startswith("INSERT INTO workspace_settings ")]
        self.assertEqual(len(settings), 1)
        self.assertIn("'Northwind'", settings[0])
        self.assertIn("'America/New_York'", settings[0])
        subs = [line for line in sql.splitlines()
                if line.startswith("INSERT INTO subscriptions ")]
        self.assertEqual(len(subs), 1)
        self.assertIn("'Growth'", subs[0])
        self.assertIn("'2027-01-15'", subs[0])

    def test_seed_sql_escapes_quotes(self):
        self.assertEqual(seed_module._sql_literal("it's"), "'it''s'")
        self.assertEqual(seed_module._sql_literal(None), "NULL")
        self.assertEqual(seed_module._sql_literal([1, 2]), "ARRAY[1, 2]")

    def test_seed_sql_is_idempotent(self):
        sql = seed_module.build_seed_sql()
        self.assertTrue(
            all("ON CONFLICT" in line for line in sql.splitlines()
                if line.startswith("INSERT INTO")))

    def test_seed_sql_covers_every_not_null_column(self):
        # revenue and funnel_stages carry a NOT NULL position column
        # (series/funnel order) in db/schema.sql; the generator must
        # supply it or the INSERTs would fail on a live database.
        sql = seed_module.build_seed_sql()
        revenue = [line for line in sql.splitlines()
                   if line.startswith("INSERT INTO revenue ")]
        self.assertEqual(len(revenue), 12)
        self.assertTrue(all("position" in line for line in revenue))
        funnel = [line for line in sql.splitlines()
                  if line.startswith("INSERT INTO funnel_stages ")]
        self.assertEqual(len(funnel), 3)
        self.assertTrue(all("position" in line for line in funnel))


class TestCli(unittest.TestCase):
    def test_check_mode_passes(self):
        result = subprocess.run(
            [sys.executable, str(Path(__file__).parent / "seed.py"), "--check"],
            capture_output=True, text=True, check=False,
        )
        self.assertEqual(result.returncode, 0)
        self.assertIn("dataset is consistent", result.stdout)

    def test_generation_is_deterministic(self):
        script = Path(__file__).parent / "seed.py"
        with tempfile.TemporaryDirectory() as tmp:
            first = Path(tmp) / "first.json"
            second = Path(tmp) / "second.json"
            sql = Path(tmp) / "seed.sql"
            for out in (first, second):
                result = subprocess.run(
                    [sys.executable, str(script), "--out", str(out),
                     "--sql", str(sql)],
                    capture_output=True, text=True, check=False,
                )
                self.assertEqual(result.returncode, 0, result.stderr)
            self.assertEqual(first.read_text(), second.read_text())


if __name__ == "__main__":
    unittest.main()
