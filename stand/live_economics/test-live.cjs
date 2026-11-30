const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const path = require("node:path");
require("./live-inputs.js");
require("./live-calc.js");
const evaluate = globalThis.MTS_LIVE_ECON.evaluate;
const source = globalThis.MTS_LIVE_INPUTS;
const read = file => JSON.parse(readFileSync(path.join(__dirname,file),"utf8"));
const study = read("../shift/results/summary.json");
const near = (a,b,tolerance=0.01) => assert.ok(Math.abs(a-b)<tolerance, a+" vs "+b);
assert.deepEqual(source.episode, read("./episode.json"));
const demo = evaluate();
assert.deepEqual(demo.before.order, ["B","A"]);
assert.deepEqual(demo.after.order, ["A","B"]);
assert.equal(demo.waitSavedMin, 16);
assert.equal(demo.marketSavedRub, 495);
assert.equal(demo.permSavedRub, 0);
assert.equal(demo.before.trucks.A.dwell,132);
assert.equal(demo.after.trucks.B.wait,4);
near(demo.capturedRub,196.6667);
assert.equal(evaluate({manualLag:0}).marketSavedRub,0);
assert.equal(evaluate({loading:11,freeMinutes:240}).marketSavedRub,0);
assert.equal(evaluate({capturePct:0}).capturedRub,0);
assert.equal(demo.annual.minPositiveEvents,425);
assert.equal(demo.annual.marketNetRub,-158025);
assert.equal(evaluate({eventPct:25}).annual.marketNetRub,49875);
assert.equal(evaluate({eventPct:25}).annual.marketYearOneRub,-310125);
assert.equal(evaluate({eventPct:25}).annual.marketFiveYearRub,-110625);
const five = evaluate({eventPct:35}).annual;
assert.equal(five.minFiveYearEvents,570);
assert.equal(five.marketNetRub,153825);
assert.equal(five.marketFiveYearRub,409125);
near(five.marketPaybackYears,2.34032);
assert.ok(evaluate({eventPct:570/2100*100}).annual.marketFiveYearRub>0);
assert.ok(evaluate({eventPct:569/2100*100}).annual.marketFiveYearRub<0);
assert.equal(evaluate({claimPaidPct:0}).annual.minFiveYearEvents,null);
assert.equal(evaluate({eventPct:25,eligiblePct:0}).annual.marketNetRub,-210000);
assert.equal(evaluate({claimPaidPct:0}).annual.minPositiveEvents,null);
assert.throws(()=>evaluate({capturePct:125}),RangeError);
for(const s of study.scenarios){
  const actual=evaluate({},s.id);
  for(const key of ["full","geo"]){
    near(actual[key].netPermRub,s.contrasts[key].net_m*1e6,0.05);
    near(actual[key].yearOneRub,s.contrasts[key].year1_m*1e6,0.05);
    near(actual[key].netCapacityRub,study.detention.scenarios[s.id][key].net_capacity_m*1e6,0.05);
  }
}
console.log("PASS: episode, both orders, tariff and zero controls, recurring and first-year effects, all shift benchmarks.");
