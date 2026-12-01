"""Financial and attribution regression checks against the shipped simulation output."""
from __future__ import annotations

import csv
import json
import unittest

from run import ROOT, annual_trips, ci95, members


class StudyTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.config = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))
        cls.result = json.loads((ROOT / "results/summary.json").read_text(encoding="utf-8"))

    def test_price_and_volume_reconstruction(self):
        p = self.config["prices"]
        volume = annual_trips(self.config["site"])
        for s in self.result["scenarios"]:
            self.assertEqual(len(s["rows"]), 16)
            for r in s["rows"]:
                self.assertAlmostEqual(r["equivalent_shifts"] * s["trips"], volume, places=5)
                gross = p["realized_share"] * (r["annual_urgent_saved"] * p["urgent_rub"]
                         - r["annual_scheduled_added"] * p["scheduled_rub"]) / 1e6
                recurring = sum(p["annual_fee_rub"][m] for m in members(r["mask"])) / 1e6
                initial = sum(p["initial_cost_rub"][m] for m in members(r["mask"])) / 1e6
                scale = r["equivalent_shifts"] / 1e6
                before = s["rows"][0]
                overtime = (before["overtime_min"]-r["overtime_min"]) * scale * p["crew_overtime_rate_rub_per_h"]/60
                late = (before["late_trips"]-r["late_trips"]) * scale * p["otif_penalty_rub"]
                tender = (volume * p["eligible_freight_share"] * p["tender_compression_pct"]/100
                          * p["avg_trip_freight_rub"]/1e6
                          if r["mask"] & 1 and s["trips"] >= p["tender_min_trips_per_shift"] else 0)
                self.assertAlmostEqual(r["annual_overtime_m"], overtime, places=7)
                self.assertAlmostEqual(r["annual_otif_m"], late, places=7)
                self.assertAlmostEqual(r["annual_tender_m"], tender, places=7)
                gross += r["annual_hours_m"] + overtime + late + tender
                self.assertAlmostEqual(gross, r["gross_m"], places=7)
                self.assertAlmostEqual(gross-recurring, r["net_m"], places=7)
                self.assertAlmostEqual(gross-recurring-tender, r["hard_cash_net_m"], places=7)
                self.assertAlmostEqual(gross-recurring-initial, r["year1_m"], places=7)

    def test_incremental_contract_and_shapley_conservation(self):
        for s in self.result["scenarios"]:
            c, a = s["contrasts"], s["attribution"]
            for name in ("gross_m", "net_m", "year1_m"):
                self.assertAlmostEqual(c["full"][name]-c["noGeo"][name], c["geo"][name], places=7)
                self.assertAlmostEqual(c["recommended"][name]-c["recommendedNoGeo"][name],
                                       c["recommendedGeo"][name], places=7)
            self.assertAlmostEqual(sum(x["shapley_m"] for x in a), c["full"]["gross_m"], places=7)
            self.assertAlmostEqual(sum(x["shapley_net_m"] for x in a), c["full"]["net_m"], places=7)
            self.assertAlmostEqual(sum(x["shapley_wait_min_per_trip"] for x in a),
                                   c["full"]["wait_saving_min"], places=7)
            self.assertAlmostEqual(a[-1]["leave_out_m"], c["geo"]["gross_m"], places=7)

    def test_zero_effect_controls_and_costs(self):
        for ctrl in self.result["controls"]:
            self.assertEqual(ctrl["identical_shifts"], self.config["replications"])
            self.assertEqual(ctrl["geo_gross_m"], 0)
        for row in self.result["sensitivity"]:
            if row["price"] == "unpaid":
                self.assertEqual(row["annual_urgent_m"], 0)
                self.assertEqual(row["annual_scheduled_m"], 0)
                other = row["annual_overtime_m"]+row["annual_otif_m"]+row["annual_hours_m"]+row["annual_tender_m"]
                self.assertAlmostEqual(row["gross_m"], other, places=7)
        self.assertEqual(ci95([0.0]*40), [0, 0])

    def test_visible_examples_match_exported_rows(self):
        self.assertEqual(self.result["example"], self.result["examples"][self.result["exampleScenario"]])
        with (ROOT / "results/example_trips.csv").open(encoding="utf-8-sig", newline="") as stream:
            data = list(csv.DictReader(stream))
        for s in self.result["scenarios"]:
            visible = self.result["examples"][s["id"]]["variants"]
            for mask, ex in visible.items():
                rows = [r for r in data if r["scenario"] == s["id"] and r["mask"] == mask]
                self.assertEqual(len(rows), s["trips"])
                self.assertEqual([r["trip"] for r in rows], [r["trip"] for r in ex["timeline"]])
                self.assertAlmostEqual(sum(float(r["wait_min"]) for r in rows), ex["wait_min"], places=5)
                self.assertEqual(sum(r["urgent"] == "True" for r in rows), ex["urgent_calls"])
                self.assertEqual(sum(r["scheduled"] == "True" for r in rows), ex["scheduled_calls"])
                for r in rows:
                    self.assertLessEqual(max(float(r["arrival_min"]),float(r["ready_min"])),
                                         float(r["start_min"]))


if __name__ == "__main__":
    unittest.main()
