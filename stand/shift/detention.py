"""Per-vehicle domestic detention schedules in nominal rubles, before recovery.

The simulation clock starts at 08:00, opening time. This module returns the
alternative charges for one trip. The caller chooses one contract per trip.
"""
import math


DAY = 24 * 60


def _working_deadline(start, allowance, open_minutes):
    """Spend the contractual allowance only within daily opening hours."""
    if not 0 < open_minutes <= DAY:
        raise ValueError("open_minutes must be in (0, 1440]")
    if allowance == 0:
        return start
    day, minute = divmod(start, DAY)
    if minute >= open_minutes:
        day += 1
        minute = 0
    available = open_minutes - minute
    if allowance <= available:
        return day * DAY + minute + allowance
    remaining = allowance - available
    days_later = math.ceil(remaining / open_minutes)
    return (day + days_later) * DAY + remaining - (days_later - 1) * open_minutes


def _start(clock, arrival, slot, window_end):
    if clock == "arrival":
        return arrival
    if clock == "window_end":
        return max(window_end, arrival)
    if clock == "later_of_slot_and_arrival":
        return max(slot, arrival)
    raise ValueError("Unknown detention clock: " + str(clock))


def _units(overage, step, rounding):
    units = overage / step
    if rounding == "pro_rata":
        return units
    if rounding == "half_up":
        return math.floor(units + 0.5)
    if rounding == "ceil":
        return math.ceil(units)
    if rounding == "floor":
        return math.floor(units)
    raise ValueError("Unknown detention rounding: " + str(rounding))


def per_trip(arrival_min, slot_min, end_min, cfg):
    """Quote each profile for the same trip; no premiums or realization factors.

    The Perm general domestic profile starts on arrival. The dry chemistry
    provision (3 hours after the appointed window) belongs to Nizhnekamsk;
    its per-hour rate and its time allowance are configured separately.
    A time from the model substitutes for the matching document milestone.
    Additional dwell is for sensitivity only; it never enters the gate queue.
    """
    if end_min < arrival_min:
        raise ValueError("End of a trip cannot precede vehicle arrival")
    extra = cfg.get("unmodeled_min", 0)
    span = cfg.get("window_min", 0)
    if extra < 0 or span < 0:
        raise ValueError("Window width and additional dwell must be nonnegative")
    end = end_min + extra
    window_end = slot_min + span
    result = {}
    for name in ("perm", "nknh", "market"):
        profile = cfg[name]
        grace = profile.get("late_grace_min")
        allowed = profile["free_min"]
        rate = profile["rate"]
        if allowed < 0 or rate < 0:
            raise ValueError("Rate and allowance must be nonnegative")
        if grace is not None and arrival_min > window_end + grace:
            result[name] = 0.0
            continue
        if name == "perm":
            if profile.get("rule", "general") != "general":
                raise ValueError("The dry-chemistry exception belongs to Nizhnekamsk")
            start = arrival_min
        else:
            start = _start(profile["clock"], arrival_min, slot_min, window_end)
        if profile.get("exclude_closed", False):
            deadline = _working_deadline(start, allowed, profile["open_minutes"])
        else:
            deadline = start + allowed
        overage = max(0.0, end - deadline)
        if name == "perm":
            # A claim arises strictly beyond 24 hours in excess of the allowance.
            threshold = profile.get("extra_min", DAY)
            result[name] = rate * math.floor(overage / DAY) if overage > threshold else 0.0
        elif name == "nknh":
            cap = profile["order_price"] * profile["cap_share"]
            if cap < 0:
                raise ValueError("Order price cap must be nonnegative")
            # Apply the published half-hour threshold to the residual hour.
            result[name] = min(cap, rate * _units(overage, 60, "half_up"))
        else:
            step = profile["billing_step_min"]
            if step <= 0:
                raise ValueError("Billing step must be positive")
            # rate is rubles per hour; partial-hour tariff blocks retain this unit.
            result[name] = rate * step / 60 * _units(overage, step, profile["rounding"])
    return result
