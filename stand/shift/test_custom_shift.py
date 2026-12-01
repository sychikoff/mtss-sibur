import json
import unittest
from pathlib import Path

from custom_shift import FIELDS, InvalidField, calculate
from engine import DEFAULTS


class CustomShiftTests(unittest.TestCase):
    def test_published_first_shift_preserved_and_all_masks_present(self):
        baseline = json.loads((Path(__file__).parent / "results/summary.json").read_text(encoding="utf-8"))
        for scenario in baseline["scenarios"]:
            with self.subTest(scenario=scenario["id"]):
                result = calculate({"values":{"trips":scenario["trips"], "replications":2}})
                example = result["examples"]["custom"]
                self.assertEqual(example["variants"], baseline["examples"][scenario["id"]]["variants"])
                self.assertEqual(len(result["scenarios"][0]["rows"]),16)

    def test_unique_load_and_changed_gate_and_money(self):
        inputs = {"trips":17, "replications":4, "annual_trips":1700, "opening_hour":14, "engine.shift_minutes":240,
                  "engine.loading_range_min":[17,17], "engine.paper_check_range_min":[5,5],
                  "engine.digital_check_range_min":[1,1],"prices.annual_fee_rub.geo":400_000,
                  "detention.market.free_min":0,"detention.market.rate":4000}
        result = calculate({"values":inputs})
        example = result["examples"]["custom"]
        rows = example["variants"]["15"]["timeline"]
        self.assertEqual(len(rows),17)
        self.assertEqual(set((row["loading_min"],row["check_min"]) for row in rows),{(17,1)})
        self.assertEqual({row["check_min"] for row in example["variants"]["0"]["timeline"]},{5})
        self.assertEqual(example["openingHour"],14)
        self.assertEqual(example["shiftMinutes"],240)
        self.assertEqual(result["scenarios"][0]["rows"][15]["equivalent_shifts"],100)
        self.assertEqual(result["scenarios"][0]["contrasts"]["geo"]["running_cost_m"],0.4)
        self.assertNotIn("source",result["detention"]["profiles"]["market"])
        self.assertGreater(result["detention"]["scenarios"]["custom"]["full"]["profiles"]["market"]["before_m"],0)
        self.assertEqual(result,calculate({"values":inputs}))

    def test_mutually_exclusive_annual_bases(self):
        common = {"trips":1,"replications":2,"site.tons":1740,"site.road_share":0.5,
                  "site.gate_share":0.8,"site.tons_per_truck":10}
        for external, expected in [(None,69.6),(351,351),(0,0)]:
            with self.subTest(external=external):
                study = calculate({"values":{**common,"annual_trips":external}})
                self.assertAlmostEqual(study["tariffs"]["annualTrips"],expected)

    def test_engine_inputs_have_controls_and_zero_coverage_is_a_paired_control(self):
        self.assertEqual(set(DEFAULTS)-{"trips_per_shift"},{p[7:] for p in FIELDS if p.startswith("engine.")})
        study = calculate({"values":{"trips":9,"replications":3,"engine.geo_coverage":0}})
        example = study["examples"]["custom"]["variants"]
        self.assertEqual(example["7"],example["15"])
        self.assertEqual(study["scenarios"][0]["contrasts"]["geo"]["gross_m"],0)

    def test_reject_invalid_workloads_and_cost_parameters(self):
        for values in [
                {"trips":True}, {"trips":1.5}, {"trips":0}, {"trips":1000,"replications":100},
                {"replications":1}, {"engine.loading_range_min":[5,2]},
                {"engine.paper_check_range_min":[-1,2]}, {"site.tons_per_truck":0},
                {"prices.realized_share":1.5}, {"engine.warehouse_variant":"other"},
                {"engine.slot_period_weights":[0,0]}, {"prices.eligible_freight_share":1.01},
                {"detention.market.billing_step_min":0}, {"detention.claim_share":float("nan")},
                {"detention.perm.exclude_closed":"true"}, {"folder":"/tmp"}]:
            with self.subTest(values=values),self.assertRaises(InvalidField):
                calculate({"values":values})

    def test_retired_hour_prices_do_not_change_cash_and_zero_tender_has_no_upside(self):
        options = {"trips":32, "replications":2, "prices.tender_compression_pct":0}
        control = calculate({"values":options})
        legacy = calculate({"values":{**options, "detention.resource.capture":1,
                                      "detention.resource.rate_mid":100000}})
        self.assertEqual(legacy, control)
        for row in control["scenarios"][0]["rows"]:
            self.assertEqual(row["net_m"], row["hard_cash_net_m"])
            self.assertEqual(row["annual_tender_m"], 0)


if __name__ == "__main__":
    unittest.main()
