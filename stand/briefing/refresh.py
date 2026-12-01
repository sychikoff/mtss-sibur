"""Fill the financial figures in the written briefings from the released paired study."""
import argparse
import csv
import json
from pathlib import Path
import re

HERE = Path(__file__).resolve().parent
STAND = HERE.parent
MARKER = re.compile(r"<!--case:([\w.]+)-->.*?<!--/case-->", re.DOTALL)


def figures():
    case = json.loads((STAND / "shift/network-case.json").read_text(encoding="utf-8"))
    portfolio, peak = case["portfolio"], case["peak"]
    network = portfolio["network"]
    values = {}
    def put(key, value, unit=1):
        values[key] = "не достигается" if value is None else f"{value/unit:,.2f}".replace(",", " ").replace(".", ",")
    amounts = {
        "net":"netRub", "hard":"hardNetRub", "year1":"year1Rub", "overtime":"overtimeRub",
        "otif":"otifRub", "detention":"detentionRub", "opex":"opexRub", "tender":"tenderRub",
        "vendor":"vendorCapexRub", "integration":"integrationRub", "capex":"capexRub", "tco":"tco3Rub", "three":"net3Rub",
    }
    for key, field in amounts.items():
        put(key, network[field], 1e6)
    put("swap", network["urgentRub"]+network["scheduledRub"], 1e6)
    put("noOtif", case["sensitivities"]["noTenderNoOtifRub"], 1e6)
    put("justSwaps", case["sensitivities"]["fixedBundleReplacementAndDetentionOnlyRub"], 1e6)
    put("cutoff", case["geoShapleyThresholds"]["otifRubForZeroShapley"])
    put("pay", network["paybackMonths"])
    put("geo", portfolio["geo"]["netRub"], 1e6)
    for key, value in [("peakNet",peak["network"]["netRub"]),("peakHard",peak["network"]["hardNetRub"]),
                       ("peakGeo",peak["geo"]["netRub"]),("shapleyGeo",peak["shapley"]["geo"]),
                       ("fullHard",peak["rows"][15]["hardNetRub"])]:
        put(key,value,1e6)
    for t in portfolio["tiers"]:
        letter=t["tier"]
        values["mask"+letter] = "№ " + str(t["mask"])
        put("hard"+letter,t["network"]["hardNetRub"],1e6)
        put("net"+letter,t["network"]["netRub"],1e6)
    for c in case["coverageSensitivity"]:
        level=str(round(c["coverage"]*100))
        put("cov"+level,c["portfolioNetRub"],1e6)
        put("covGeo"+level,c["portfolioGeoRub"],1e6)
    with (STAND / "shift/results/coalitions.csv").open(encoding="utf-8-sig",newline="") as handle:
        for row in csv.DictReader(handle):
            for name, metric in [("wait","wait_min_per_trip"),("tail","overtime_min"),("late","late_trips")]:
                put(".".join([row["scenario"],row["mask"],metric]),float(row[metric]))
                if row["scenario"]=="peak":
                    put(name+row["mask"], float(row[metric]))
    return values


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check",action="store_true")
    check=parser.parse_args().check
    data=figures()
    for path in [HERE/"report.html", HERE/"presentation.html", STAND/"PROJECT.md", STAND.parent/"README.md"]:
        if not path.is_file():
            continue  # The extracted local kit contains only the stand.
        old=path.read_text(encoding="utf-8")
        new=MARKER.sub(lambda match: f"<!--case:{match[1]}-->{data[match[1]]}<!--/case-->",old)
        if new!=old:
            if check:
                raise SystemExit(f"Briefing figures differ in {path.name}")
            path.write_text(new,encoding="utf-8",newline="\n")


if __name__ == "__main__":
    main()
