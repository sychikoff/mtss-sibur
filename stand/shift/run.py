"""Reproduce the continuous gate study. Uses only Python's standard library."""
from __future__ import annotations

import argparse
import csv
import io
import json
import math
import statistics as st
import tempfile
from dataclasses import replace
from pathlib import Path

from engine import DEFAULTS, MODULES, make_shift, simulate
from detention import per_trip
from market_study import attach_market

ROOT = Path(__file__).resolve().parent
LABELS = {
    "warehouse": "Подтверждение готовности груза",
    "slot": "Диспетчеризация окон",
    "reserve": "Ранняя заявка на резерв",
    "geo": "Дополнительный геосигнал МТС",
}
ALL = (1 << len(MODULES)) - 1
MASKS = range(ALL + 1)
KEYS = ("trips", "wait_min", "p95_wait_min", "billable_hours", "urgent_calls",
        "scheduled_calls", "late_trips", "max_queue", "overtime_min", "max_dwell_min",
        "idle_min", "late_arrivals", "reordered")


def members(mask):
    return [name for i, name in enumerate(MODULES) if mask & (1 << i)]


def annual_trips(site):
    return site["tons"] * site["road_share"] * site["gate_share"] / site["tons_per_truck"]


def ci95(vals):
    # Student critical value via the Cornish-Fisher expansion through order df^-3.
    # At our sample size the approximation is accurate beyond displayed precision.
    df = len(vals) - 1
    z = 1.959963984540054
    critical = (z + (z**3 + z)/(4*df) + (5*z**5 + 16*z**3 + 3*z)/(96*df**2)
                + (3*z**7 + 19*z**5 + 17*z**3 - 15*z)/(384*df**3))
    center = st.mean(vals)
    radius = critical * st.stdev(vals) / math.sqrt(len(vals))
    return [center - radius, center + radius]


def fee(mask, prices, kind="annual_fee_rub"):
    return sum(prices[kind][name] for name in members(mask))


def tender_credit(mask, trips, prices):
    """Tender pricing concerns only eligible base freight, independently of late fees."""
    if mask & 1 and trips >= prices["tender_min_trips_per_shift"]:
        return (trips * prices["avg_trip_freight_rub"] * prices["tender_compression_pct"] / 100
                * prices["eligible_freight_share"])
    return 0.0


def shift_cost(row, mask, prices):
    """Variable cost per serviced shift. The customer's operating costs have separate payees."""
    return (prices["realized_share"] * (prices["urgent_rub"] * row["urgent_calls"]
                                        + prices["scheduled_rub"] * row["scheduled_calls"])
            + prices["claim_share"] * row["det_perm"]
            + prices["crew_overtime_rate_rub_per_h"] * row["overtime_min"] / 60
            + prices["otif_penalty_rub"] * row["late_trips"]
            - tender_credit(mask, row["trips"], prices))


def contrast(reps, before, after, annual, prices):
    """Monetize paired physical deltas on the same simulated shift."""
    shifts = annual / reps[0][before]["trips"]
    share = prices["realized_share"]
    unit_urgent = prices["urgent_rub"]
    unit_scheduled = prices["scheduled_rub"]
    fee_delta = fee(after, prices) - fee(before, prices)
    capex_delta = fee(after, prices, "initial_cost_rub") - fee(before, prices, "initial_cost_rub")
    gross = []
    urgent = []
    scheduled = []
    detention = []
    overtime = []
    late = []
    waits = []
    for paired in reps:
        old, new = paired[before], paired[after]
        urgent.append(old["urgent_calls"] - new["urgent_calls"])
        scheduled.append(new["scheduled_calls"] - old["scheduled_calls"])
        detention.append((old["det_perm"] - new["det_perm"]) * prices["claim_share"])
        waits.append((old["wait_min"] - new["wait_min"]) / old["trips"])
        overtime.append((old["overtime_min"] - new["overtime_min"]) / 60)
        late.append(old["late_trips"] - new["late_trips"])
        cash = shift_cost(old, before, prices) - shift_cost(new, after, prices)
        gross.append(cash * shifts / 1e6)
    gross_lo, gross_hi = ci95(gross)
    gross_m = st.mean(gross)
    net = gross_m - fee_delta / 1e6
    urgent_saved = st.mean(urgent) * shifts
    scheduled_added = st.mean(scheduled) * shifts
    yearly_detention = st.mean(detention) * shifts
    net_before_share = unit_urgent * urgent_saved - unit_scheduled * scheduled_added
    annual_ot = st.mean(overtime) * shifts * prices["crew_overtime_rate_rub_per_h"]
    annual_otif = st.mean(late) * shifts * prices["otif_penalty_rub"]
    trip_count = reps[0][before]["trips"]
    annual_tender = (tender_credit(after, trip_count, prices) - tender_credit(before, trip_count, prices)) * shifts
    other_gains = yearly_detention + annual_ot + annual_otif + annual_tender
    return {
        "before": before, "after": after, "annual_trips": annual, "equivalent_shifts": shifts,
        "gross_m": gross_m, "gross_ci": [gross_lo, gross_hi], "net_m": net,
        "net_ci": [gross_lo - fee_delta / 1e6, gross_hi - fee_delta / 1e6],
        "running_cost_m": fee_delta / 1e6, "initial_cost_m": capex_delta / 1e6,
        "year1_m": net - capex_delta / 1e6,
        "annual_hours_m": yearly_detention / 1e6,
        "annual_overtime_m": annual_ot / 1e6, "annual_otif_m": annual_otif / 1e6,
        "annual_tender_m": annual_tender / 1e6, "hard_cash_net_m": net - annual_tender / 1e6,
        "annual_urgent_m": urgent_saved * unit_urgent * share / 1e6,
        "annual_scheduled_m": -scheduled_added * unit_scheduled * share / 1e6,
        "annual_urgent_saved": urgent_saved, "annual_scheduled_added": scheduled_added,
        "wait_saving_min": st.mean(waits), "urgent_saving": st.mean(urgent),
        "scheduled_change": st.mean(scheduled),
        "break_even_recurring_fee_rub": gross_m * 1e6,
        "break_even_urgent_rub": (fee_delta + scheduled_added * unit_scheduled * share - other_gains) /
                                  (urgent_saved * share) if urgent_saved * share > 0 else None,
        "break_even_realized_share": (fee_delta - other_gains) / net_before_share if net_before_share > 0 else None,
    }


def allocate(reps, annual, prices):
    """Per-shift Shapley and marginal effects; Shapley sums exactly to total gross."""
    n = len(MODULES)
    scale = annual / reps[0][0]["trips"] / 1e6
    by_id = []
    for i, name in enumerate(MODULES):
        bit = 1 << i
        shapley = []
        leaves = []
        time_saved = []
        deadlines_saved = []
        weights = [(mask, 1/(n * math.comb(n-1, mask.bit_count())))
                   for mask in MASKS if not mask & bit]
        for rep in reps:
            costs = {mask: scale * shift_cost(row, mask, prices)
                     for mask, row in rep.items()}
            shapley.append(sum((costs[mask] - costs[mask | bit])*w for mask, w in weights))
            leaves.append(costs[ALL ^ bit] - costs[ALL])
            time_saved.append(sum((rep[mask]["wait_min"] - rep[mask|bit]["wait_min"])*w
                                  for mask,w in weights) / rep[0]["trips"])
            deadlines_saved.append(sum((rep[mask]["late_trips"] - rep[mask|bit]["late_trips"])*w
                                       for mask,w in weights))
        by_id.append({
            "id": name, "label": LABELS[name], "shapley_m": st.mean(shapley),
            "shapley_ci": ci95(shapley), "leave_out_m": st.mean(leaves), "leave_out_ci": ci95(leaves),
            "shapley_net_m": st.mean(shapley) - prices["annual_fee_rub"][name] / 1e6,
            "leave_out_net_m": st.mean(leaves) - prices["annual_fee_rub"][name] / 1e6,
            "shapley_wait_min_per_trip": st.mean(time_saved), "shapley_wait_ci": ci95(time_saved),
            "shapley_late_trips_per_shift": st.mean(deadlines_saved), "shapley_late_ci": ci95(deadlines_saved),
        })
    return by_id


def csv_bytes(rows):
    stream = io.StringIO(newline="")
    flattened = []
    for row in rows:
        fields = {}
        for key, value in row.items():
            if isinstance(value, list) and key.endswith("_ci"):
                fields[key + "_low"], fields[key + "_high"] = value
            else:
                fields[key] = value
        flattened.append(fields)
    writer = csv.DictWriter(stream, fieldnames=list(dict.fromkeys(k for row in flattened for k in row)),
                            lineterminator="\n")
    writer.writeheader()
    writer.writerows(flattened)
    return stream.getvalue().encode("utf-8-sig")


def compact(item):
    if isinstance(item, dict):
        return {k: compact(v) for k, v in item.items()}
    if isinstance(item, list):
        return [compact(v) for v in item]
    return round(item, 8) if isinstance(item, float) else item


def trip_metrics(shift, mask, cfg, billing, *, show=False):
    row = simulate(shift, members(mask), cfg, timeline=True)
    totals = dict.fromkeys(("det_perm", "det_nknh", "det_market", "det_market_extra", "dwell_min"), 0.0)
    for trip in row["timeline"]:
        arrival, slot, end = trip["arrival_min"], trip["slot_min"], trip["end_min"]
        costs = per_trip(arrival, slot, end, billing)
        costs["market_extra"] = per_trip(arrival, slot, end + billing["market_extra_min"], billing)["market"]
        for profile, value in costs.items():
            totals["det_" + profile] += value
            if show:
                trip["det_" + profile] = value
        totals["dwell_min"] += trip["dwell_min"]
    return {**{k: row[k] for k in KEYS}, **totals}, row


def run_study(config, *, summary_only=False):
    billing = config["detention"]
    prices = {**config["prices"], "claim_share": billing["claim_share"]}
    annual = config.get("annual_trips_override")
    if annual is None:
        annual = annual_trips(config["site"])
    base_cfg = {**DEFAULTS, **config.get("engine_overrides", {})}
    primary = config.get("primary_scenario", "site")
    example_scenario = config.get("example_scenario", "base")
    n = config["replications"]
    seeds = range(config["first_seed"], config["first_seed"] + n)
    ex_seed = seeds[config["example_replication"]]
    examples = {s["id"]: {"seed": ex_seed, "openingHour": config.get("opening_hour", 8), "shiftMinutes": base_cfg["shift_minutes"],
                          "scenario": s["id"], "variants": {}} for s in config["scenarios"]}
    out = {"schema": 2, "primaryScenario": primary, "exampleScenario": example_scenario,
           "replications": n, "modules": [{"id": name, "label": LABELS[name], "bit": 1 << i}
                                          for i, name in enumerate(MODULES)],
           "site": config["site"], "engineParameters": base_cfg, "example": examples[example_scenario],
           "examples": examples,
           "network": billing["network"],
           "tariffs": {"annualTrips": annual,
                      "urgentRub": prices["urgent_rub"], "scheduledRub": prices["scheduled_rub"],
                      "realizedShare": prices["realized_share"], "feesRub": prices["annual_fee_rub"],
                      "initialRub": prices["initial_cost_rub"],
                      "crewRate": prices["crew_overtime_rate_rub_per_h"],
                      "otifRub": prices["otif_penalty_rub"],
                      "tenderPct": prices["tender_compression_pct"],
                      "freightRub": prices["avg_trip_freight_rub"],
                      "eligibleFreightShare": prices["eligible_freight_share"],
                      "tenderMinTrips": prices["tender_min_trips_per_shift"]},
           "scenarios": [], "sensitivity": [], "controls": [], "processSensitivity": []}
    csvs = {key: [] for key in ["coalitions", "attribution", "sensitivity", "example_trips",
                                 "replications", "controls", "process_sensitivity", "detention"]}
    no_geo = ALL ^ (1 << MODULES.index("geo"))
    comparisons = {"full": (0, ALL), "noGeo": (0, no_geo), "geo": (no_geo, ALL),
                   "recommended": (0, 13), "recommendedNoGeo": (0, 5), "recommendedGeo": (5, 13)}
    other_coverages = [coverage for coverage in config.get("geo_coverage_sensitivity", [])
                       if coverage != base_cfg["geo_coverage"] and not summary_only]
    coverage_moments = {str(level): {} for level in other_coverages}
    for scenario in config["scenarios"]:
        sid = scenario["id"]
        cfg = {**base_cfg, "trips_per_shift": scenario["trips"]}
        reps = []
        for seed in seeds:
            shift = make_shift(seed, cfg)
            show = seed == ex_seed
            by_mask = {}
            for mask in MASKS:
                metrics, row = trip_metrics(shift, mask, cfg, billing, show=show)
                if show:
                    examples[sid]["variants"][str(mask)] = row
                    if not summary_only:
                        for trip in row["timeline"]:
                            csvs["example_trips"].append({"scenario": sid, "seed": seed, "mask": mask, **trip})
                by_mask[mask] = metrics
                if not summary_only:
                    csvs["replications"].append({"scenario": sid, "seed": seed, "mask": mask, **metrics})
            reps.append(by_mask)
        rows = []
        contrasts = {name: contrast(reps, a, b, annual, prices) for name, (a, b) in comparisons.items()}
        for mask in MASKS:
            physical = {k: st.mean(r[mask][k] for r in reps) for k in (*KEYS, "dwell_min")}
            money = contrast(reps, 0, mask, annual, prices)
            item = {"mask": mask, **physical,
                    "wait_min_per_trip": physical["wait_min"] / physical["trips"],
                    "wait_ci": ci95([s[mask]["wait_min"]/s[mask]["trips"] for s in reps]),
                    "p95_wait_ci": ci95([s[mask]["p95_wait_min"] for s in reps]),
                    "worst_dwell_min": max(s[mask]["max_dwell_min"] for s in reps), **money}
            rows.append(item)
            csvs["coalitions"].append({"scenario": sid, "modules": "|".join(members(mask)), **item})
        attribution = allocate(reps, annual, prices)
        assert math.isclose(sum(r["shapley_m"] for r in attribution), contrasts["full"]["gross_m"], abs_tol=1e-10)
        csvs["attribution"].extend({"scenario": sid, **row} for row in attribution)
        best = max(rows, key=lambda x: x["net_m"])
        recommended_mask = 1
        if cfg["trips_per_shift"] >= config["commercial_geo_min_trips"]:
            recommended_mask = 13 if contrasts["recommendedGeo"]["net_m"] > 0 else 5
        out["scenarios"].append({**scenario, "rows": rows, "contrasts": contrasts, "attribution": attribution,
                                 "recommendedMask": recommended_mask,
                                 "bestByNet": {"mask": best["mask"], "modules": members(best["mask"]),
                                               "net_m": best["net_m"], "net_ci": best["net_ci"]}})
        attach_market(out, csvs, config, sid, reps)
        if summary_only or other_coverages:
            from network_model import paired_moments
        for level in other_coverages:
            covered_cfg = {**cfg, "geo_coverage": level}
            paired = []
            for seed, reference in zip(seeds, reps):
                inputs = make_shift(seed, covered_cfg)
                # A change to tracking coverage cannot alter a dispatcher without the channel.
                row_by_mask = {mask: reference[mask] for mask in MASKS if "geo" not in members(mask)}
                for mask in MASKS:
                    if mask not in row_by_mask:
                        row_by_mask[mask], _ = trip_metrics(inputs, mask, covered_cfg, billing)
                paired.append(row_by_mask)
            coverage_moments[str(level)][sid] = paired_moments(paired, prices)
        if summary_only:
            out.setdefault("networkMoments", {})[sid] = paired_moments(reps, prices)
        for sensitivity in config["sensitivity_prices"]:
            for name in ("full", "geo"):
                a, b = comparisons[name]
                result = contrast(reps, a, b, annual, {**prices, **sensitivity})
                item = {"scenario": sid, "price": sensitivity["id"], "label": sensitivity["label"],
                        "contrast": name, **result}
                csvs["sensitivity"].append(item)
                out["sensitivity"].append(item)
        if sid in config["sensitivity_scenario_ids"]:
            for control in config["controls"]:
                ctrl = {**cfg, **control["overrides"]}
                identical = 0
                for seed in seeds:
                    sh = make_shift(seed, ctrl)
                    a = simulate(sh, members(no_geo), ctrl)
                    b = simulate(sh, members(ALL), ctrl)
                    identical += all(a[k] == b[k] for k in KEYS)
                if identical != n:
                    raise ValueError(f"{sid} {control['id']}: different outputs when no additional information")
                item = {"scenario": sid, "control": control["id"], "label": control["label"],
                        "identical_shifts": identical, "repeats": n, "geo_gross_m": 0.0,
                        "geo_net_m": -prices["annual_fee_rub"]["geo"]/1e6}
                csvs["controls"].append(item)
                out["controls"].append(item)
        if sid in config["equal_check_scenario_ids"]:
            scenarios = {"baseline": [], "standard": [], "equalChecks": []}
            control_cfg = {**cfg, "digital_check_range_min": cfg["paper_check_range_min"]}
            for idx, seed in enumerate(seeds):
                matched = tuple(replace(t, digital_check=t.paper_check) for t in make_shift(seed, cfg))
                scenarios["baseline"].append(reps[idx][0])
                scenarios["standard"].append(reps[idx][ALL])
                scenarios["equalChecks"].append(simulate(matched, members(ALL), control_cfg))
            for treatment, rs in scenarios.items():
                wait = [r["wait_min"] / r["trips"] for r in rs]
                diff = [(old["wait_min"]-new["wait_min"])/old["trips"]
                        for old,new in zip(scenarios["baseline"], rs)]
                item = {"scenario": sid, "control": treatment, "replications": n,
                        "mean_wait_min": st.mean(wait), "saving_min": st.mean(diff), "saving_ci": ci95(diff),
                        "p95_wait_min": st.mean(r["p95_wait_min"] for r in rs),
                        "overtime_min": st.mean(r["overtime_min"] for r in rs)}
                csvs["process_sensitivity"].append(item)
                out["processSensitivity"].append(item)
    row = next(s for s in out["scenarios"] if s["id"] == primary)
    out["attribution"], out["contrasts"] = row["attribution"], row["contrasts"]
    if summary_only:
        # Price changes can amplify covariance; keep the paired moments at native precision.
        network_moments = out.pop("networkMoments")
        return {**compact(out), "networkMoments": network_moments}
    out = compact(out)
    outputs = {k + ".csv": csv_bytes(compact(v)) for k, v in csvs.items()}
    outputs["geo_coverage.json"] = (json.dumps(coverage_moments, ensure_ascii=False,
                                               separators=(",", ":")) + "\n").encode()
    outputs["summary.json"] = (json.dumps(out, ensure_ascii=False, indent=2) + "\n").encode()
    outputs["web-data.js"] = ("window.MTS_SHIFT=" + json.dumps(out, ensure_ascii=False,
                                                                separators=(",", ":")) + ";\n").encode()
    return outputs


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="recompute and compare every output byte")
    parser.add_argument("--output", type=Path, default=ROOT / "results")
    parser.add_argument("--config", type=Path, default=ROOT / "config.json")
    args = parser.parse_args()
    products = run_study(json.loads(args.config.read_text(encoding="utf-8")))
    if args.check:
        missed = [name for name, data in products.items()
                  if not (args.output/name).is_file() or (args.output/name).read_bytes() != data]
        if missed:
            raise SystemExit("Results differ: " + ", ".join(missed))
        print(f"PASS: {len(products)} continuous-shift study outputs match")
        return
    args.output.mkdir(parents=True, exist_ok=True)
    for name, data in products.items():
        with tempfile.NamedTemporaryFile(dir=args.output, delete=False) as handle:
            handle.write(data)
        Path(handle.name).replace(args.output/name)
    print(f"Wrote {len(products)} outputs to {args.output}")


if __name__ == "__main__":
    main()
