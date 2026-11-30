"""Reproduce the two offline MTS dispatch experiments (Python standard library)."""
import argparse
import csv
import hashlib
import io
import json
import math
import random
import statistics
import tempfile
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path


ROOT = Path(__file__).resolve().parent
VARIANTS = [
    ("asis", "As-is", 4, 13),
    ("v4", "Решение № 4", 7, 17),
    ("v5", "Решение № 5", 10, 21),
]


def require(condition, message):
    if not condition:
        raise ValueError(message)


def load_config():
    return json.loads((ROOT / "inputs/config.json").read_text(encoding="utf-8"))


def number(text):
    return float(text.replace(",", "."))


def quantile(values, probability):
    return sorted(values)[math.ceil(len(values) * probability) - 1]


def write_json(data):
    return json.dumps(data, ensure_ascii=False, sort_keys=True, indent=2, allow_nan=False)


def write_csv(header, rows):
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, lineterminator="\n")
    writer.writerow(header)
    writer.writerows(rows)
    return buf.getvalue()


@dataclass(frozen=True)
class Receipt:
    key: str
    day: int
    pallets: int
    remaining: int
    ready: float
    decision_at: float


@dataclass(frozen=True)
class Prediction:
    receipt: Receipt
    baseline: float
    status: float


def load_inputs(config):
    tables = {}
    for role, spec in config["archives"].items():
        path = ROOT / "inputs/archive" / spec["name"]
        raw = path.read_bytes()
        require(hashlib.sha256(raw).hexdigest() == spec["sha256"],
                f"Archive checksum mismatch: {path.name}")
        reader = csv.reader(io.StringIO(raw.decode("utf-8-sig"), newline=""),
                            delimiter="," if role == "times" else ";")
        next(reader)
        table = {}
        for row in reader:
            require(row[0] not in table, f"Duplicate receipt: {row[0]}")
            table[row[0]] = row
        tables[role] = table
    durations, statuses, clock = tables["duration"], tables["status"], tables["times"]
    require(durations.keys() == statuses.keys() and durations.keys() <= clock.keys(),
            "The three archives cannot be joined by receipt ID")
    variants = defaultdict(list)
    for key, row in durations.items():
        signal, time = statuses[key], clock[key]
        n = int(row[1])
        first_release = number(time[1])
        last_release = first_release + number(row[2])
        require(n == int(signal[1]) == int(time[3]), f"Pallet count mismatch: {key}")
        require(abs(number(signal[2]) - number(row[2])) < 0.001, f"Release mismatch: {key}")
        for version, _, duration_col, placed_col in VARIANTS:
            left = n - int(signal[placed_col])
            ready = number(row[duration_col])
            require(0 <= left <= n and ready >= 0, f"Invalid shelf placement: {key}")
            variants[version].append(Receipt(key, int(first_release // 86400), n, left,
                                             ready, last_release))
    return variants, len(clock) - len(durations)


def cluster_intervals(blocks, draws, seed):
    """Paired, day-level percentile bootstrap; blocks are (count, metric sums...)."""
    rng = random.Random(seed)
    quantiles = [[] for _ in blocks[0][1:]]
    for _ in range(draws):
        sample = rng.choices(blocks, k=len(blocks))
        total = sum(row[0] for row in sample)
        for idx, values in enumerate(quantiles, start=1):
            values.append(sum(row[idx] for row in sample) / total)
    return [[quantile(values, 0.025), quantile(values, 0.975)] for values in quantiles]


def forecast(receipts, config):
    days = sorted({row.day for row in receipts})
    train_days = days[:config["trainDays"]]
    test_days = days[config["trainDays"]:]
    require(train_days and test_days, "Chronological split requires both train and test days")
    train = [row for row in receipts if row.day in train_days]
    test = [row for row in receipts if row.day in test_days]
    first_test_time = min(row.decision_at for row in test)
    require(max(row.decision_at + row.ready for row in train) < first_test_time,
            "Training labels are not all available at the first test decision")
    by_size, by_status = defaultdict(list), defaultdict(list)
    for row in train:
        by_size[row.pallets].append(row.ready)
        by_status[row.pallets, row.remaining].append(row.ready)
    reference = {key: statistics.median(items) for key, items in by_size.items()}
    status = {key: statistics.median(items) for key, items in by_status.items()
              if len(items) >= config["minimumCellCount"]}
    preds, errors, differences = {}, [], defaultdict(list)
    for row in test:
        base = reference[row.pallets]
        enriched = status.get((row.pallets, row.remaining), base)
        preds[row.key] = Prediction(row, base, enriched)
        e0, e1 = abs(base - row.ready), abs(enriched - row.ready)
        errors.append((e0, e1))
        differences[row.day].append(e0 - e1)
    mae0, mae1 = [statistics.mean(col) for col in zip(*errors)]
    blocks = [(len(differences[day]), math.fsum(differences[day])) for day in test_days]
    ci, = cluster_intervals(blocks, config["bootstrapDraws"], config["bootstrapSeed"])
    return preds, {
        "maeBaseS": round(mae0, 4), "maeStatusS": round(mae1, 4),
        "gainS": round(mae0 - mae1, 4), "ciS": [round(x, 4) for x in ci],
        "p95ErrorBaseS": round(quantile([v[0] for v in errors], .95), 4),
        "p95ErrorStatusS": round(quantile([v[1] for v in errors], .95), 4),
    }, {"trainCount": len(train), "testCount": len(test),
        "trainDays": train_days, "testDays": test_days}


def draw_seconds(rng, bounds):
    return rng.uniform(bounds[0] / 60, bounds[1] / 60) * 60


def make_truck(name, prediction, rng, config, stale_rate, ontime_rate, delivery_seed):
    plan = draw_seconds(rng, config["plannedTravelRangeS"])
    deviation = draw_seconds(rng, config["knownDeviationRangeS"])
    future_noise = draw_seconds(rng, config["unobservedDeviationRangeS"])
    stale = rng.random() < stale_rate
    signal_noise = draw_seconds(rng, config["geoNoiseRangeS"])
    timely = random.Random(delivery_seed).random() < ontime_rate
    lower_bound = config["minArrivalS"]
    baseline = max(lower_bound, plan + (0 if stale else deviation))
    geo = max(lower_bound, plan + deviation + signal_noise) if stale and timely else baseline
    actual = max(lower_bound, plan + deviation + future_noise)
    row = prediction.receipt
    return {"name": name, "receiptId": row.key, "pallets": row.pallets,
            "remainingPallets": row.remaining, "readyEstimateS": prediction.status,
            "sizeEstimateS": prediction.baseline, "readyActualS": row.ready,
            "etaBaseS": baseline, "etaGeoS": geo, "arrivalActualS": actual,
            "baseStale": stale, "geoAvailable": stale and timely}


def simulate_schedule(trucks, permitted, ready_key, eta_key, config):
    estimates = [max(t[ready_key], t[eta_key]) for t in trucks]
    first = int(permitted and estimates[0] - estimates[1] > config["switchThresholdS"])
    second = 1 - first
    feasible = [max(t["readyActualS"], t["arrivalActualS"]) for t in trucks]
    loading = config["loadingS"]
    start = [0., 0.]
    start[first] = feasible[first]
    start[second] = max(feasible[second], start[first] + loading)
    end = [s + loading for s in start]
    wait = [s - t["arrivalActualS"] for s, t in zip(start, trucks)]
    return {"first": first, "startS": start, "endS": end, "waitS": wait,
            "meanWaitS": sum(wait) / 2, "gateIdleS": start[second] - loading}


def paired_jobs(predictions, seed, scenario, config):
    by_day = defaultdict(list)
    for key, pred in sorted(predictions.items()):
        by_day[pred.receipt.day].append(key)
    rng = random.Random(config["firstSeed"] + seed)
    stale, on_time, can_change = scenario
    for day, keys in sorted(by_day.items()):
        rng.shuffle(keys)
        for index, (a, b) in enumerate(zip(keys[::2], keys[1::2]), start=1):
            permitted = rng.random() < can_change
            trucks = [make_truck(name, predictions[key], rng, config, stale, on_time,
                                 f"{seed}_{day}_{key}_delivery")
                      for name, key in zip(("А", "Б"), (a, b))]
            modes = {}
            for mode, ready_key, eta_key in (
                ("size_base", "sizeEstimateS", "etaBaseS"),
                ("base", "readyEstimateS", "etaBaseS"),
                ("size_geo", "sizeEstimateS", "etaGeoS"),
                ("geo", "readyEstimateS", "etaGeoS"),
            ):
                modes[mode] = simulate_schedule(trucks, permitted, ready_key, eta_key, config)
            yield day, {"id": f"D{day:02d}-{index:02d}", "permitted": permitted,
                        "trucks": trucks, "modes": modes}


def transport_experiment(predictions, config, bootstrap_draws):
    main = config["main"]
    samples, shift, featured, ledger = [], [], None, []
    selected_day = None
    intervals, mode_means = {}, {}
    for scenario in config["sensitivity"]:
        is_main = scenario == main
        by_day = defaultdict(list)
        all_modes = defaultdict(list)
        first_seed_days = defaultdict(list)
        for seed in range(config["repeats"]):
            for day, event in paired_jobs(predictions, seed, scenario, config):
                modes = event["modes"]
                base, geo = modes["base"], modes["geo"]
                switched = int(base["first"] != geo["first"])
                by_day[day].append((base["gateIdleS"] - geo["gateIdleS"],
                                    base["meanWaitS"] - geo["meanWaitS"], switched * 100))
                if is_main:
                    for mode, result in modes.items():
                        all_modes[mode].append((result["gateIdleS"], result["meanWaitS"]))
                    if seed == 0:
                        first_seed_days[day].append(event)
                        if switched and featured is None:
                            selected_day = day
                            featured = len(first_seed_days[day]) - 1
                    a, b = event["trucks"]
                    ledger.append([config["firstSeed"] + seed, day, event["id"],
                                   a["receiptId"], b["receiptId"], int(event["permitted"]),
                                   base["first"], geo["first"], round(base["meanWaitS"], 4),
                                   round(geo["meanWaitS"], 4), round(base["gateIdleS"], 4),
                                   round(geo["gateIdleS"], 4)])
        blocks = [(len(rows), *(math.fsum(col) for col in zip(*rows)))
                  for _, rows in sorted(by_day.items())]
        total = sum(block[0] for block in blocks)
        means = [sum(block[i] for block in blocks) / total for i in range(1, 4)]
        if is_main:
            require(selected_day is not None, "No changed decision in the first transport realization")
            shift = first_seed_days[selected_day]
            cis = cluster_intervals(blocks, bootstrap_draws, config["bootstrapSeed"])
            intervals = {name: [round(x, 5) for x in bounds] for name, bounds in
                         zip(("gateIdleSavedS", "waitSavedS", "changedPct"), cis)}
            mode_means = {name: {"gateIdleS": round(statistics.mean(x[0] for x in rows), 4),
                                 "meanWaitS": round(statistics.mean(x[1] for x in rows), 4)}
                          for name, rows in all_modes.items()}
        samples.append({"staleRate": scenario[0], "onTimeRate": scenario[1],
                        "permissionRate": scenario[2], "gateIdleSavedS": round(means[0], 5),
                        "waitSavedS": round(means[1], 5), "changedPct": round(means[2], 5)})
    require(shift and intervals, "Main scenario missing from sensitivity grid")
    total = len(ledger)
    study = {"testPairs": total // config["repeats"], "repeats": config["repeats"],
             "comparisons": total, "rows": samples, "mainCI": intervals,
             "modeMeans": mode_means, "mainScenario": main}
    return study, {"day": selected_day, "transportSeed": config["firstSeed"], "episodes": shift}, featured, ledger


def as_files(config):
    data, unused = load_inputs(config)
    forecast_rows, records, forecasts = [], [], {}
    for key, name, _, _ in VARIANTS:
        forecast_map, row, partition = forecast(data[key], config["forecast"])
        forecasts[key] = forecast_map
        forecast_rows.append({"variant": key, "name": name, **row})
        for receipt_id, p in sorted(forecast_map.items()):
            r = p.receipt
            records.append([key, receipt_id, r.day, r.pallets, r.remaining,
                            r.ready, p.baseline, p.status])
    dispatch = config["dispatch"]
    study, shift, featured, ledger = transport_experiment(
        forecasts[dispatch["variant"]], dispatch, config["forecast"]["bootstrapDraws"])
    summary = {"schemaVersion": config["schemaVersion"], "featuredIndex": featured,
               "shift": shift, "experiment1": {**partition, "rows": forecast_rows,
                                                "unusedClockIds": unused},
               "experiment2": study, "assumptions": dispatch}
    payload = write_json(summary)
    return {"summary.json": payload + "\n",
            "web-data.js": "window.MTS_DISPATCH = " + payload + ";\n",
            "forecast_holdout.csv": write_csv(
                ["variant", "receipt_id", "model_day", "pallets", "remaining",
                 "actual_p20_s", "size_estimate_s", "status_estimate_s"], records),
            "dispatch_pairs.csv": write_csv(
                ["transport_seed", "model_day", "episode", "receipt_a", "receipt_b", "swap_permitted",
                 "first_base_0a_1b", "first_geo_0a_1b", "mean_wait_base_s", "mean_wait_geo_s",
                 "gate_idle_base_s", "gate_idle_geo_s"], ledger)}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="compare regenerated results with saved files")
    parser.add_argument("--output", type=Path, default=ROOT / "results")
    args = parser.parse_args()
    files = as_files(load_config())
    if args.check:
        for name, contents in files.items():
            path = args.output / name
            require(path.read_bytes() == contents.encode(), f"Reproduction mismatch: {path}")
    else:
        args.output.mkdir(parents=True, exist_ok=True)
        for name, contents in files.items():
            with tempfile.NamedTemporaryFile(dir=args.output, suffix=".tmp", delete=False) as handle:
                temporary = Path(handle.name)
                handle.write(contents.encode())
            temporary.replace(args.output / name)
    summary = json.loads(files["summary.json"])
    print(f"PASS: {summary['experiment1']['testCount']} held-out receipts; "
          f"{summary['experiment2']['comparisons']} paired comparisons. {args.output}")


if __name__ == "__main__":
    main()
