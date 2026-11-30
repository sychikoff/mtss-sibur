import csv
import json
import statistics
import unittest
from pathlib import Path

from custom_shift import calculate
from run import ci95


ROOT = Path(__file__).parent


class NetworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.fixture = json.loads((ROOT / "network-case.json").read_text(encoding="utf-8"))
        with (ROOT / "results/replications.csv").open(encoding="utf-8-sig",newline="") as stream:
            cls.seeds = {}
            for record in csv.DictReader(stream):
                if record["scenario"]==cls.fixture["config"]["scenario"]:
                    cls.seeds.setdefault(int(record["seed"]),{})[int(record["mask"])] = record

    def test_native_costs_and_paired_confidence_from_raw_trip_totals(self):
        r = self.fixture["result"]
        fees = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))["prices"]
        for result in [*r["rows"],r["geo"]]:
            mask, before = result["mask"], result["before"]
            gross = []
            for seed in self.seeds.values():
                old, new = seed[before],seed[mask]
                hours = (float(old["wait_min"])-float(new["wait_min"]))/60
                cash = fees["realized_share"] * (
                    (int(old["urgent_calls"])-int(new["urgent_calls"]))*fees["urgent_rub"]
                    - (int(new["scheduled_calls"])-int(old["scheduled_calls"]))*fees["scheduled_rub"])
                gross.append((cash+hours*r["hourRate"]*r["capture"])*r["shiftsPerYear"]*r["posts"])
            self.assertAlmostEqual(result["grossRub"],statistics.mean(gross),places=5)
            for actual, expected in zip(result["netCI"],ci95(gross)):
                self.assertAlmostEqual(actual,expected-result["opexRub"],places=5)
        self.assertAlmostEqual(r["network"]["netRub"]-r["rows"][7]["netRub"],r["geo"]["netRub"])

    def test_thresholds_and_shared_initial_costs(self):
        r = self.fixture["result"]
        per,net,target = r["perPost"],r["network"],r["targetRub"]
        t = r["thresholds"]
        self.assertLess((t["posts"]-1)*per["netRub"],target)
        self.assertGreaterEqual(t["posts"]*per["netRub"],target)
        per_trip=net["grossRub"]/r["networkTrips"]
        self.assertLess((t["volumeTrips"]-1)*per_trip-net["opexRub"],target)
        self.assertGreaterEqual(t["volumeTrips"]*per_trip-net["opexRub"],target)
        self.assertAlmostEqual(net["fullHoursValueRub"]*t["capture"] + net["urgentRub"] + net["scheduledRub"]-net["opexRub"], target)
        self.assertEqual(net["year1Rub"],net["netRub"]-r["posts"]*per["capexRub"])
        self.assertLess(net["netCI"][0],target)
        self.assertGreater(net["netRub"],target)

    def test_overtime_uses_actual_last_departure_on_each_shift(self):
        r = self.fixture["result"]
        for key,mask in [("before",0),("after",15)]:
            times = [float(rep[mask]["overtime_min"]) for rep in self.seeds.values()]
            row = r["overtime"][key]
            self.assertEqual(row["shiftsLate"],sum(t>0 for t in times))
            self.assertAlmostEqual(row["meanMinutes"],statistics.mean(times))
            self.assertAlmostEqual(row["p95Minutes"],statistics.quantiles(times,n=100,method="inclusive")[94])
            self.assertEqual(row["maxMinutes"],max(times))
            self.assertLess(max(times), 12*60)

    def test_custom_run_supplies_actual_paired_inputs_for_all_sets(self):
        result = calculate({"values":{"trips":11,"replications":3,"engine.geo_coverage":0}})
        mom = result["networkMoments"]["custom"]
        self.assertEqual(mom["replications"],3)
        self.assertEqual(len(mom["byMask"]),16)
        self.assertEqual(set(mom["geo"].values()),{0})
