// T-461: a match of level 2 in the dark at 844x390, a still every 0.5 s, to see the robot's glow before its burst.
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const [url = "http://localhost:5173/", out = "harness/evidence/T-460/stills2", level = "2"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.route(/play-counts/, (r) => r.abort());
await page.goto(url);
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.waitForTimeout(1500);
await page.evaluate(async ({ level }) => {
  const P = await import("/src/config/progress.js");
  P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, playMode: "levels", levels: "2".repeat(Number(level) - 1) }));
  window.__game.switchScene("versus", { level: Number(level) });
}, { level });
let shots = 0;
for (let i = 0; i < 400 && shots < 6; i += 1) {
  await page.waitForTimeout(40);
  const state = await page.evaluate(() => {
    const w = window.__game?.currentScene?.world;
    const b = w?.fighters?.find((f) => f.bot?.aiming);
    return b ? { charge: b.bot.charge } : null;
  });
  if (state && state.charge > 0.15) {
    await page.screenshot({ path: `${out}/l${level}-glow-${shots}.jpg`, quality: 85 });
    shots += 1;
    await page.waitForTimeout(250);
    await page.screenshot({ path: `${out}/l${level}-burst-${shots - 1}.jpg`, quality: 85 });
  }
}
console.log("errors", JSON.stringify(errors));
await browser.close();
