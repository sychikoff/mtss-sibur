// Browser contract test with deterministic gateway responses. System tests use the Docker stack.
// Print decoding requires Poppler (pdftoppm) and Python with Pillow and zxing-cpp==3.0.0.
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

const root=path.resolve(__dirname,"..");
const entry=process.argv[2] ? path.resolve(process.argv[2]) : path.join(root,"index.html");
const host="http://127.0.0.1:18185";
const media={".html":"text/html",".css":"text/css",".js":"application/javascript",".ttf":"font/ttf"};
const code="046000000000001036";
const run="test-session";
const present=async (page,id)=>page.locator("#"+id).waitFor({state:"visible"});
function snapshot(scanned) {
  return {run_id:run,revision:scanned?2:1,bridge:{healthy:true,mqtt_connected:true},
    orders:[{id:"A",truck:"А",required:3,confirmed:scanned?3:2,ready:scanned},
      {id:"B",truck:"Б",required:1,confirmed:1,ready:true}],
    scan_barcode:code,decision:{order_id:scanned?"A":"B",truck:scanned?"А":"Б",
      reason:scanned?"cargo_confirmed":"awaiting_last_pallet",start_minute:scanned?600:608},
    events:[{id:"start",type:"run_started",received_at:"2026-11-30T10:00:00Z"},
      ...(scanned?[{id:"scan",type:"pallet_staged",order_id:"A",barcode:code,picking_id:"23",audit_id:"31",actor:"TSD",
        received_at:"2026-11-30T10:00:01Z"}]:[])]};
}
async function checkPrintedLabel(page) {
  const pdf=await page.pdf({format:"A4",printBackground:true});
  const raster=execFileSync("pdftoppm",["-singlefile","-r","200","-png","-"],{input:pdf,maxBuffer:16000000});
  const script=[
    "import io, json, sys, zxingcpp", "from PIL import Image",
    "img = Image.open(io.BytesIO(sys.stdin.buffer.read()))",
    "codes = zxingcpp.read_barcodes(img)",
    "print(json.dumps([[code.symbology_identifier, code.bytes.decode('ascii')] for code in codes]))"
  ].join("\n");
  const result=execFileSync(process.env.MTS_PYTHON || "python",["-c",script],{input:raster,encoding:"utf8"});
  assert.deepEqual(JSON.parse(result),[["]C1","00"+code]]);
}
async function check() {
  const browser=await chromium.launch({executablePath:process.env.MTS_BROWSER||undefined});
  try {
    const page=await browser.newPage({viewport:{width:1360,height:950}});
    const errors=[];
    page.on("pageerror",err=>errors.push(err.message));
    let requests=0,created=0,down=false;
    let state={run_id:null,revision:0,orders:[],bridge:{healthy:true,mqtt_connected:true}};
    await page.route(host+"/**",async route=>{
      const req=route.request(),pathname=new URL(req.url()).pathname;
      if(pathname==="/api/live/state"){
        requests++;
        if(down) return route.fulfill({status:503,body:"Unavailable"});
        return route.fulfill({json:state});
      }
      if(pathname==="/api/live/session"){
        assert.deepEqual(req.postDataJSON(),{previous_run_id:null});
        created++;state=snapshot(false);
        return route.fulfill({json:{run_id:run}});
      }
      const file=pathname==="/"?entry:path.resolve(root,"."+pathname);
      if((!file.startsWith(root+path.sep) && file!==entry)||!fs.existsSync(file)) return route.fulfill({status:404});
      return route.fulfill({body:fs.readFileSync(file),contentType:media[path.extname(file)]||"application/octet-stream"});
    });
    await page.goto(pathToFileURL(entry).href+"#live");
    await present(page,"live-open-host");
    assert.equal(requests,0);
    assert.ok(await page.locator("#live-calculated").isHidden());
    await page.goto(host+"/#live");
    await present(page,"live-new");
    await page.locator("#live-new").click();
    await page.waitForFunction(()=>document.querySelector("#live-gate").textContent==="Машина Б");
    assert.equal(created,1);
    assert.equal(await page.locator("#live-sscc").textContent(),code);
    assert.equal(await page.locator("#live-hri").textContent(),"(00)"+code);
    assert.ok(await page.locator("#live-barcode").isVisible());
    await checkPrintedLabel(page);
    assert.ok(await page.locator("#live-calculated").isHidden());
    assert.equal(new URL(await page.locator("#live-tsd").getAttribute("href")).searchParams.get("run_id"),run);
    state=snapshot(true);
    state.events.pop();
    await page.waitForFunction(()=>document.querySelector("#live-gate").textContent==="Машина А");
    assert.ok(await page.locator("#live-calculated").isHidden());
    state=snapshot(true);
    await present(page,"live-calculated");
    assert.equal(await page.locator("#live-gate").textContent(),"Машина А");
    assert.match(await page.locator("#live-reason").textContent(),/10:00/);
    assert.deepEqual(await page.locator("#live-money b").allTextContents(),["16 машино-мин","495 ₽","0 ₽"]);
    assert.match(await page.locator("#live-finance-scope").innerText(),/переработка бригады/);
    assert.equal(await page.locator("#live-event-list li").count(),2);
    await page.setViewportSize({width:320,height:780});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=320));
    down=true;
    await present(page,"live-refresh");
    assert.ok(await page.locator("#live-calculated").isHidden());
    down=false;
    await page.locator("#live-refresh").click();
    await present(page,"live-calculated");
    assert.equal(created,1);
    assert.deepEqual(errors,[]);
    console.log("PASS: file mode, isolated session, polling, two gate choices, GS1-128 decoded from print PDF, money, recovery and 320px.");
  } finally {await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
