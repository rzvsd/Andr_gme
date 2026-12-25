// T-384: the lines of the upgrade cards stay inside their cards (10 px in, where the price key ends) at far steps, in the real browser (window.__kitLog).
// node harness/evidence/T-384/card-width.mjs [url]   (dev server running)
import { createRequire } from "node:module";
import { execSync } from "node:child_process";

const require = createRequire(import.meta.url);
let playwright;
try { playwright = require("playwright"); } catch { playwright = require(`${execSync("npm root -g").toString().trim()}/playwright`); }
const [url = "http://localhost:5173/"] = process.argv.slice(2);
const browser = await playwright.chromium.launch();
let bad = 0;
for (const [width, height] of [[800, 360], [844, 390], [891, 411]]) {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(url);
  await page.waitForFunction(() => window.__game, null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  for (const st of [3, 4, 9, 30, 200]) {
    const over = await page.evaluate(async (st) => {
      const P = await import("/src/config/progress.js");
      P.saveProgress(P.normalizeProgress({ ...P.createProgress(), tutorialDone: true, coins: 99, medals: [], upgrades: { dot: { power: st, charge: st, hearts: Math.min(st, 95), speed: st } } }));
      window.__game.switchScene("workshop", { tab: "upgrades", hero: "dot" });
      await new Promise((r) => setTimeout(r, 1200));
      const scene = window.__game.currentScene ?? window.__game.scenes?.workshop;
      const cards = scene.box.items.map((it) => it.rect);
      return (window.__kitLog ?? []).filter((e) => e.owner && cards.some((c) => c.x === e.owner.x && c.y === e.owner.y)).map((e) => ({ text: e.text, over: +(e.rect.x + e.rect.width - (e.owner.x + e.owner.width - 10)).toFixed(1) }));
    }, st);
    const worst = over.reduce((m, e) => (e.over > m.over ? e : m), { over: -Infinity });
    console.log(`${width}x${height} step ${st}: ${over.length} lines, worst ${worst.text} ${worst.over > 0 ? `${worst.over} px past the padding` : "inside"}`);
    if (worst.over > 1) bad += 1; // a pixel of type, as the FULL key always had
  }
  await page.close();
}
await browser.close();
console.log(bad ? `FAIL: ${bad}` : "PASS");
