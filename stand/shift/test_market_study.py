import json
import unittest
from pathlib import Path

from detention import per_trip
from engine import MODULES, make_shift, simulate
from market_study import attach_market


class MarketStudyTest(unittest.TestCase):
    def setUp(self):
        # Two shifts, 100 eligible trips/year, ten trips/day. The price of
        # one hour and all fees are deliberately artificial for hand checking.
        self.cfg = {
            "prices": {"urgent_rub": 1000, "scheduled_rub": 200, "realized_share": 0.5},
            "detention": {
                "claim_share": 0.5, "market_extra_min": 60,
                "perm": {"label": "Perm"}, "nknh": {"label": "NKNH"}, "market": {"label": "Market"},
                "resource": {"rate_low": 100, "rate_mid": 200, "rate_high": 300, "capture": 0.25},
            },
        }
        self.reps = []
        for i in range(2):
            rep = {}
            for mask in range(16):
                treatment = 2 if mask == 15 else 1 if mask == 7 else 0
                rep[mask] = {
                    "trips": 10, "wait_min": 300 - treatment*60*(i+1),
                    "urgent_calls": 2 - treatment*(i == 0), "scheduled_calls": treatment,
                    "det_perm": 100 - treatment*20, "det_nknh": 200 + treatment*10,
                    "det_market": 500 - treatment*(50 + 10*i), "det_market_extra": 1000 - treatment*100,
                }
            self.reps.append(rep)
        # Existing net values include the Perm claim. They need not be positive.
        self.out = {
            "tariffs": {"annualTrips": 100},
            "scenarios": [{"id": "test", "rows": [
                {"mask": m, "net_m": 0.002 if m == 7 else 0.004 if m == 15 else 0}
                for m in range(16)], "contrasts": {"geo": {"net_m": 0.002}}}],
        }

    def run_market(self):
        out_csv = {"detention": []}
        attach_market(self.out, out_csv, self.cfg, "test", self.reps)
        return self.out["detention"]["scenarios"]["test"], out_csv["detention"]

    def test_contract_substitution_and_conservation(self):
        sc, ledger = self.run_market()
        self.assertEqual(len(sc["byMask"]), 16)
        self.assertEqual(len(ledger), 17*4)
        model = sc["full"]
        self.assertAlmostEqual(model["profiles"]["perm"]["net_m"], 0.004)
        market = model["profiles"]["market"]
        self.assertAlmostEqual(market["billed_before_m"], 500*10/1e6)
        self.assertAlmostEqual(market["before_m"], 500*10*0.5/1e6)
        self.assertAlmostEqual(market["saving_m"], ((100+120)/2)*10*0.5/1e6)
        self.assertAlmostEqual(market["net_m"], 0.004 + (110-40)*10*0.5/1e6)
        for k in ("perm", "nknh", "market", "market_extra"):
            self.assertAlmostEqual(sc["noGeo"]["profiles"][k]["net_m"] + sc["geo"]["profiles"][k]["net_m"],
                                   sc["full"]["profiles"][k]["net_m"])
        self.assertLess(model["profiles"]["nknh"]["saving_m"], 0)
        self.assertEqual(sc["byMask"]["0"]["profiles"]["market"]["saving_ci"], [0,0])
        self.assertLess(market["saving_ci"][0], market["saving_ci"][1])

    def test_captured_capacity_substitutes_for_claim(self):
        sc, unused = self.run_market()
        full = sc["full"]
        self.assertAlmostEqual(full["hours"], 30)
        self.assertAlmostEqual(full["capacity_mid_m"], 30*200/1e6)
        self.assertAlmostEqual(full["capacity_captured_m"], 30*200*0.25/1e6)
        self.assertAlmostEqual(full["net_capacity_m"], 0.004 - 40*10*0.5/1e6 + 30*200*0.25/1e6)
        self.cfg["detention"]["resource"]["capture"] = 0
        sc, unused = self.run_market()
        self.assertEqual(sc["full"]["capacity_captured_m"], 0)
        self.assertGreater(sc["full"]["capacity_mid_m"], 0)

    def test_zero_claim_share_and_invalid_inputs(self):
        self.cfg["detention"]["claim_share"] = 0
        sc, unused = self.run_market()
        market = sc["full"]["profiles"]["market"]
        self.assertGreater(market["billed_before_m"], 0)
        self.assertEqual(market["saving_m"], 0)
        self.assertEqual(market["net_m"], 0.004)
        self.cfg["detention"]["resource"]["capture"] = 1.5
        with self.assertRaises(ValueError):
            self.run_market()

    def test_published_t02_switches_below_market_allowance(self):
        config = json.loads(Path(__file__).with_name("config.json").read_text(encoding="utf-8"))
        site = next(s for s in config["scenarios"] if s["id"] == "site")
        cfg = {**config["engine_overrides"], "trips_per_shift": site["trips"]}
        day = make_shift(771208, cfg)
        without_geo = tuple(m for m in MODULES if m != "geo")
        for modules, dwell, wait, market_charge in (
            ((), 122.07, 103.32, 85.26),
            (without_geo, 114.58, 99.17, 0.00),
            (MODULES, 114.58, 99.17, 0.00),
        ):
            with self.subTest(modules=modules):
                timeline = simulate(day, modules, cfg, timeline=True)["timeline"]
                truck = next(row for row in timeline if row["trip"] == "T02")
                claims = per_trip(truck["arrival_min"], truck["slot_min"], truck["end_min"],
                                  config["detention"])
                self.assertEqual(round(truck["dwell_min"], 2), dwell)
                self.assertEqual(round(truck["wait_min"], 2), wait)
                self.assertEqual(round(claims["market"], 2), market_charge)
                self.assertEqual(claims["perm"], 0)


if __name__ == "__main__":
    unittest.main()
