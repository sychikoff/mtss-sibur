"""Reproduce the sample moments for paired estimates; the browser prices the same hours."""
import argparse
import csv
import json
import statistics as st
from pathlib import Path


ROOT = Path(__file__).resolve().parent


def paired_moments(reps, prices):
    """Keep covariance between saved waiting time and the cost of substitutions."""
    from run import ci95
    count = len(reps)
    # t/sqrt(n), exactly as in the paired published study.
    sample = [0] * (count - 1) + [1]
    low, high = ci95(sample)
    margin2 = ((high - low) / (2 * st.stdev(sample)))**2

    def pair(before, after):
        hours, monetary, urgent, planned = [], [], [], []
        for rep in reps:
            a, b = rep[before], rep[after]
            if a["trips"] != b["trips"]:
                raise ValueError("The pair must contain the same trips")
            urgent.append(a["urgent_calls"] - b["urgent_calls"])
            planned.append(b["scheduled_calls"] - a["scheduled_calls"])
            hours.append((a["wait_min"] - b["wait_min"]) / 60)
            monetary.append(prices["realized_share"] * (
                urgent[-1] * prices["urgent_rub"] - planned[-1] * prices["scheduled_rub"]))
        return {
            "hours":st.mean(hours), "urgent":st.mean(urgent), "planned":st.mean(planned),
            "hoursMargin2":st.variance(hours)*margin2, "moneyMargin2":st.variance(monetary)*margin2,
            "jointMargin":st.covariance(hours,monetary)*margin2,
        }

    def finish(mask):
        extra = sorted(r[mask]["overtime_min"] for r in reps)
        p = .95 * (count - 1)
        i = int(p)
        p95 = extra[i] + (p-i)*(extra[min(i+1,count-1)]-extra[i])
        return {"meanMinutes":st.mean(extra), "p95Minutes":p95, "maxMinutes":extra[-1],
                "shiftsLate":sum(x>0 for x in extra)}

    return {"byMask": {str(mask):pair(0,mask) for mask in range(16)}, "geo": pair(7,15), "replications":count,
            "overtime":{"before":finish(0),"after":finish(15)}}


def static_data():
    prices = json.loads((ROOT / "config.json").read_text(encoding="utf-8"))["prices"]
    groups = {}
    with (ROOT / "results/replications.csv").open(encoding="utf-8-sig",newline="") as stream:
        for line in csv.DictReader(stream):
            rep = groups.setdefault(line["scenario"],{}).setdefault(int(line["seed"]),{})
            mask = int(line["mask"])
            if mask in rep:
                raise ValueError("Duplicate seed and mask")
            rep[mask] = {k:float(line[k]) for k in ("trips","urgent_calls","scheduled_calls","wait_min","overtime_min")}
    config = json.loads((ROOT / "network-config.json").read_text(encoding="utf-8"))
    return {"defaults":config, "scenarios":{
        name:paired_moments([rows[s] for s in sorted(rows)],prices) for name,rows in groups.items()}}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    args = parser.parse_args()
    content = "globalThis.MTS_NETWORK_DATA="+json.dumps(static_data(),ensure_ascii=False,separators=(",",":"))+";\n"
    output = ROOT / "network-data.js"
    if args.check:
        if output.read_text(encoding="utf-8") != content:
            raise SystemExit("Network inputs differ")
        print("PASS: network moments match the paired replications")
    else:
        output.write_text(content,encoding="utf-8",newline="\n")
