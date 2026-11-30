import copy
import unittest

from detention import per_trip


class DetentionTests(unittest.TestCase):
    def setUp(self):
        self.cfg = {
            "window_min": 15, "unmodeled_min": 0,
            "perm": {"rule": "general", "free_min": 1440, "extra_min": 1440,
                     "rate": 4000, "exclude_closed": True, "open_minutes": 720,
                     "late_grace_min": 0},
            "nknh": {"free_min": 180, "clock": "window_end", "rate": 500,
                     "order_price": 12000, "cap_share": 0.1, "late_grace_min": 0},
            "market": {"free_min": 60, "clock": "later_of_slot_and_arrival", "rate": 1500,
                       "billing_step_min": 60, "rounding": "pro_rata", "late_grace_min": None},
        }

    def test_calendar_and_excess_threshold(self):
        # 24 open hours, starting on time at 08:00, expire at the end of day two.
        self.assertEqual(per_trip(0, 0, 2160 + 1440, self.cfg)["perm"], 0)
        self.assertEqual(per_trip(0, 0, 2160 + 1441, self.cfg)["perm"], 4000)
        self.assertEqual(per_trip(0, 0, 2160 + 2880, self.cfg)["perm"], 8000)
        self.assertEqual(per_trip(720, 720, 3600 + 1440, self.cfg)["perm"], 0)
        self.assertEqual(per_trip(720, 720, 3600 + 1441, self.cfg)["perm"], 4000)
        self.assertEqual(per_trip(16, 0, 2160 + 3000, self.cfg)["perm"], 0)

    def test_nknh_from_end_of_window_rounding_cap_and_lateness(self):
        for overage, expected in ((29.999, 0), (30, 500), (60, 500), (90, 1000), (150, 1200)):
            with self.subTest(overage=overage):
                self.assertEqual(per_trip(-20, 0, 15 + 180 + overage, self.cfg)["nknh"], expected)
        self.assertEqual(per_trip(16, 0, 15 + 180 + 200, self.cfg)["nknh"], 0)

    def test_market_rate_origin_eligibility_and_billing_unit(self):
        self.assertEqual(per_trip(-40, 0, 90, self.cfg)["market"], 750)
        self.assertEqual(per_trip(20, 0, 90, self.cfg)["market"], 250)
        self.cfg["market"].update(clock="arrival", billing_step_min=30, rounding="ceil")
        self.assertEqual(per_trip(-1, 0, 60, self.cfg)["market"], 750)
        self.cfg["market"]["late_grace_min"] = 0
        self.assertEqual(per_trip(16, 0, 180, self.cfg)["market"], 0)

    def test_compare_two_scenarios_on_same_trip_and_dwell_sensitivity(self):
        self.assertEqual(per_trip(1, 1, 50, self.cfg)["market"], 0)
        sensitivity = copy.deepcopy(self.cfg)
        sensitivity["unmodeled_min"] = 20
        base = per_trip(1, 1, 70, sensitivity)
        target = per_trip(1, 1, 50, sensitivity)
        self.assertEqual(base["market"] - target["market"], 500)
        self.assertEqual(base["perm"] - target["perm"], 0)
        self.assertEqual(self.cfg["unmodeled_min"], 0)


if __name__ == "__main__":
    unittest.main()
