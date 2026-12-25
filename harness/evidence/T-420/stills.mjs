// T-420 stills at 844x390 (dev server on port 5173): the gentle first levels, the player's own blaster in hand, a later
// hero's hearts and the fair start in the Workshop, and the level map with TRAINEE / NOVICE names.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
const { chromium } = pw;
const [url = "http://localhost:5173/", out = "harness/evidence/T-420/stills"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
await page.goto(url);
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.waitForTimeout(2500);
async function open(save, scene, payload, waits, name) {
  await page.evaluate(async ({ save, scene, payload }) => {
    const P = await import("/src/config/progress.js");
    P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, playMode: "levels", ...save }));
    window.__game.switchScene(scene, payload);
  }, { save, scene, payload });
  let at = 0;
  for (const [ms, tag] of waits) { await page.waitForTimeout(ms - at); at = ms; await page.screenshot({ path: `${out}/${name}${tag}.jpg`, quality: 80 }); }
}
const info = () => page.evaluate(() => { const w = window.__game.currentScene?.world ?? window.__game.scene?.world; return w ? { weapon: w.p1.weapon, hp: w.p1.maxHp, bots: w.bots.map((b) => ({ hp: b.maxHp, rank: +b.rank.toFixed(2), weapon: b.weapon })) } : null; });
await open({ levels: "3" }, "versus", { level: 2 }, [[3500, ""]], "match-level-2-own-blaster");
console.log("level 2", JSON.stringify(await info()));
await open({ levels: "3".repeat(30), upgrades: { dot: { power: 3, charge: 3, hearts: 2, speed: 3 } } }, "versus", { level: 31 }, [[3500, ""]], "match-level-31");
console.log("level 31 as dot", JSON.stringify(await info()));
await open({ levels: "3".repeat(30), upgrades: { dot: { power: 3, charge: 3, hearts: 2, speed: 3 } }, equipped: { hero: "gulp" } }, "workshop", { tab: "upgrades", hero: "gulp" }, [[3000, ""]], "workshop-gulp-fair-start");
await open({ levels: "3".repeat(4) }, "levels", undefined, [[3500, ""]], "levels-island-1");
console.log("errors", JSON.stringify(errors));
await browser.close();
