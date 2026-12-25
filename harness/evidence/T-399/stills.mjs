// T-399 stills at 844x390 (the dev server is started by the caller on port 5173).
// node harness/evidence/T-399/stills.mjs [url] [outDir]
// The joined game: the medal wing of the hall, a beaten champion in the hall, played and upgraded, the ticket of a
// champion that waits for upgrades, the champion entrance in the match, and the one health bar past 10 hit points.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
const { chromium } = playwright;

const [url = "http://localhost:5173/", out = "harness/evidence/T-399/stills"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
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
  for (const [ms, tag] of waits) {
    await page.waitForTimeout(ms - at);
    at = ms;
    await page.screenshot({ path: `${out}/${name}${tag}.png` });
  }
}
const say = async (label) => console.log(label, JSON.stringify(await page.evaluate(() => (window.__kitLog ?? []).slice(-60).map((e) => e.text).filter(Boolean))));

const beaten10 = { levels: "3".repeat(10), coins: 900, wins: 10, matches: 12 };
await open({ ...beaten10, medals: ["firstWin", "perfect", "champion"], flawless: 3 }, "hall", { tab: "medals" }, [[3000, ""]], "hall-medals");
await say("hall-medals");
await open(beaten10, "hall", { hero: "krag" }, [[3000, ""]], "hall-champion-beaten");
await say("hall-champion");
const krag = { ...beaten10, equipped: { hero: "krag" } };
await open(krag, "workshop", { tab: "upgrades" }, [[3000, ""]], "workshop-krag");
await say("workshop-krag");
await open({ ...krag, coins: 0, upgrades: { krag: { power: 2, charge: 1, hearts: 1 } } }, "workshop", { tab: "upgrades" }, [[3000, ""]], "workshop-krag-upgraded");
await open({ levels: "3".repeat(9), coins: 540 }, "levels", undefined, [[3500, ""]], "ticket-champion-waits");
await say("ticket-waits");
await open({ levels: "3".repeat(9), upgrades: { dot: { power: 2, charge: 1, hearts: 1 } } }, "levels", undefined, [[3500, ""]], "ticket-champion-ready");
await say("ticket-ready");
await open({ levels: "3".repeat(9), upgrades: { dot: { power: 2, charge: 1, hearts: 1 } } }, "versus", { level: 10 }, [[700, "-0.7s"], [1600, "-1.6s"], [3000, "-3s"], [6000, "-6s"]], "match-champion-entrance");
await open({ levels: "3".repeat(49), upgrades: { dot: { power: 30, charge: 30, hearts: 20, speed: 30 } } }, "versus", { level: 50 }, [[3500, ""], [9000, "-9s"]], "match-25-hearts");
await open({ ...krag, levels: "3".repeat(10) }, "versus", { level: 11 }, [[3500, ""], [8000, "-8s"]], "match-as-krag");
console.log("errors", JSON.stringify(errors));
await browser.close();
