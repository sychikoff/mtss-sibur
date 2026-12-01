"""Single loading bay, one event clock, a physical holding queue and paired inputs.

All time values are minutes from 08:00. Except for the 12-hour operating window,
the archived P20 records, and explicitly reused prior model inputs, the values in
DEFAULTS are contest assumptions. No production transport data is used.
"""
import csv
import heapq
import math
import random
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path


MODULES = ("warehouse", "slot", "reserve", "geo")
DEFAULTS = {
    "shift_minutes": 720, "trips_per_shift": 32, "warehouse_variant": "v5",
    "slot_period_weights": [],
    "free_wait_min": 180, "billing_late_grace_min": 15,
    "stale_probability": 0.20, "geo_coverage": 0.90, "flex_probability": 0.70,
    "loading_range_min": [10, 14], "paper_check_range_min": [4, 8],
    "digital_check_range_min": [1, 3], "manual_release_lag_range_min": [3, 10],
    "digital_release_lag_range_min": [0.1, 0.5], "pack_lead_range_min": [8, 24],
    "cargo_clearance_range_min": [3, 12], "slot_grace_min": 12,
    "early_service_min": 12, "min_swap_gain_min": 2,
    "regular_offset_range_min": [-12, 12], "future_noise_range_min": [-8, 8],
    "major_delay_probability": 0.10, "major_delay_range_min": [40, 100],
    "road_shock_probability": 0.18, "road_shock_fraction": 0.25,
    "road_shock_range_min": [10, 35], "carrier_eta_error_range_min": [-7, 7],
    "geo_eta_error_range_min": [-2, 2], "callback_error_range_min": [-8, 8],
    "sensitive_probability": 0.55, "reserve_availability": 0.70,
    "spot_availability": 0.85, "reserve_lead_min": 35, "callback_delay_min": 10,
    "min_replacement_gain_min": 8, "rescue_threshold_min": 35,
    "scheduled_offset_range_min": [0, 12], "spot_lead_range_min": [16, 32],
    "backup_noise_range_min": [-5, 9], "departure_grace_min": 45,
    "late_arrival_grace_min": 15,
}


@lru_cache(maxsize=None)
def warehouse_records(variant):
    source = Path(__file__).resolve().parents[1] / "research/results/forecast_holdout.csv"
    with source.open(encoding="utf-8", newline="") as stream:
        rows = [(row["receipt_id"], float(row["actual_p20_s"]) / 60,
                 float(row["size_estimate_s"]) / 60, float(row["status_estimate_s"]) / 60)
                for row in csv.DictReader(stream) if row["variant"] == variant]
    if not rows:
        raise ValueError(f"No archived receipts for {variant}")
    return tuple(rows)


@dataclass(frozen=True)
class Trip:
    trip: str
    receipt_id: str
    slot: float
    release: float
    ready: float
    ready_base: float
    ready_digital: float
    manual_lag: float
    digital_lag: float
    regular_arrival: float
    base_eta: float
    geo_eta: float
    callback_eta: float
    slot_flexible: bool
    sensitive: bool
    planned_available: bool
    spot_available: bool
    scheduled_eta: float
    scheduled_arrival: float
    spot_eta: float
    spot_arrival: float
    physical_load: float
    paper_check: float
    digital_check: float
    geo_update: bool = False


def _validate(c):
    for k in ("stale_probability", "geo_coverage", "flex_probability", "major_delay_probability",
              "road_shock_probability", "road_shock_fraction", "sensitive_probability",
              "reserve_availability", "spot_availability"):
        if not 0 <= c[k] <= 1:
            raise ValueError(f"{k} must be in [0, 1]")
    if int(c["trips_per_shift"]) != c["trips_per_shift"] or c["trips_per_shift"] < 1:
        raise ValueError("trips_per_shift must be a positive integer")
    if c["shift_minutes"] <= 0 or c["free_wait_min"] < 0:
        raise ValueError("Invalid shift duration or allowance")
    weights = c["slot_period_weights"]
    if any(w < 0 for w in weights) or (weights and sum(weights) <= 0):
        raise ValueError("Window weights require non-negative values and positive total")


def _slot_grid(n, duration, weights):
    """Distribute planned windows across equal-duration periods; preserve total orders."""
    if not weights:
        return [i * (duration / n) for i in range(n)]
    width = duration / len(weights)
    mass = sum(weights)
    result = []
    period = 0
    before = 0.0
    for i in range(n):
        target = mass * i / n
        while period < len(weights) - 1 and before + weights[period] <= target:
            before += weights[period]
            period += 1
        result.append((period + (target - before) / weights[period]) * width)
    return result


def make_shift(seed, cfg=None):
    """Draw all exogenous vehicle and cargo outcomes once, before choosing modules."""
    c = {**DEFAULTS, **(cfg or {})}
    _validate(c)
    rng = random.Random(seed)
    def draw(key):
        return rng.uniform(*c[key])
    archive = warehouse_records(c["warehouse_variant"])
    duration = c["shift_minutes"]
    n = int(c["trips_per_shift"])
    slots = _slot_grid(n, duration, c["slot_period_weights"])
    shock_width = duration * c["road_shock_fraction"]
    shock_start = rng.uniform(0, duration - shock_width)
    shock = draw("road_shock_range_min") * (rng.random() < c["road_shock_probability"])
    records = []
    for i, slot in enumerate(slots):
        receipt, actual, base, digital = rng.choice(archive)
        release = slot - draw("pack_lead_range_min")
        # A sampled last-pallet P20 is only one conditional input to outbound readiness.
        # Outbound authorization is an additional physical constraint, identical in all modes.
        clearance = draw("cargo_clearance_range_min")
        expected_clearance = sum(c["cargo_clearance_range_min"]) / 2
        deviation = draw("regular_offset_range_min")
        major = rng.random() < c["major_delay_probability"]
        deviation += draw("major_delay_range_min") * major
        deviation += shock * (shock_start <= slot < shock_start + shock_width)
        actual_arrival = slot + deviation + draw("future_noise_range_min")
        stale = rng.random() < c["stale_probability"]
        covered = rng.random() < c["geo_coverage"]
        current_eta = slot + deviation + draw("carrier_eta_error_range_min")
        geo_eta = slot + deviation + draw("geo_eta_error_range_min")
        base_eta = slot if stale else current_eta
        callback_eta = slot + deviation + draw("callback_error_range_min")
        scheduled_eta = slot + draw("scheduled_offset_range_min")
        spot_eta = slot + c["callback_delay_min"] + draw("spot_lead_range_min")
        earliest = slot - c["reserve_lead_min"]
        records.append(Trip(
            f"T{i + 1:02d}", receipt, slot, release, release + actual + clearance,
            release + base + expected_clearance, release + digital + expected_clearance,
            draw("manual_release_lag_range_min"), draw("digital_release_lag_range_min"),
            actual_arrival, base_eta, geo_eta if stale and covered else base_eta,
            callback_eta, rng.random() < c["flex_probability"],
            rng.random() < c["sensitive_probability"], rng.random() < c["reserve_availability"],
            rng.random() < c["spot_availability"], scheduled_eta,
            max(earliest, scheduled_eta + draw("backup_noise_range_min")), spot_eta,
            max(slot + c["callback_delay_min"], spot_eta + draw("backup_noise_range_min")),
            draw("loading_range_min"), draw("paper_check_range_min"), draw("digital_check_range_min"),
            stale and covered))
    return tuple(records)


@dataclass
class Assignment:
    order: Trip
    arrival: float
    arrival_forecast: float
    acknowledged: float
    check: float
    state: str = "regular"
    booked: float | None = None
    released_window: bool = False


def _peak_queue(rows):
    events = []
    for row in rows:
        if row["start_min"] > row["arrival_min"]:
            events.extend(((row["arrival_min"], 1), (row["start_min"], -1)))
    size = peak = 0
    for _, delta in sorted(events):
        size += delta
        peak = max(size, peak)
    return peak


def simulate(shift, modules, cfg=None, timeline=False):
    """Run one gate until every accepted order finishes, even after 20:00.

    Service cannot start before actual arrival and positive warehouse confirmation.
    Resequencing requires mutually flexible bookings inside the original reservation
    grace. After its grace, a missing vehicle loses its priority in every scenario.
    """
    c = {**DEFAULTS, **(cfg or {})}
    active = set(modules)
    if not active <= set(MODULES):
        raise ValueError(f"Unknown modules: {active - set(MODULES)}")
    warehouse = "warehouse" in active
    reserve = "reserve" in active
    flex = "slot" in active
    pending = {}
    events = []
    def event(t, kind="wake", key=""):
        heapq.heappush(events, (t, kind, key))
    for order in shift:
        key = order.trip
        if key in pending:
            raise ValueError(f"Duplicate order: {key}")
        lag = order.digital_lag if warehouse else order.manual_lag
        assignment = Assignment(order, order.regular_arrival,
                                order.geo_eta if "geo" in active else order.base_eta,
                                order.ready + lag,
                                order.digital_check if warehouse else order.paper_check)
        pending[key] = assignment
        for t in (order.regular_arrival, assignment.acknowledged, order.release,
                  order.slot, order.slot - c["early_service_min"], order.slot + c["slot_grace_min"]):
            event(t)
        event(order.slot - c["reserve_lead_min"], "advance", key)
        event(order.slot + c["callback_delay_min"], "react", key)

    event(0)
    rows = []
    gate_free = 0.0
    estimated_free = 0.0
    estimated_load = sum(c["loading_range_min"]) / 2
    estimated_check = sum(c["digital_check_range_min"] if warehouse else c["paper_check_range_min"]) / 2
    norm_service = estimated_load + estimated_check
    occupied_inside_shift = 0.0
    while events and pending:
        now = events[0][0]
        batch = []
        while events and events[0][0] == now:
            batch.append(heapq.heappop(events))
        for _, kind, key in batch:
            if kind == "wake" or key not in pending:
                continue
            a = pending[key]
            o = a.order
            if a.state != "regular" or a.arrival <= now:
                continue
            if kind == "react":
                # The carrier callback updates even the baseline when its vehicle is missing.
                a.arrival_forecast = o.callback_eta
            # Any carrier forecast can trigger the same action. A fresh MTS signal may
            # change that forecast; it never overrides a protected appointment.
            if (kind == "advance" and o.slot_flexible
                    and a.arrival_forecast + norm_service > o.slot + c["departure_grace_min"]):
                a.released_window = True
            if not o.sensitive:
                continue
            if kind == "advance":
                if not reserve or not o.planned_available:
                    continue
                label, eta, actual = "scheduled", o.scheduled_eta, o.scheduled_arrival
            else:
                if not o.spot_available:
                    continue
                label, eta, actual = "urgent", o.spot_eta, o.spot_arrival
            ahead = sum(other.order.slot < o.slot and other.arrival <= now and
                        other.acknowledged <= now for other in pending.values())
            expected_gate = max(estimated_free, now, 0.0) + ahead * norm_service
            cargo_eta = o.slot if now < o.release else (o.ready_digital if warehouse else o.ready_base)
            expected_gate = max(expected_gate, cargo_eta)
            rescue_threshold = o.slot + c["rescue_threshold_min"]
            if kind == "advance":
                # Decide before the order's departure deadline. The gate service time
                # consumes part of the allowance; a reserve only helps if it can improve ETA.
                rescue_threshold = min(rescue_threshold, o.slot + c["departure_grace_min"] - norm_service)
            if (a.arrival_forecast < max(rescue_threshold, expected_gate)
                    or a.arrival_forecast - max(eta, expected_gate) < c["min_replacement_gain_min"]):
                continue
            # A confirmed binding substitute takes over the same order. No hindsight choice
            # of the faster actual arrival; even an unnecessary substitution incurs its fee.
            a.state, a.arrival_forecast, a.arrival, a.booked = label, eta, actual, now
            a.released_window = False
            event(actual)

        if now < gate_free or now < 0 or not pending:
            continue
        head = next(iter(pending.values()))  # slots in source order
        candidates = [a for a in pending.values() if a.arrival <= now and a.acknowledged <= now
                      and (now >= a.order.slot or
                           (a.order.slot_flexible and now >= a.order.slot - c["early_service_min"]))]
        if not candidates:
            continue
        first = candidates[0]
        if first is not head and now < head.order.slot + c["slot_grace_min"]:
            if not ((flex or head.released_window) and head.order.slot_flexible and first.order.slot_flexible):
                continue
            o = head.order
            warehouse_eta = o.slot if now < o.release else (o.ready_digital if warehouse else o.ready_base)
            yard_eta = now if head.arrival <= now else head.arrival_forecast
            if max(yard_eta, warehouse_eta) - now <= c["min_swap_gain_min"]:
                continue
        del pending[first.order.trip]
        o = first.order
        gate_free = now + first.check + o.physical_load
        estimated_free = now + norm_service
        event(gate_free)
        occupied_inside_shift += max(0, min(c["shift_minutes"], gate_free) - now)
        eligible = first.arrival <= o.slot + c["billing_late_grace_min"]
        dwell_basis = max(0, gate_free - max(first.arrival, o.slot))
        billed = max(0, dwell_basis - c["free_wait_min"]) / 60 if eligible else 0
        rows.append({
            "trip": o.trip, "receipt_id": o.receipt_id, "slot_min": o.slot,
            "arrival_min": first.arrival, "regular_arrival_min": o.regular_arrival,
            "ready_min": o.ready, "release_notice_min": first.acknowledged,
            "start_min": now, "end_min": gate_free, "wait_min": now - first.arrival,
            "check_min": first.check, "loading_min": o.physical_load,
            "urgent": first.state == "urgent", "scheduled": first.state == "scheduled",
            "booking_min": first.booked, "replacement_type": first.state,
            "automatic_check": warehouse, "reordered": first is not head,
            "geo_update_used": "geo" in active and o.geo_update,
            "window_released": first.released_window,
            "late_departure": gate_free > o.slot + c["departure_grace_min"],
            "billable_hours": billed, "dwell_min": gate_free - first.arrival,
        })
    if pending:
        raise RuntimeError(f"No event left to serve {list(pending)}")
    waits = sorted(r["wait_min"] for r in rows)
    n = len(rows)
    p = .95 * (n - 1)
    p95 = waits[int(p)] + (p % 1) * (waits[math.ceil(p)] - waits[int(p)])
    result = {
        "trips": n, "wait_min": sum(waits), "p95_wait_min": p95,
        "billable_hours": sum(r["billable_hours"] for r in rows),
        "urgent_calls": sum(r["urgent"] for r in rows),
        "scheduled_calls": sum(r["scheduled"] for r in rows),
        "late_trips": sum(r["end_min"] > r["slot_min"] + c["departure_grace_min"] for r in rows),
        "late_arrivals": sum(r["arrival_min"] > r["slot_min"] + c["late_arrival_grace_min"] for r in rows),
        "reordered": sum(r["reordered"] for r in rows),
        "overtime_min": max(0, gate_free - c["shift_minutes"]),
        "max_queue": _peak_queue(rows), "max_dwell_min": max(r["dwell_min"] for r in rows),
        "idle_min": c["shift_minutes"] - occupied_inside_shift,
    }
    if timeline:
        result["timeline"] = rows
    return result
