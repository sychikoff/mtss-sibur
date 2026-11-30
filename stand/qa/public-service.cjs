// Test a served static site, including the actual Python/Wasm calculation, without Docker.
const assert = require("node:assert/strict");
const {chromium} = require("playwright-core");

async function check(url) {
  const browser = await chromium.launch({executablePath:process.env.MTS_BROWSER || undefined});
  try {
    const page = await browser.newPage({viewport:{width:1280,height:900}});
    const errors = [];
    page.on("pageerror", e=>errors.push(e.message));
    await page.goto(new URL("#network", url).href);
    assert.deepEqual(await page.locator(".mast nav a").allTextContents(), ["Имитация","Внедрение"]);
    await page.locator("#network-example").click();
    assert.match(await page.locator("#network-cards").innerText(), /101,99/);
    assert.match(await page.locator("#network-cards").innerText(), /2,32/);
    await page.locator('#network-terms, details.network-terms').first().evaluate(s=>{s.open=true;});
    await page.locator("#network-capture").fill("0");
    assert.doesNotMatch(await page.locator("#network-cards").innerText(), /101,99/);
    await page.locator('.mast a[href="#implementation"]').click();
    await page.locator("#implementation-content").waitFor();
    assert.match(await page.locator("#implementation-content").innerText(), /SAP/);
    await page.goto(new URL("?advanced=1#shift",url).href);
    await page.locator("#gate-param-trips").fill("27",{timeout:90000});
    await page.locator("#gate-param-annual_trips").fill("7300");
    await page.locator("#gate-advanced-run").click();
    await page.waitForFunction(()=>document.querySelector("#gate-load").value==="custom",null,{timeout:60000});
    await page.locator("#gate-finish").click();
    assert.equal(await page.locator("#gate-closed").textContent(),"27 / 27");
    const report=await page.locator("#gate-custom-json").evaluate(async a=>(await fetch(a.href)).json());
    const study = report.study ?? report.result ?? report;
    const rows = study.scenarios[0].rows;
    assert.equal(rows[0].annual_trips,7300);
    assert.equal(rows.length,16);
    assert.equal(rows[0].wait_min_per_trip,8.29190973);
    assert.equal(rows[15].wait_min_per_trip,4.12258996);
    assert.deepEqual(errors,[]);
    console.log("PASS: public two-page service, target and zero-capture scenarios, Python/Wasm results match native Python for 27 trips.");
  } finally { await browser.close(); }
}
check(process.argv[2] || "https://sychikoff.github.io/mtss-sibur/stand/").catch(e=>{console.error(e);process.exitCode=1;});
