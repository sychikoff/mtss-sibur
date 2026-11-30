"""Annualize paired gate results under mutually exclusive detention and capacity prices."""
from statistics import mean


PROFILES = ("perm", "nknh", "market")
ALL = 15
WITHOUT_GEO = 7


def _net_interval(samples, estimate, ci95):
    """Include the covariance of claim costs and substitution expenses within a shift."""
    low, high = ci95(samples)
    center = mean(samples)
    return [estimate + low - center, estimate + high - center]


def _comparison(reps, before, after, standard_net, annual, config, ci95):
    rules = config["detention"]
    resource = rules["resource"]
    share = rules["claim_share"]
    prices = config["prices"]
    hours, substitution = [], []
    before_cost = {profile: [] for profile in (*PROFILES, "market_extra")}
    after_cost = {profile: [] for profile in before_cost}
    for paired in reps:
        old, new = paired[before], paired[after]
        if old["trips"] != new["trips"] or old["trips"] <= 0:
            raise ValueError("Cost comparison requires the same positive number of orders.")
        shifts = annual / old["trips"]
        shifts_m = shifts / 1e6
        hours.append((old["wait_min"] - new["wait_min"]) * shifts / 60)
        substitution.append(
            prices["realized_share"] * shifts_m * (
                prices["urgent_rub"] * (old["urgent_calls"] - new["urgent_calls"])
                + prices["scheduled_rub"] * (old["scheduled_calls"] - new["scheduled_calls"])
            )
        )
        for profile in before_cost:
            field = "det_" + profile
            before_cost[profile].append(old[field] * shifts_m)
            after_cost[profile].append(new[field] * shifts_m)

    hours_mean = mean(hours)
    capacity = [h * resource["rate_mid"] * resource["capture"] / 1e6 for h in hours]
    per_profile = {}
    perm_delta = share * (mean(before_cost["perm"]) - mean(after_cost["perm"]))
    non_claim_net = standard_net - perm_delta
    for profile in before_cost:
        billed_before, billed_after = mean(before_cost[profile]), mean(after_cost[profile])
        delta = [share * (a - b) for a, b in zip(before_cost[profile], after_cost[profile])]
        saving = mean(delta)
        net = non_claim_net + saving
        per_profile[profile] = {
            "billed_before_m": billed_before, "billed_after_m": billed_after,
            "before_m": share * billed_before, "after_m": share * billed_after,
            "saving_m": saving, "saving_ci": ci95(delta), "net_m": net,
            "net_ci": _net_interval([a + b for a,b in zip(substitution, delta)], net, ci95),
        }
    capacity_net = non_claim_net + mean(capacity)
    return {
        "before": before, "after": after, "hours": hours_mean, "hours_ci": ci95(hours),
        "capacity_low_m": hours_mean * resource["rate_low"] / 1e6,
        "capacity_mid_m": hours_mean * resource["rate_mid"] / 1e6,
        "capacity_high_m": hours_mean * resource["rate_high"] / 1e6,
        "capacity_captured_m": mean(capacity), "capacity_captured_ci": ci95(capacity),
        "net_capacity_m": capacity_net,
        "net_capacity_ci": _net_interval([a + b for a,b in zip(substitution, capacity)], capacity_net, ci95),
        "profiles": per_profile,
    }


def attach_market(out, csvs, config, sid, reps):
    """Append one loading scenario; reuse the study's paired Student intervals and fees."""
    if __package__:
        from .run import ci95
    else:
        from run import ci95

    rules = config["detention"]
    resource = rules["resource"]
    if not (0 <= rules["claim_share"] <= 1 and 0 <= resource["capture"] <= 1
            and 0 <= resource["rate_low"] <= resource["rate_mid"] <= resource["rate_high"]):
        raise ValueError("Invalid share of realized expenses or capacity rate range.")
    annual = out["tariffs"]["annualTrips"]
    study = out.setdefault("detention", {
        "profiles": {key: rules[key] for key in PROFILES},
        "resource": resource, "annualTrips": annual, "claim_share": rules["claim_share"],
        "market_extra_min": rules["market_extra_min"], "scenarios": {},
    })
    scenario = out["scenarios"][-1]
    if scenario["id"] != sid:
        raise ValueError("The operation must follow the matching primary cost calculation.")
    by_mask = {}
    for row in scenario["rows"]:
        mask = row["mask"]
        by_mask[str(mask)] = _comparison(reps, 0, mask, row["net_m"], annual, config, ci95)
    geo = _comparison(reps, WITHOUT_GEO, ALL, scenario["contrasts"]["geo"]["net_m"],
                      annual, config, ci95)
    study["scenarios"][sid] = {
        "byMask": by_mask, "full": by_mask[str(ALL)], "noGeo": by_mask[str(WITHOUT_GEO)], "geo": geo,
    }
    for comp in [*by_mask.values(), geo]:
        for key, costs in comp["profiles"].items():
            csvs["detention"].append({
                "scenario": sid, "before": comp["before"], "after": comp["after"],
                "profile": key, "claim_share": rules["claim_share"],
                "additional_minutes": rules["market_extra_min"] if key == "market_extra" else 0,
                "hours": comp["hours"], "hours_ci": comp["hours_ci"],
                **costs, "resource_capture": resource["capture"],
                **{k: v for k, v in comp.items() if k.startswith(("capacity_", "net_capacity"))},
            })
