// T-421 stills at 844x390 (dev server on port 5173): the weapons the player keeps.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";
const require = createRequire(import.meta.url);
let pw; try { pw = require("playwright"); } catch { pw = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
const { chromium } = pw;
const [url = "http://localhost:5173/", out = "harness/evidence/T-421/stills"] = process.argv.slice(2);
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
const world = () => page.evaluate(() => { const w = window.__game.currentScene.world; return { weapon: w.p1.weapon, uses: w.p1.uses, own: w.p1.own, hp: w.bots.map((b) => b.hp + "/" + b.maxHp) }; });
const full = { power: 3, charge: 3, hearts: 1, speed: 3 };
const far = { levels: "3".repeat(24), coins: 1300, upgrades: { dot: { power: 1 } }, arms: { twin: 3 }, arm: "twin" };
await open({ ...far, levels: "3".repeat(24) }, "workshop", { tab: "upgrades" }, [[3500, ""]], "upgrades");
await open(far, "workshop", { tab: "arms" }, [[3500, ""]], "arms");
await open({ ...far, coins: 90, levels: "33" }, "workshop", { tab: "arms" }, [[3500, ""]], "arms-early");
await open({ ...far, upgrades: { dot: full } }, "workshop", { tab: "upgrades" }, [[3000, ""]], "upgrades-full");
await open({ ...far, levels: "3".repeat(10), equipped: { hero: "krag" } }, "workshop", { tab: "arms" }, [[3000, ""]], "arms-champion");
await open({ ...far, levels: "3".repeat(26) }, "versus", { level: 27 }, [[4500, ""]], "match");
console.log(JSON.stringify(await world()));
const hit = await page.evaluate(() => { const w = window.__game.currentScene.world, b = w.bots[0], p = w.p1; w.setLit(true); b.skill = { ...b.skill, hesitate: 1, dodge: 0 }; b.x = p.x + p.facing * 3; b.y = p.y; b.vx = 0; return true; });
await page.keyboard.down("KeyF"); await page.waitForTimeout(120); await page.keyboard.up("KeyF"); await page.waitForTimeout(400);
console.log(JSON.stringify(await world()));
await page.screenshot({ path: `${out}/match-hit.jpg`, quality: 80 });
await page.waitForTimeout(3300);
console.log("after a reload", JSON.stringify(await world()));
console.log("errors", JSON.stringify(errors));
await browser.close();
