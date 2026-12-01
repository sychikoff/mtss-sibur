import itertools
import unittest
from dataclasses import replace

try:
    from . import engine
except ImportError:
    import engine


class SharedGateTests(unittest.TestCase):
    def example(self, label, slot, arrival, duration=12, **params):
        blank = engine.make_shift(1, {"trips_per_shift": 1})[0]
        fields = dict(trip=label, slot=slot, regular_arrival=arrival, ready=0,
                      release=-35, ready_base=0, ready_digital=0, manual_lag=0,
                      digital_lag=0, physical_load=duration, paper_check=0,
                      digital_check=0, base_eta=arrival, geo_eta=arrival,
                      callback_eta=arrival, slot_flexible=True, sensitive=False)
        return replace(blank, **{**fields, **params})

    def test_exact_backlog_billing_and_draining(self):
        orders = [self.example("A", 0, 0), self.example("B", 2, 0), self.example("C", 4, 1)]
        cfg = {"shift_minutes": 30, "free_wait_min": 15}
        result = engine.simulate(orders, [], cfg, timeline=True)
        rows = result["timeline"]
        self.assertEqual([r["start_min"] for r in rows], [0, 12, 24])
        self.assertEqual([r["wait_min"] for r in rows], [0, 12, 23])
        self.assertEqual(result["max_queue"], 2)
        self.assertEqual(result["overtime_min"], 6)
        self.assertEqual(result["idle_min"], 0)
        self.assertAlmostEqual(result["billable_hours"], (7 + 17) / 60)

    def test_protected_slot_can_be_reassigned_by_consent(self):
        orders = [self.example("A", 0, 25), self.example("B", 4, 0)]
        base = engine.simulate(orders, [], timeline=True)["timeline"]
        movable = engine.simulate(orders, ["slot"], timeline=True)["timeline"]
        self.assertEqual(base[0]["trip"], "B")
        self.assertEqual(base[0]["start_min"], engine.DEFAULTS["slot_grace_min"])
        self.assertEqual(movable[0]["trip"], "B")
        self.assertEqual(movable[0]["start_min"], 0)
        locked = [replace(orders[0], slot_flexible=False), orders[1]]
        self.assertEqual(engine.simulate(locked, ["slot"], timeline=True)["timeline"], base)

    def test_a_poor_forecast_can_make_a_paid_replacement_worse(self):
        # A booking on ETA is binding even if the original would have reached the gate first.
        r = self.example("A", 50, 95, base_eta=120, geo_eta=120, sensitive=True,
                         planned_available=True, scheduled_eta=52, scheduled_arrival=103)
        row, = engine.simulate([r], ["reserve"], timeline=True)["timeline"]
        self.assertTrue(row["scheduled"])
        self.assertFalse(row["urgent"])
        self.assertEqual(row["arrival_min"], 103)
        self.assertEqual(row["regular_arrival_min"], 95)
        self.assertEqual(row["booking_min"], 15)

    def test_baseline_can_order_urgent_vehicle(self):
        r = self.example("A", 50, 130, sensitive=True, spot_available=True,
                         callback_eta=125, spot_eta=82, spot_arrival=85)
        result = engine.simulate([r], [], timeline=True)
        self.assertEqual(result["urgent_calls"], 1)
        self.assertEqual(result["trips"], 1)
        self.assertEqual(result["scheduled_calls"], 0)
        self.assertEqual(result["timeline"][0]["booking_min"], 60)
        self.assertEqual(result["timeline"][0]["arrival_min"], 85)

    def test_stale_update_books_real_replacement_and_prevents_late_departure(self):
        order = self.example("A", 50, 100, base_eta=50, geo_eta=84, geo_update=True,
                             sensitive=True, planned_available=True, scheduled_eta=53,
                             scheduled_arrival=54, spot_available=False)
        regular = engine.simulate([order], ["reserve"], timeline=True)
        informed = engine.simulate([order], ["reserve", "geo"], timeline=True)
        self.assertEqual((regular["late_trips"], regular["scheduled_calls"]), (1, 0))
        self.assertEqual((informed["late_trips"], informed["scheduled_calls"]), (0, 1))
        self.assertEqual(informed["timeline"][0]["booking_min"], 15)
        self.assertFalse(informed["timeline"][0]["late_departure"])
        unavailable = replace(order, planned_available=False)
        self.assertEqual(engine.simulate([unavailable], ["reserve", "geo"])["late_trips"], 1)

    def test_coverage_changes_information_only_and_is_nested(self):
        low = engine.make_shift(4, {"trips_per_shift": 100, "geo_coverage": .4})
        high = engine.make_shift(4, {"trips_per_shift": 100, "geo_coverage": .9})
        for a, b in zip(low, high):
            self.assertEqual(replace(a, geo_eta=b.geo_eta, geo_update=b.geo_update), b)
            if a.geo_update:
                self.assertTrue(b.geo_update)
        self.assertEqual(engine.simulate(low, ["reserve"]), engine.simulate(high, ["reserve"]))

    def test_no_extra_signal_no_change(self):
        for control in ("stale_probability", "geo_coverage"):
            for seed in range(10):
                cfg = {control: 0}
                inputs = engine.make_shift(seed, cfg)
                modes = ["warehouse", "reserve", "slot"]
                self.assertEqual(engine.simulate(inputs, modes, cfg, True),
                                 engine.simulate(inputs, modes + ["geo"], cfg, True))

    def test_wave_preserves_orders_and_skips_empty_periods(self):
        waves = {"slot_period_weights": [0, 1, 0, 3]}
        orders = engine.make_shift(42, waves)
        uniform = engine.make_shift(42)
        self.assertEqual(len(orders), len(uniform))
        self.assertEqual([o.receipt_id for o in orders], [o.receipt_id for o in uniform])
        self.assertEqual(sum(180 <= o.slot < 360 for o in orders), 8)
        self.assertEqual(sum(540 <= o.slot < 720 for o in orders), 24)

    def test_all_coalitions_respect_gate_and_order_conservation(self):
        cfg = {"trips_per_shift": 55}
        orders = engine.make_shift(161, cfg)
        for count in range(len(engine.MODULES) + 1):
            for mask in itertools.combinations(engine.MODULES, count):
                result = engine.simulate(orders, mask, cfg, timeline=True)
                rows = result["timeline"]
                self.assertEqual({r["trip"] for r in rows}, {o.trip for o in orders})
                self.assertEqual(len(rows), len(orders))
                self.assertTrue(all(b["start_min"] >= a["end_min"] for a, b in zip(rows, rows[1:])))
                self.assertTrue(all(r["start_min"] >= max(r["arrival_min"], r["release_notice_min"], 0)
                                    and r["release_notice_min"] >= r["ready_min"] for r in rows))
                self.assertTrue(all(r["urgent"] + r["scheduled"] <= 1 for r in rows))
                self.assertAlmostEqual(sum(r["check_min"] + r["loading_min"] for r in rows),
                                       sum(r["end_min"] - r["start_min"] for r in rows))


if __name__ == "__main__":
    unittest.main()
