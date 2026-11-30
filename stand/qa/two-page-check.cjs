// Verify the two-page presentation and the 100M economic case without network access.
const assert=require("node:assert/strict");
const path=require("node:path");
const {pathToFileURL}=require("node:url");
const {chromium}=require("playwright-core");
const source=path.resolve(process.argv[2] || path.join(__dirname,"..","index.html"));
const strip=s=>s.replace(/[\s\u00a0]/g,"");
async function check(){
  const browser=await chromium.launch({executablePath:process.env.MTS_BROWSER||undefined});
  try{
    const page=await browser.newPage({offline:true,viewport:{width:1360,height:950}});
    const errors=[];const network=[];
    page.on("pageerror",e=>errors.push(e.message));
    page.on("request",r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
    await page.goto(pathToFileURL(source).href);
    assert.deepEqual(await page.locator(".mast nav a").allTextContents(),["Имитация","Внедрение"]);
    assert.ok(await page.locator("#simulation").isVisible());assert.ok(await page.locator("#implementation").isHidden());
    assert.equal(await page.locator("#gate-load").inputValue(),"peak");
    await page.locator(".sim-index a[href='#network']").click();
    const solutionCopy = await page.locator("#network").innerText();
    assert.match(solutionCopy, /СИБУР/);
    assert.doesNotMatch(solutionCopy + await page.locator("#sim-example").textContent(), /пример(?:а|ом|ы)?\s+на\s+100|пиковая смена из примера|решение обратной задачи/iu);
    const first=page.locator("#network-cards strong").first();
    assert.equal(strip(await first.textContent()),"101,99млн₽");
    const defaults=await page.locator("#network-cards strong").allTextContents();
    assert.equal(strip(defaults[2]),"2,32млн₽");
    assert.match(await page.locator("#network-hours").textContent(),/93 мин.*19 мин/);
    await page.locator("#network-posts").fill("10");
    assert.equal(strip(await first.textContent()),"51млн₽");
    assert.match(await page.locator("#network-threshold").textContent(),/не хватает/);
    await page.locator("#network-posts").fill("0");
    assert.ok(await page.locator("#network-output").isHidden());
    await page.locator("#network-example").click();assert.ok(await first.isVisible());
    assert.deepEqual(await page.locator("#network-cards strong").allTextContents(),defaults);
    await page.locator("#gate-load").selectOption("base");await page.locator("#network-source").selectOption("current");
    assert.match(await page.locator("#network-status").textContent(),/32 рейса/);
    await page.locator("#gate-preset").selectOption("0");await page.locator("#sim-example").click();
    assert.equal(await page.locator("#gate-load").inputValue(),"peak");
    assert.equal(await page.locator("#gate-preset").inputValue(),"15");
    assert.equal(await page.locator("#gate-closed").textContent(),"44 / 44");
    assert.deepEqual(await page.locator("#network-cards strong").allTextContents(),defaults);
    assert.match(await page.locator("#network-status").textContent(),/44 рейса/);
    await page.locator("#gate-manifest summary").click();assert.equal(await page.locator("#gate-trips tr").count(),44);
    await page.locator(".mast nav a[href='#implementation']").click();
    await page.locator("#implementation h1").waitFor();
    assert.ok(await page.locator("#simulation").isHidden());assert.ok(await page.locator("a[href='#implementation'][aria-current='page']").count());
    await page.evaluate(()=>location.hash="#desk");
    await page.waitForFunction(()=>document.querySelector("#dispatch").open && !document.querySelector("#simulation").hidden);
    await page.evaluate(()=>location.hash="#research");await page.locator("#forecast-results").waitFor(); 
    await page.evaluate(()=>location.hash="#project");
    await page.waitForFunction(()=>!document.querySelector("#implementation").hidden);
    await page.evaluate(()=>location.hash="#live");await page.locator("#live-open-host").waitFor();
    for(const hash of ["#simulation","#implementation"]){
      await page.evaluate(h=>location.hash=h,hash);
      await page.setViewportSize({width:320,height:780});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    }
    assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
    console.log("PASS: two main pages, five in-page sections, legacy URLs, every trip, offline 100M case, custom volume and mobile layout.");
  }finally{await browser.close();}
}
check().catch(err=>{console.error(err);process.exitCode=1;});
