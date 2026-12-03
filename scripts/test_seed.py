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


class TestSqlOutput(unittest.TestCase):
    def test_seed_sql_has_one_insert_per_row(self):
        sql = seed_module.build_seed_sql()
        inserts = [line for line in sql.splitlines()
                   if line.startswith("INSERT INTO")]
        # 4 kpis + 12 revenue + 4 projects + 6 cohorts + 3 funnel
        # + 12 work items + 7 members + 3 invites + 5 activity
        # + 3 cycles + 12 cycle links = 71
        self.assertEqual(len(inserts), 71)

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
