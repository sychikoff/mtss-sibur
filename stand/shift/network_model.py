"""Build physical paired moments for the hybrid procurement and enterprise TCO model."""
import argparse
import csv
import json
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parent
# Signs describe a benefit; planned calls are retained as a positive added quantity.
FIELDS = ("urgent_calls", "scheduled_calls", "overtime_min", "late_trips",
          "det_perm", "det_nknh", "det_market", "wait_min")
UNIT = (1, -1, 1/60, 1, 1, 1, 1, 1/60)


def paired_moments(reps, prices):
    """Mean and paired covariance, independent of prices. Retain correlations for dynamic tariffs."""
    from run import ci95
    count = len(reps)
    if count < 2:
        raise ValueError("At least two paired shifts are required.")
    low, high = ci95([0] * (count-1) + [1])
    margin_scale = ((high-low)/2)**2 * count  # t²/n from a 0,…,0,1 sample with variance 1/n

    def pair(before, after):
        columns = [[] for _ in FIELDS]
        for rep in reps:
            a, b = rep[before], rep[after]
            if a["trips"] != b["trips"]:
                raise ValueError("The pair must contain the same trips.")
            for col, key, unit in zip(columns, FIELDS, UNIT):
                col.append((a[key] - b[key])*unit)
        means = [math.fsum(col)/count for col in columns]
        # Last column (truck-hours) is physical only; it never enters cash.
        centered = [[x-avg for x in col] for col,avg in zip(columns[:-1],means)]
        cov = [math.fsum(x*y for x,y in zip(col1,col2)) * margin_scale/(count-1)
               for i,col1 in enumerate(centered) for col2 in centered[:i+1]]
        return {"mean":means, "marginCov":cov}

    def finish(mask):
        extra = sorted(r[mask]["overtime_min"] for r in reps)
        q = .95*(count-1)
        i = int(q)
        return {"meanMinutes":sum(extra)/count,
                "p95Minutes":extra[i]+(q-i)*(extra[min(i+1,count-1)]-extra[i]),
                "maxMinutes":extra[-1], "shiftsLate":sum(x>0 for x in extra)}
    return {"byMask":{str(i):pair(0,i) for i in range(16)},
            "geoByMask":{str(i):pair(i-8,i) for i in range(8,16)},
            "replications":count, "overtimeByMask":{str(i):finish(i) for i in range(16)}}


def static_data():
    config = json.loads((ROOT / "config.json").read_text(encoding="utf-8-sig"))
    defaults = json.loads((ROOT / "network-config.json").read_text(encoding="utf-8-sig"))
    prices = config["prices"]
    for target,key in (("crewRate","crew_overtime_rate_rub_per_h"),("otifRub","otif_penalty_rub"),
                       ("eligibleFreightShare","eligible_freight_share"),("tenderMinTrips","tender_min_trips_per_shift"),
                       ("tenderPct","tender_compression_pct"),("freightRub","avg_trip_freight_rub")):
        defaults[target] = prices[key]
    defaults.update(urgentRub=prices["urgent_rub"], scheduledRub=prices["scheduled_rub"],
                    realizedShare=prices["realized_share"], claimShare=config["detention"]["claim_share"],
                    annualFeeRub=prices["annual_fee_rub"], initialCostRub=prices["initial_cost_rub"])
    defaults["geoMinTrips"] = config["commercial_geo_min_trips"]
    defaults["coverageGrid"] = config["geo_coverage_sensitivity"]
    defaults["coverage"] = config["engine_overrides"]["geo_coverage"]
    groups = {}
    with (ROOT / "results/replications.csv").open(encoding="utf-8-sig", newline="") as stream:
        for row in csv.DictReader(stream):
            rep = groups.setdefault(row["scenario"],{}).setdefault(int(row["seed"]),{})
            mask = int(row["mask"])
            if mask in rep:
                raise ValueError("Duplicate seed and mask")
            rep[mask] = {k:float(row[k]) for k in ("trips", *FIELDS)}
    coverage = json.loads((ROOT / "results/geo_coverage.json").read_text(encoding="utf-8-sig"))
    return {"defaults":defaults, "coverage":coverage, "scenarios":{
        name:paired_moments([rows[s] for s in sorted(rows)],prices) for name,rows in groups.items()}}


def cash_per_shift(moment, d):
    """Non-tender operating savings from one observed pair; claims use one contract profile."""
    urgent, planned, overtime, late = moment["mean"][:4]
    claim = moment["mean"][4 + ("perm", "nknh", "market").index(d["profile"])]
    return (d["realizedShare"]*(urgent*d["urgentRub"] - planned*d["scheduledRub"])
            + overtime*d["crewRate"] + late*d["otifRub"] + claim*d["claimShare"])


def check_portfolio(inputs, case):
    """Check the commercial gate, tier totals and coverage cases without the browser calculator."""
    d = inputs["defaults"]
    trips = {s["id"]:s["trips"] for s in json.loads((ROOT/"config.json").read_text(encoding="utf-8"))["scenarios"]}
    for curve in case["coverageSensitivity"]:
        coverage = curve["coverage"]
        bundle_data = inputs["scenarios"] if coverage == d["coverage"] else inputs["coverage"][str(coverage)]
        total = hard_total = geo_total = 0
        selected = []
        for tier in d["tiers"]:
            reps = bundle_data[tier["scenario"]]
            volume, shifts, posts = trips[tier["scenario"]], tier["shiftsPerYear"], tier["posts"]
            geo = shifts*cash_per_shift(reps["geoByMask"]["13"],d) - d["annualFeeRub"]["geo"]
            mask = 1 if volume < d["geoMinTrips"] else (13 if geo > 0 else 5)
            selected.append(mask)
            fees = sum(d["annualFeeRub"][key] for i,key in enumerate(("warehouse","slot","reserve","geo"))
                       if mask & (1<<i))
            hard = shifts*cash_per_shift(reps["byMask"][str(mask)],d)-fees
            tender = (volume*shifts*d["eligibleFreightShare"]*d["freightRub"]*d["tenderPct"]/100
                      if volume >= d["tenderMinTrips"] and mask&1 else 0)
            hard_total += posts*hard
            total += posts*(hard+tender)
            geo_total += posts*geo if mask&8 else 0
        if selected != curve["tierMasks"] or not math.isclose(total,curve["portfolioNetRub"],abs_tol=.01):
            raise ValueError("Published portfolio differs from the tier eligibility and event ledger.")
        if not math.isclose(geo_total,curve["portfolioGeoRub"],abs_tol=.01):
            raise ValueError("Published portfolio geo increment differs.")
        if coverage == d["coverage"] and not math.isclose(hard_total,case["portfolio"]["network"]["hardNetRub"],abs_tol=.01):
            raise ValueError("Published portfolio at zero tender compression differs.")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    args = parser.parse_args()
    inputs = static_data()
    content = "globalThis.MTS_NETWORK_DATA="+json.dumps(inputs,ensure_ascii=False,separators=(",",":"))+";\n"
    output = ROOT / "network-data.js"
    if args.check:
        if output.read_text(encoding="utf-8") != content:
            raise SystemExit("Network inputs differ")
        check_portfolio(inputs,json.loads((ROOT/"network-case.json").read_text(encoding="utf-8")))
    else:
        output.write_text(content, encoding="utf-8", newline="\n")
    # Independent no-tender audit of the historical full-kit peak benchmark.
    d = inputs["defaults"]
    gross = cash_per_shift(inputs["scenarios"]["peak"]["byMask"]["15"],d)
    print(f"Peak full kit, 0% tender: {(gross*d['shiftsPerYear']-sum(d['annualFeeRub'].values()))*d['posts']/1e6:.3f} million RUB/year")
