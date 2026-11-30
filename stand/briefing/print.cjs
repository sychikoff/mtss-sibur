// With playwright-core installed, set MTS_BROWSER to a Chromium executable.
// Run: node briefing/print.cjs <output-directory>
const path = require("node:path");
const { mkdir } = require("node:fs/promises");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright-core");

async function main() {
  if (!process.argv[2]) throw new Error("Specify a PDF output directory.");
  const output = path.resolve(process.argv[2]);
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.MTS_BROWSER });
  try {
    const page = await browser.newPage({ offline: true });
    const files = [
      ["presentation.html", "MTS-SIBUR-Presentation.pdf"],
      ["report.html", "MTS-SIBUR-Report.pdf"],
    ];
    for (const [source, pdf] of files) {
      await page.goto(pathToFileURL(path.join(__dirname, source)).href);
      await page.emulateMedia({ media: "print" });
      await page.evaluate(() => document.fonts.ready);
      await page.pdf({
        path: path.join(output, pdf), printBackground: true, preferCSSPageSize: true,
        displayHeaderFooter: false, tagged: true,
      });
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
