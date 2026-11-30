// Real custom-shift UI + Python computation. Start MTS-Dispatch-Live.exe before running.
// Optional arguments: server origin and standalone or unpacked HTML file for the offline check.
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const {pathToFileURL} = require("node:url");
const {chromium} = require("playwright-core");

const origin=process.argv[2] || "http://127.0.0.1:18185";
const offlineFile=path.resolve(process.argv[3] || path.join(__dirname,"..","index.html"));
const money=n=>new Intl.NumberFormat("ru-RU",{minimumFractionDigits:2,maximumFractionDigits:2}).format(n);

async function check(){
  const browser=await chromium.launch({executablePath:process.env.MTS_BROWSER||undefined});
  try{
    const page=await browser.newPage({viewport:{width:1360,height:950}});
    const errors=[];
    page.on("pageerror",e=>errors.push(e.message));
    await page.goto(origin+"/#shift");
    const select=page.locator("#gate-load");
    assert.equal(await page.locator("#gate-advanced").getAttribute("open"),null);
    await select.selectOption("base");
    await select.selectOption("configure");
    await page.locator("#gate-advanced-form").waitFor();
    assert.equal(await page.locator("#gate-param-trips").inputValue(),"32");
    const fill=async(id,value)=>{
      const input=page.locator("#gate-param-"+id);
      await input.evaluate(node=>{const box=node.closest(".gate-entry-group");if(box)box.open=true;});
      await input.fill(String(value));
    };
    await fill("trips",23);await fill("annual_trips",4600);await fill("replications",4);
    await fill("engine-geo_coverage",0);await fill("engine-paper_check_range_min",12);
    await fill("engine-paper_check_range_min-1",15);await fill("prices-urgent_rub",18000);
    await fill("detention-market-rate",1777);await fill("detention-resource-capture",37);
    await fill("engine-slot_period_weights","1 2 3");
    const send=()=>page.locator("#gate-advanced-run").click();
    const pending=page.waitForResponse(r=>r.url().endsWith("/api/shift/simulate"));
    await send();
    const result=await pending;
    assert.equal(result.status(),200,await result.text());
    const study=await result.json(), sc=study.scenarios[0];
    await page.waitForFunction(()=>document.querySelector("#gate-load").value==="custom");
    assert.equal(await page.locator("#gate-fin-load").inputValue(),"custom");
    assert.ok((await page.locator("#gate-analyse-note").textContent()).includes("23 рейса"));
    assert.equal(await page.locator("#gate-closed").textContent(),"23 / 23");
    assert.ok((await page.locator("#gate-analyse-note").textContent()).replace(/\s/g,"").includes("4600"));
    assert.ok((await page.locator("#gate-contract").textContent()).replace(/\s/g,"").includes("18000"));
    assert.deepEqual(study.customValues["engine.slot_period_weights"],[1,2,3]);
    assert.equal(study.customValues["detention.resource.capture"],0.37);
    await page.locator("#network-source").selectOption("current");
    const netCards=page.locator("#network-cards strong");
    assert.ok(await page.locator("#network-output").isVisible(),await page.locator("#network-status").textContent());
    assert.equal(await page.locator("#network-shifts").inputValue(),"200");
    assert.equal(await page.locator("#network-capture").inputValue(),"37");
    assert.equal(await netCards.last().textContent(),"-2,4 млн ₽");
    for (const mask of [0,7,15]) {
      await page.locator("#gate-preset").selectOption(String(mask));
      const row=sc.rows.find(r=>r.mask===mask);
      assert.equal(await page.locator("#gate-fin-cards strong").first().textContent(),money(row.net_m)+" млн ₽");
      await page.locator("#gate-seek").evaluate(r=>{r.value="450";r.dispatchEvent(new Event("input",{bubbles:true}));});
      const queue=study.examples.custom.variants[mask].timeline.filter(r=>r.arrival_min<=450 && r.start_min>450).length;
      assert.equal(await page.locator("#gate-count").textContent(),String(queue));
    }
    await page.locator("#gate-finish").click();
    assert.equal(await page.locator("#gate-closed").textContent(),"23 / 23");
    await page.locator("#gate-price-profile").selectOption("market");
    assert.ok((await page.locator("#gate-price-rule").textContent()).includes("1777"));
    assert.equal(await page.locator("#gate-price-scope a").count(),0);
    await page.locator("#gate-price-profile").selectOption("capacity");
    assert.equal(await page.locator("#gate-capture").inputValue(),"0.37");
    assert.ok(await page.locator("[data-published-downloads]").first().isHidden());
    const saved=page.waitForEvent("download");
    await page.locator("#gate-custom-json").click();
    const json=JSON.parse(await fs.readFile(await (await saved).path(),"utf8"));
    assert.equal(json.values.trips,23);assert.equal(json.study.scenarios[0].rows.length,16);
    await select.selectOption("peak");
    assert.ok(await page.locator("#gate-custom-downloads").isHidden());
    assert.ok(await page.locator("[data-published-downloads]").first().isVisible());
    await select.selectOption("custom");
    assert.equal(await page.locator("#gate-param-trips").inputValue(),"23");
    await fill("trips",0);await send();
    assert.equal(await page.locator("#gate-param-trips").evaluate(e=>e.validity.valid),false);
    assert.equal(await page.locator("#gate-load").inputValue(),"custom");
    await fill("trips",1000);await fill("replications",1024);
    const failed=page.waitForResponse(r=>r.url().endsWith("/api/shift/simulate"));await send();
    assert.equal((await failed).status(),422);
    await page.waitForFunction(()=>document.querySelector("#gate-advanced-status").classList.contains("gate-input-error"));
    assert.equal(await select.inputValue(),"custom");
    await page.locator("#gate-advanced-reset").click();
    assert.equal(await select.inputValue(),"peak");
    assert.equal(await page.locator("#gate-param-trips").inputValue(),"44");
    assert.equal(await select.locator('option[value="custom"]').count(),0);
    await page.setViewportSize({width:320,height:780});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    assert.deepEqual(errors,[]);
    const offline=await browser.newPage({offline:true});
    const http=[];offline.on("request",r=>{if(/^https?:/.test(r.url()))http.push(r.url());});
    await offline.goto(pathToFileURL(offlineFile).href+"#shift");
    await offline.locator("#gate-load").selectOption("configure");
    await offline.locator("#gate-advanced-host").waitFor();
    assert.deepEqual(http,[]);
    console.log("PASS: real custom shift, queues and finance, editable tariff, zero geo, JSON, validation, presets, offline and 320px.");
  }finally{await browser.close();}
}
check().catch(e=>{console.error(e);process.exitCode=1;});
