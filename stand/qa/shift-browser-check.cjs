// Optional release check. Supply playwright-core and an installed Chromium-based browser.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

const root = path.resolve(__dirname, "..");
const entry = path.resolve(process.argv[2] || path.join(root, "index.html"));
const data = JSON.parse(fs.readFileSync(path.join(root,"shift/results/summary.json"),"utf8"));
const asMillions = n => new Intl.NumberFormat("ru-RU", {minimumFractionDigits:2,maximumFractionDigits:2}).format(n);
const tariffValue = n => {
  const digits = Math.abs(n)>0 && Math.abs(n)<0.001 ? 6 : 3;
  return new Intl.NumberFormat("ru-RU", {minimumFractionDigits:digits,maximumFractionDigits:digits}).format(n);
};

async function check() {
  const browser = await chromium.launch({executablePath:process.env.MTS_BROWSER || undefined});
  try {
    const page = await browser.newPage({offline:true,viewport:{width:1360,height:950}});
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    page.on("request", r => {if (/^https?:/.test(r.url())) errors.push(r.url());});
    await page.goto(pathToFileURL(entry).href);
    await page.locator("#gate-fin-cards strong").first().waitFor();
    assert.equal(await page.locator("#shift").isVisible(),true);
    for (const sc of data.scenarios) {
      await page.locator("#gate-load").selectOption(sc.id);
      assert.equal(await page.locator("#gate-fin-load").inputValue(),sc.id);
      for (let mask=0; mask<16; mask++) {
        for (const bit of [1,2,4,8]) {
          await page.locator('#gate-modules input[value="'+bit+'"]').setChecked(Boolean(mask & bit));
        }
        const row=sc.rows.find(r => r.mask===mask);
        assert.equal(await page.locator("#gate-fin-cards strong").first().textContent(),asMillions(row.net_m)+" млн ₽");
        assert.equal(await page.locator("#gate-fin-cards strong").last().textContent(),asMillions(sc.contrasts.geo.net_m)+" млн ₽");
      }
      await page.locator("#gate-best").click();
      const top=sc.rows.reduce((a,b)=>a.net_m>=b.net_m?a:b);
      assert.equal(await page.locator("#gate-fin-cards strong").first().textContent(),asMillions(top.net_m)+" млн ₽");
      for (const mask of [0,7,15]) {
        await page.locator("#gate-preset").selectOption(String(mask));
        for (const m of [0,180,360,600,720]) {
          await page.locator("#gate-seek").evaluate((r,minute)=>{r.value=String(minute);r.dispatchEvent(new Event("input",{bubbles:true}));},m);
          const rows=data.examples[sc.id].variants[mask].timeline;
          const queue=rows.filter(r=>r.arrival_min<=m && r.start_min>m).length;
          assert.equal(await page.locator("#gate-count").textContent(),String(queue));
          const urgent=rows.filter(r=>r.urgent && r.booking_min<=m).length;
          assert.equal(await page.locator("#gate-urgent").textContent(),String(urgent));
        }
        await page.locator("#gate-finish").click();
        assert.equal(await page.locator("#gate-closed").textContent(),sc.trips+" / "+sc.trips);
        assert.equal(await page.locator("#gate-count").textContent(),"0");
      }
      const costs = data.detention.scenarios[sc.id];
      assert.equal(await page.locator("#gate-detention").isVisible(), true);
      for (const mode of ["perm","nknh","market","market_extra","capacity"]) {
        await page.locator("#gate-price-profile").selectOption(mode);
        const totals = page.locator("#gate-price-rows tr").last().locator("td");
        const expected = r => mode === "capacity" ? r.net_capacity_m : r.profiles[mode].net_m;
        assert.equal(await totals.nth(1).textContent(), tariffValue(expected(costs.full)));
        assert.equal(await totals.nth(2).textContent(), tariffValue(expected(costs.geo)));
        const saving = page.locator("#gate-price-rows tr").nth(3).locator("td");
        const component = r => mode === "capacity" ? r.capacity_captured_m : r.profiles[mode].saving_m;
        assert.equal(await saving.nth(1).textContent(), tariffValue(component(costs.full)));
        assert.equal(await saving.nth(2).textContent(), tariffValue(component(costs.geo)));
        assert.ok(await page.locator("#gate-price-scope a").getAttribute("href"));
      }
      await page.locator('#gate-modules input[value="1"]').uncheck();
      assert.equal(await page.locator("#gate-price-rows tr").last().locator("td").nth(3).textContent(),
                   tariffValue(costs.byMask["14"].net_capacity_m));
      for (const share of [0,0.5,1]) {
        await page.locator("#gate-capture").selectOption(String(share));
        for (const [i,c] of [costs.full,costs.geo,costs.byMask["14"]].entries()) {
          assert.equal(await page.locator("#gate-price-rows tr").last().locator("td").nth(1+i).textContent(),
                       tariffValue(c.net_capacity_m - c.capacity_captured_m + share*c.capacity_mid_m));
        }
      }
      await page.locator("#gate-capture").selectOption(String(data.detention.resource.capture));
    }
    await page.locator("#gate-fin-load").selectOption("base");
    assert.equal(await page.locator("#gate-load").inputValue(),"base");
    await page.locator("#gate-incident").click();
    assert.ok(await page.locator("#gate-log li").count()>0);
    await page.locator("#gate-finish").click();
    await page.locator("#gate-play").click();
    await page.waitForFunction(()=>Number(document.getElementById("gate-seek").value)>5);
    await page.locator("#gate-play").click();
    assert.ok((await page.locator("#gate-play").textContent()).includes("Продолжить"));
    await page.locator("#gate-finish").click();
    await page.locator('.sim-index a[href="#dispatch"]').click();
    assert.equal(await page.locator("#dispatch").evaluate(n=>n.open),true);
    await page.locator('.sim-index a[href="#shift"]').click();
    await page.setViewportSize({width:375,height:812});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    console.log("PASS: 48 financial comparisons, 3 loads x 5 detention/capacity views, replay and queues, mobile, offline.");
  } finally {await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
