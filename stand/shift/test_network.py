import csv
import json
from pathlib import Path
import shutil
import statistics
import subprocess
import unittest

from custom_shift import calculate
from run import ci95

ROOT = Path(__file__).parent


class NetworkTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.case = json.loads((ROOT/"network-case.json").read_text(encoding="utf-8"))
        cls.cfg = cls.case["config"]
        cls.prices = json.loads((ROOT/"config.json").read_text(encoding="utf-8"))["prices"]
        cls.seeds = {}
        with (ROOT/"results/replications.csv").open(encoding="utf-8-sig", newline="") as f:
            for row in csv.DictReader(f):
                if row["scenario"] == "peak":
                    cls.seeds.setdefault(int(row["seed"]),{})[int(row["mask"])] = row

    def test_cash_and_confidence_from_actual_paired_shift_events(self):
        p, peak = self.prices, self.case["peak"]
        for r in [*peak["rows"], peak["candidateGeo"]]:
            before, after = r["before"],r["mask"]
            cash = []
            for rep in self.seeds.values():
                def delta(key):
                    return float(rep[before][key])-float(rep[after][key])
                one = p["realized_share"]*(p["urgent_rub"]*delta("urgent_calls")+p["scheduled_rub"]*delta("scheduled_calls"))
                one += p["crew_overtime_rate_rub_per_h"]*delta("overtime_min")/60
                one += p["otif_penalty_rub"]*delta("late_trips")+delta("det_perm")
                cash.append(one*peak["posts"]*peak["shiftsPerYear"])
            self.assertAlmostEqual(r["hardGrossRub"],statistics.mean(cash),places=5)
            self.assertAlmostEqual(r["hardNetRub"],statistics.mean(cash)-r["opexRub"],places=5)
            tender = ((after&1)-(before&1))*peak["networkTrips"]*self.cfg["freightRub"]*self.cfg["tenderPct"]/100
            self.assertAlmostEqual(r["tenderRub"],tender)
            for actual,expected in zip(r["netCI"],ci95(cash)):
                self.assertAlmostEqual(actual, expected+tender-r["opexRub"],places=5)
        self.assertAlmostEqual(peak["rows"][13]["netRub"]-peak["rows"][5]["netRub"],peak["candidateGeo"]["netRub"])
        self.assertAlmostEqual(sum(self.case["shapley"].values()),peak["rows"][15]["netRub"],places=5)

    def test_tiered_portfolio_and_tco_cash_conservation(self):
        port = self.case["portfolio"]
        net = port["network"]
        self.assertEqual([t["posts"] for t in port["tiers"]],[6,8,6])
        self.assertEqual([t["tripsPerShift"] for t in port["tiers"]],[44,32,12])
        self.assertEqual(port["networkTrips"],6*44*250+8*32*250+6*4200)
        self.assertEqual(port["tiers"][2]["mask"],1)
        self.assertEqual(port["tiers"][2]["geo"]["netRub"],0)
        self.assertEqual(port["tiers"][2]["network"]["tenderRub"],0)
        for tier in port["tiers"][:2]:
            self.assertEqual(tier["mask"],13 if tier["candidateGeo"]["hardNetRub"]>0 else 5)
        for key in ("netRub","hardNetRub","vendorCapexRub","opexRub","detentionRub"):
            self.assertAlmostEqual(net[key],sum(t["network"][key] for t in port["tiers"]))
        self.assertAlmostEqual(net["integrationRub"],self.cfg["integrationSharedRub"]+port["posts"]*self.cfg["integrationPerPostRub"])
        self.assertAlmostEqual(net["capexRub"],net["integrationRub"]+net["vendorCapexRub"])
        self.assertAlmostEqual(net["net3Rub"],3*net["grossRub"]-net["tco3Rub"])
        self.assertAlmostEqual(net["paybackMonths"],12*net["capexRub"]/net["netRub"])
        self.assertAlmostEqual(net["hardNetRub"], self.case["sensitivities"]["noTenderRub"])

    def test_coverage_is_simulated_and_paired(self):
        rows=self.case["coverageSensitivity"]
        self.assertEqual([r["coverage"] for r in rows],[.4,.65,.9])
        self.assertAlmostEqual(rows[-1]["portfolioNetRub"],self.case["portfolio"]["network"]["netRub"])
        self.assertEqual(len(set(r["peakGeoRub"] for r in rows)),3)
        self.assertTrue(all(r["tierMasks"][-1]==1 for r in rows))

    def test_geo_procurement_thresholds_and_selective_deployment(self):
        t = self.case["geoShapleyThresholds"]
        price = t["otifRubForZeroShapley"]
        self.assertAlmostEqual(t["atZeroOtifRub"] + price*t["networkLateDispatchesShapley"],0,places=6)
        game = self.case["peak"]
        # Independent estimate from the differences in late counts across all coalition orders.
        weights = (1/4,1/12,1/12,1/4)
        late = sum((game["rows"][i+8]["lateAvoided"]-game["rows"][i]["lateAvoided"])*weights[i.bit_count()]
                   for i in range(8))
        self.assertAlmostEqual(late,t["networkLateDispatchesShapley"],places=5)
        self.assertAlmostEqual(game["shapley"]["geo"]/game["posts"],
                               t["geoFeePerPostForZeroShapleyRub"]-t["currentGeoFeePerPostRub"])
        full=self.case["portfolio"]
        skip=self.case["sensitivities"]["withoutTierC"]
        self.assertAlmostEqual(skip["network"]["netRub"],full["network"]["netRub"]-full["tiers"][2]["network"]["netRub"])
        self.assertEqual(skip["posts"],14)
        self.assertEqual(skip["networkTrips"],130000)

    def test_overtime_uses_last_departure_and_zero_geo_is_no_physical_gain(self):
        peak=self.case["peak"]
        for key,mask in (("before",0),("after",peak["mask"])):
            overtime=[float(rep[mask]["overtime_min"]) for rep in self.seeds.values()]
            row=peak["overtime"][key]
            self.assertEqual(row["shiftsLate"],sum(x>0 for x in overtime))
            self.assertAlmostEqual(row["meanMinutes"],statistics.mean(overtime))
            self.assertAlmostEqual(row["p95Minutes"],statistics.quantiles(overtime,n=100,method="inclusive")[94])
        study=calculate({"values":{"trips":11,"replications":3,"engine.geo_coverage":0}})
        moments=study["networkMoments"]["custom"]
        self.assertEqual(len(moments["byMask"]),16)
        self.assertEqual(moments["replications"],3)
        for moment in moments["geoByMask"].values():
            self.assertTrue(all(x==0 for values in moment.values() for x in values))

    @unittest.skipUnless(shutil.which("node"),"Node.js required for interactive tariff checks")
    def test_interactive_third_party_contract_and_unpaid_expenses(self):
        code="""
        global.window=globalThis; require('./results/web-data.js');require('./network-data.js');require('./network.js');
        const c=(extras={})=>MTS_NETWORK.compute(MTS_SHIFT,'peak',{posts:1,shiftsPerYear:250,mask:13,...extras}).network;
        console.log(JSON.stringify([c(),c({profile:'market'}),c({profile:'market',claimShare:0}),c({profile:'nknh'}),
        c({tenderPct:0,otifRub:0,crewRate:0}),c({mask:0}),c({eligibleFreightShare:0.3})]));
        """
        records=json.loads(subprocess.check_output(["node","-e",code],cwd=ROOT))
        perm,market,unpaid,nknh,no_extra,base,partial=records
        self.assertEqual(perm["detentionRub"],0)
        self.assertGreater(market["detentionRub"],0)
        self.assertAlmostEqual(market["netRub"]-perm["netRub"],market["detentionRub"])
        self.assertAlmostEqual(unpaid["netRub"],perm["netRub"])
        self.assertGreaterEqual(nknh["detentionRub"],0)
        self.assertAlmostEqual(no_extra["netRub"],no_extra["urgentRub"]+no_extra["scheduledRub"]-no_extra["opexRub"])
        self.assertEqual(base["netRub"],0)
        self.assertEqual(base["capexRub"],0)
        self.assertIsNone(base["paybackMonths"])
        self.assertAlmostEqual(partial["tenderRub"],perm["tenderRub"]*.3)
