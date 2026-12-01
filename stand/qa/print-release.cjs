// Optional print export. Generate the HTML with pack.py before printing.
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

async function print() {
  const root = path.resolve(__dirname, "..");
  const output = path.resolve(process.argv[2]);
  const browser = await chromium.launch({executablePath: process.env.MTS_BROWSER || undefined});
  try {
    const page = await browser.newPage({offline: true, viewport: {width: 1360, height: 980}});
    for (const [source, filename] of [["project.html","MTS-Project.pdf"], ["shift/report.html","MTS-Shift-Report.pdf"]]) {
      await page.goto(pathToFileURL(path.join(root, source)).href);
      await page.pdf({
        path: path.join(output, filename), preferCSSPageSize: true, printBackground: true,
        displayHeaderFooter: true, headerTemplate: "<span></span>",
        footerTemplate: '<div style="font:8px Arial;color:#63727b;text-align:right;width:100%;margin-right:16mm">Диспетчерская · <span class="pageNumber"></span> / <span class="totalPages"></span></div>'
      });
    }
    await page.goto(pathToFileURL(path.join(output,"MTS-Dispatch.html")).href + "#shift");
    await page.locator("#gate-fin-cards strong").first().waitFor();
    await page.locator("#gate-load").selectOption("peak");
    await page.locator("#gate-preset").selectOption("13");
    await page.locator("#gate-finish").click();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({path: path.join(output,"MTS-Dispatch-preview.png")});
    await page.goto(pathToFileURL(path.join(output,"MTS-Dispatch.html")).href + "#network");
    await page.locator("#network-example").click();
    await page.locator("#network-cards strong").first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.locator("#network").screenshot({path:path.join(output,"MTS-Network.png"),animations:"disabled"});
  } finally { await browser.close(); }
}
print().catch(error => { console.error(error); process.exitCode = 1; });
