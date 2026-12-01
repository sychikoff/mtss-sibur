// Exercise the real isolated demo on loopback with two browser pages and keyboard scanner input.
// Creates two shows, leaves the second ready for a presenter. Optional argument: screenshot path.
const assert = require("node:assert/strict");
const { chromium } = require("playwright-core");
const origin = process.env.MTS_TEST_ORIGIN || "http://127.0.0.1:18185";
if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error("Use a loopback test stand.");
async function check() {
  const browser = await chromium.launch({executablePath:process.env.MTS_BROWSER || undefined});
  try {
    const context = await browser.newContext({viewport:{width:1360,height:1000}});
    const page = await context.newPage();
    const issues = [];
    context.on("page", child => child.on("pageerror", e => issues.push(e.message)));
    page.on("pageerror", e => issues.push(e.message));
    const state = async () => (await context.request.get(origin + "/api/live/state")).json();
    await page.goto(origin + "/#live");
    const readyForScan = async old => {
      await page.locator("#live-new").click();
      await page.waitForFunction(oldRun => {
        const href = document.querySelector("#live-tsd").href;
        return document.querySelector("#live-gate").textContent === "Машина Б" &&
          href && new URL(href).searchParams.get("run_id") !== oldRun;
      }, old);
      return state();
    };
    const before = await readyForScan((await state()).run_id);
    assert.deepEqual(before.orders.map(o=>o.confirmed),[2,1]);
    const code = before.scan_barcode;
    const [tsd] = await Promise.all([context.waitForEvent("page"), page.locator("#live-tsd").click()]);
    await tsd.waitForFunction(()=>!document.querySelector("#submit")?.disabled && document.querySelector("#barcode"));
    const input=tsd.locator("#barcode");
    const send=async value=>{
      await input.fill("");
      await input.pressSequentially(value);
      await input.press("Enter");
    };
    await send(code.slice(0,-1)+((Number(code.slice(-1))+1)%10));
    await tsd.locator("output.error").waitFor();
    assert.equal((await state()).revision,before.revision);
    const start=performance.now();
    await send("]C100"+code);
    await tsd.waitForFunction(()=>document.querySelector("output").textContent.includes("получено диспетчерской"));
    await page.bringToFront();
    await page.locator("#live-calculated").waitFor();
    const elapsed=Math.round(performance.now()-start);
    const after=await state();
    assert.deepEqual(after.orders.map(o=>o.confirmed),[3,1]);
    assert.equal(after.decision.order_id,"A");
    assert.deepEqual(await page.locator("#live-money b").allTextContents(),["16 машино-мин","495 ₽","0 ₽"]);
    assert.match(await page.locator("#live-finance-scope").innerText(),/переработка бригады/);
    const staged=after.events.filter(e=>e.type==="pallet_staged");
    assert.equal(staged.length,1);
    assert.ok(staged[0].picking_id && staged[0].audit_id && staged[0].mqtt_received_at);
    if(process.argv[2]){
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:process.argv[2],fullPage:true});
    }
    for (const alternate of ["(00)"+code, "00"+code, code]) {
      await tsd.bringToFront();
      const request=tsd.waitForResponse(r=>r.url().endsWith("/api/live/scan"));
      await send(alternate);
      const result=await (await request).json();
      assert.equal(result.status,"duplicate");
      assert.equal(result.picking_id,staged[0].picking_id);
      await tsd.waitForFunction(()=>!document.querySelector("#submit").disabled);
    }
    assert.equal((await state()).revision,after.revision);
    await page.bringToFront();
    const fresh=await readyForScan(after.run_id);
    assert.notEqual(fresh.scan_barcode,code);
    assert.equal(fresh.decision.order_id,"B");
    assert.deepEqual(issues,[]);
    console.log(JSON.stringify({input:"GS1 keyboard + Enter",picking:staged[0].picking_id,audit:staged[0].audit_id,
      secondsToVisible:elapsed/1000,before:before.decision.order_id,after:after.decision.order_id,
      duplicates:3,freshReady:fresh.orders[0].confirmed},null,2));
  } finally { await browser.close(); }
}
check().catch(e=>{ console.error(e);process.exitCode=1; });
