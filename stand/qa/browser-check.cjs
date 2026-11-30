// Optional release check. Supply playwright-core and a local Chromium executable.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const input = path.resolve(process.argv[2] || path.join(root, "index.html"));
const rows = fs.readFileSync(path.join(root, "research/results/dispatch_pairs.csv"), "utf8")
  .trim().split(/\r?\n/);
const headings = rows.shift().split(",");
const pairs = rows.map(row => Object.fromEntries(
  row.split(",").map((value, i) => [headings[i], value])
));
const clock = seconds => {
  const s = Math.round(seconds);
  return [Math.floor(s / 60), s % 60].map(n => String(n).padStart(2, "0")).join(":");
};

async function check() {
  const browser = await chromium.launch({executablePath: process.env.MTS_BROWSER || undefined});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 900}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    await page.goto(pathToFileURL(input).href + "#dispatch");
    const shift = await page.evaluate(() => window.MTS_DISPATCH.shift);
    const observed = pairs.filter(row => Number(row.model_day) === shift.day &&
      Number(row.transport_seed) === shift.transportSeed);
    assert.equal(observed.length, shift.episodes.length);
    for (const mode of ["base", "geo"]) {
      await page.locator('input[value="' + mode + '"] + span').click();
      for (const [i, ep] of shift.episodes.entries()) {
        await page.locator("#episode").selectOption(String(i));
        assert.equal(await page.locator("#vehicles").getByText("Машина прибыла", {exact:true}).count(), 0);
        const row = observed.find(item => item.episode === ep.id);
        assert.ok(row, ep.id);
        assert.equal(row.receipt_a, ep.trucks[0].receiptId);
        assert.equal(row.receipt_b, ep.trucks[1].receiptId);
        const first = Number(row["first_" + mode + "_0a_1b"]);
        const expectedOrder = first === 0 ? "А→Б" : "Б→А";
        assert.equal(await page.locator("#order").textContent(), expectedOrder, ep.id);
        await page.locator("#finish").click();
        assert.equal(await page.locator("#metric").textContent(), clock(Number(row["mean_wait_" + mode + "_s"])), ep.id);
        const summary = await page.locator("#pair-compare").textContent();
        assert.ok(summary.includes(clock(Number(row["mean_wait_" + mode + "_s"]))), ep.id);
        const vehicles = page.locator(".vehicle");
        for (const [index, truck] of ep.trucks.entries()) {
          const elapsed = ep.modes[mode].startS[index] - truck.arrivalActualS;
          const wait = vehicles.nth(index).locator(".vdata div").filter({hasText:"Ожидание"}).locator("b");
          assert.equal(await wait.textContent(), clock(elapsed), ep.id);
        }
      }
      await page.locator("#shift-play").click();
      assert.equal(await page.locator("#episode").inputValue(), "0");
      await page.locator("#finish").click();
      assert.ok((await page.locator("#shift-result").textContent()).includes(String(2 * observed.length)));
    }
    await page.setViewportSize({width:375,height:812});
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    console.log("PASS: offline, " + observed.length + " appointments in both modes, display vs CSV, mobile.");
  } finally { await browser.close(); }
}
check().catch(error => { console.error(error); process.exitCode = 1; });
