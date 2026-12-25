// T-384 stills at 844x390 (dev server must run: npm run dev -- --port 5173).
// node harness/evidence/T-384/stills.mjs [url] [outDir]
// Result after a lost level (COINS FOR TRYING), Result after a first win with a medal, Workshop with a hero past its
// first steps, and the medal shelf (ui/medalShelf.js) painted on a page-sized canvas.
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
const { chromium } = playwright;

const [url = "http://localhost:5173/", out = "harness/evidence/T-384"] = process.argv.slice(2);
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 2 });
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.goto(url);
await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
await page.waitForTimeout(2500);

async function result(name, seed, match) {
  await page.evaluate(async ({ seed, match }) => {
    const P = await import("/src/config/progress.js");
    const before = P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, ...seed });
    const { state, summary } = P.recordMatch(before, match);
    P.saveProgress(state);
    window.__game.switchScene("game_over", { mode: "versus", progress: summary, daily: false, map: "tower", botRank: 0, rounds: match.rounds, level: match.level && { n: match.level.n, ease: 0 }, botKeys: ["clunk"], botKey: "clunk", versus: { winnerIndex: match.won ? 0 : 1 } });
  }, { seed, match });
  await page.waitForTimeout(6000);
  await page.screenshot({ path: `${out}/${name}.png` });
}

await result("result-loss", { levels: "3333331", wins: 9, matches: 14, medals: ["firstWin"] }, { won: false, playerScore: 1, botScore: 3, rounds: [true, false, false, false], botHero: "clunk", level: { n: 8, rank: 1 }, map: "tower" });
await result("result-first-win-medal", { matches: 0 }, { won: true, playerScore: 3, botScore: 1, rounds: [true, false, true, true], botHero: "clunk", level: { n: 1, rank: 0 }, map: "tower" });

await page.evaluate(async () => {
  const P = await import("/src/config/progress.js");
  const s = P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, levels: "3".repeat(25), coins: 5000, medals: [], upgrades: { dot: { power: 12, charge: 4, hearts: 1, speed: 3 } } });
  P.saveProgress(s);
  window.__game.switchScene("workshop", { tab: "upgrades", hero: "dot" });
});
await page.waitForTimeout(4000);
await page.screenshot({ path: `${out}/workshop-past-first-steps.png` });

await page.evaluate(async () => {
  const P = await import("/src/config/progress.js");
  const { paintMedalShelf } = await import("/src/ui/medalShelf.js");
  const save = P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, matches: 37, wins: 21, flawless: 2, levels: "3".repeat(14), dailyPlays: 3, goalsDone: 10, eggs: ["tower.mug"], medals: undefined });
  const c = document.createElement("canvas");
  c.width = 844 * 2; c.height = 390 * 2;
  Object.assign(c.style, { position: "fixed", left: 0, top: 0, width: "844px", height: "390px", zIndex: 99, background: "#0b1020" });
  document.body.appendChild(c);
  const ctx = c.getContext("2d");
  ctx.scale(2, 2);
  ctx.fillStyle = "#0b1020"; ctx.fillRect(0, 0, 844, 390);
  const kit = window.__game.currentScene ?? window.__game.scene;
  ctx.fillStyle = "#e8ecf4"; ctx.font = "bold 16px Inter, Arial"; ctx.fillText(`MEDALS ${save.medals.length} / 12`, 48, 44);
  paintMedalShelf(kit, ctx, { x: 48, y: 64, width: 748, height: 300 }, save);
});
await page.waitForTimeout(300);
await page.screenshot({ path: `${out}/medal-shelf.png` });
console.log(JSON.stringify({ errors }));
await browser.close();
