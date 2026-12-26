// T-460 stills at 844x390 (dev server on port 5173): each level of the tour, a few seconds into round 1, in the dark.
// node harness/evidence/T-460/stills.mjs [url] [out] [levels]
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [url = "http://localhost:5173/", out = "harness/evidence/T-460/stills", list = "1,2,3,5,8,10"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.waitForTimeout(2500);
for (const n of list.split(",").map(Number)) {
  await page.evaluate(async (n) => {
    const P = await import("/src/config/progress.js");
    P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, playMode: "levels", levels: "2".repeat(n - 1) }));
    window.__game.switchScene("versus", { level: n });
  }, n);
  await page.waitForTimeout(6500);
  await page.screenshot({ path: `${out}/level-${n}.jpg`, quality: 80 });
}
console.log("errors", JSON.stringify(errors));
await browser.close();
