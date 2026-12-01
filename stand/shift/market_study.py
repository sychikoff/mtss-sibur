"""Evaluate alternate contract profiles on the same shifts as the operating cost ledger."""
from statistics import mean

PROFILES = ("perm", "nknh", "market")
ALL, WITHOUT_GEO = 15, 7


def _comparison(reps, before, after, standard_net, annual, config, ci95):
    rules, prices = config["detention"], config["prices"]
    share = rules["claim_share"]
    hours, operating = [], []
    charges = {key:([],[]) for key in (*PROFILES, "market_extra")}
    for paired in reps:
        old, new = paired[before], paired[after]
        if old["trips"] != new["trips"] or old["trips"] <= 0:
            raise ValueError("Cost comparison requires the same positive number of orders.")
        shifts = annual/old["trips"]
        unit = shifts/1e6
        hours.append((old["wait_min"]-new["wait_min"])*shifts/60)
        operating.append(unit*(
            prices["realized_share"]*(prices["urgent_rub"]*(old["urgent_calls"]-new["urgent_calls"])
                                     +prices["scheduled_rub"]*(old["scheduled_calls"]-new["scheduled_calls"]))
            +prices["crew_overtime_rate_rub_per_h"]*(old["overtime_min"]-new["overtime_min"])/60
            +prices["otif_penalty_rub"]*(old["late_trips"]-new["late_trips"])))
        for profile,(before_charges,after_charges) in charges.items():
            before_charges.append(old["det_"+profile]*unit)
            after_charges.append(new["det_"+profile]*unit)

    outputs = {}
    perm_before,perm_after = charges["perm"]
    excluding_detention = standard_net - share*(mean(perm_before)-mean(perm_after))
    for profile,(before_charges,after_charges) in charges.items():
        delta = [share*(a-b) for a,b in zip(before_charges,after_charges)]
        saving = mean(delta)
        net = excluding_detention+saving
        samples = [a+b for a,b in zip(operating,delta)]
        lo,hi = ci95(samples)
        adjustment = net-mean(samples)
        outputs[profile] = {
            "billed_before_m":mean(before_charges),"billed_after_m":mean(after_charges),
            "before_m":share*mean(before_charges),"after_m":share*mean(after_charges),
            "saving_m":saving,"saving_ci":ci95(delta),"net_m":net,"net_ci":[lo+adjustment,hi+adjustment]}
    return {"before":before,"after":after,"hours":mean(hours),"hours_ci":ci95(hours),"profiles":outputs}


def attach_market(out, csvs, config, sid, reps):
    from run import ci95
    rules = config["detention"]
    if not 0<=rules["claim_share"]<=1:
        raise ValueError("Invalid share of paid claims.")
    annual = out["tariffs"]["annualTrips"]
    study = out.setdefault("detention",{
        "profiles":{key:rules[key] for key in PROFILES},"annualTrips":annual,
        "claim_share":rules["claim_share"],"market_extra_min":rules["market_extra_min"],"scenarios":{}})
    scenario = out["scenarios"][-1]
    if scenario["id"] != sid:
        raise ValueError("The operation must follow the matching primary cost calculation.")
    by_mask = {str(row["mask"]):_comparison(reps,0,row["mask"],row["net_m"],annual,config,ci95)
               for row in scenario["rows"]}
    geo = _comparison(reps,WITHOUT_GEO,ALL,scenario["contrasts"]["geo"]["net_m"],annual,config,ci95)
    study["scenarios"][sid]={"byMask":by_mask,"full":by_mask[str(ALL)],"noGeo":by_mask[str(WITHOUT_GEO)],"geo":geo}
    for comp in [*by_mask.values(),geo]:
        for key,costs in comp["profiles"].items():
            csvs["detention"].append({
                "scenario":sid,"before":comp["before"],"after":comp["after"],"profile":key,"claim_share":rules["claim_share"],
                "additional_minutes":rules["market_extra_min"] if key=="market_extra" else 0,
                "hours":comp["hours"],"hours_ci":comp["hours_ci"],**costs})
