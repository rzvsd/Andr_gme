// T-460: the level map of island 1 and the start of level 3 (new map) at 844x390.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [url = "http://localhost:5173/", out = "harness/evidence/T-460/stills"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.waitForTimeout(2000);
async function open(levels, scene, payload, ms, name) {
  await page.evaluate(async ({ levels, scene, payload }) => {
    const P = await import("/src/config/progress.js");
    P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, playMode: "levels", levels }));
    window.__game.switchScene(scene, payload);
  }, { levels, scene, payload });
  await page.waitForTimeout(ms);
  await page.screenshot({ path: `${out}/${name}.jpg`, quality: 80 });
}
await open("22", "levels", {}, 2500, "levels-island-1");
await open("22", "versus", { level: 3 }, 700, "level-3-intro");
await open("2222", "versus", { level: 5 }, 700, "level-5-intro");
console.log("errors", JSON.stringify(errors));
await browser.close();
