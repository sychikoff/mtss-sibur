import csv
import io
import json
import unittest

if __package__:
    from .run import ROOT, as_files, load_config, simulate_schedule
else:
    from run import ROOT, as_files, load_config, simulate_schedule


class ResearchChecks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.files = as_files(load_config())
        cls.data = json.loads(cls.files["summary.json"])

    def test_published_results_match_new_run(self):
        for name, result in self.files.items():
            with self.subTest(name=name):
                self.assertEqual((ROOT / "results" / name).read_bytes(), result.encode())

    def test_archive_split_and_prediction_comparisons(self):
        forecast = self.data["experiment1"]
        self.assertEqual([1521, 766, 28],
                         [forecast["trainCount"], forecast["testCount"], forecast["unusedClockIds"]])
        self.assertLess(max(forecast["trainDays"]), min(forecast["testDays"]))
        self.assertEqual([3.44, 1.38, -0.62], [round(r["gainS"], 2) for r in forecast["rows"]])
        for row in forecast["rows"]:
            self.assertLess(row["ciS"][0], 0)
            self.assertGreater(row["ciS"][1], 0)
        ledger = list(csv.DictReader(io.StringIO(self.files["forecast_holdout.csv"])))
        self.assertEqual(766 * 3, len(ledger))
        self.assertEqual(766, len({r["receipt_id"] for r in ledger}))
        self.assertTrue(all(21 <= int(row["model_day"]) <= 30 for row in ledger))

    def test_shared_traffic_and_zero_controls(self):
        study = self.data["experiment2"]
        self.assertEqual((380, 30, 11400), (study["testPairs"], study["repeats"], study["comparisons"]))
        for row in study["rows"]:
            if not all(row[k] for k in ("staleRate", "onTimeRate", "permissionRate")):
                self.assertEqual([0, 0, 0],
                                 [row[k] for k in ("changedPct", "waitSavedS", "gateIdleSavedS")])
        main = next(r for r in study["rows"] if
                    [r[k] for k in ("staleRate", "onTimeRate", "permissionRate")] == study["mainScenario"])
        self.assertAlmostEqual(6.21022, main["waitSavedS"], places=5)
        self.assertAlmostEqual(4.88596, main["changedPct"], places=5)
        ledger = list(csv.DictReader(io.StringIO(self.files["dispatch_pairs.csv"])))
        self.assertEqual(11400, len({(r["transport_seed"], r["episode"]) for r in ledger}))

    def test_featured_comparison_and_physical_feasibility(self):
        shift = self.data["shift"]
        featured = shift["episodes"][self.data["featuredIndex"]]
        self.assertEqual((22, 74100, 41), (shift["day"], shift["transportSeed"], len(shift["episodes"])))
        self.assertEqual("D22-01", featured["id"])
        self.assertEqual([0, 1], [featured["modes"][m]["first"] for m in ("base", "geo")])
        self.assertEqual([419, 301], [round(featured["modes"][m]["meanWaitS"]) for m in ("base", "geo")])
        for event in shift["episodes"]:
            for mode in event["modes"].values():
                first = mode["first"]
                self.assertLessEqual(mode["endS"][first], mode["startS"][1-first])
                self.assertTrue(event["permitted"] or first == 0)
                for i, t in enumerate(event["trucks"]):
                    self.assertGreaterEqual(mode["startS"][i], max(t["arrivalActualS"], t["readyActualS"]))
                    self.assertAlmostEqual(720, mode["endS"][i] - mode["startS"][i])
                    self.assertAlmostEqual(mode["waitS"][i], mode["startS"][i] - t["arrivalActualS"])

    def test_decision_is_independent_of_future_facts(self):
        event = self.data["shift"]["episodes"][self.data["featuredIndex"]]
        trucks = [dict(t) for t in event["trucks"]]
        for t in trucks:
            t["arrivalActualS"], t["readyActualS"] = 2000, 3000
        outcome = simulate_schedule(trucks, True, "readyEstimateS", "etaGeoS", self.data["assumptions"])
        self.assertEqual(event["modes"]["geo"]["first"], outcome["first"])
        self.assertNotEqual(event["modes"]["geo"]["startS"], outcome["startS"])


if __name__ == "__main__":
    unittest.main()
