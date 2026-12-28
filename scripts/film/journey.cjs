// Film strips of the real game, for judging motion. Frames are exact: the page clock is paused and stepped.
// Needs a dev server: npx vite --port 5190 --strictPort. Settings by environment: GAME_URL, PLAYWRIGHT_DIR (folder of the playwright package), CHROME_PATH.
// node scripts/film/journey.cjs <outdir> <WxH> <seed> <step> [<step> ...]
//   seed: first | mid | rich
//   steps, in order:  tap=<control id>   down=<control id>   up   scene=<name>   film=<frames>x<ms>[@label]   flick=<x,y,x,y,ms>   again   wait=<ms>   shot=<name>   cold=<frames>x<ms>
//   cold: loads the page again and films the start in real time. Use it as the FIRST step only (before any tap or film).
//   tap/down/film stop the page clock and step it, so frame times are exact. Control ids: window.__game.currentScene.hitList().
// Writes <outdir>/<label>-<nnn>-<ms>.png at device scale 1.
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");
const BASE = process.env.GAME_URL || "http://localhost:5190";
const fs = require("fs");
const [out, size, seed, ...steps] = process.argv.slice(2);
const [w, h] = size.split("x").map(Number);
const SEEDS = {
  first: "{ tutorialDone: true }",
  mid: "{ tutorialDone: true, levels: '2332', coins: 240, stars: 27, matches: 9, wins: 5, heroWins: { dot: 5 }, unlocked: ['thing:moon'], goals: undefined }",
  rich: "{ tutorialDone: true, levels: '3'.repeat(37), coins: 940, stars: 250, matches: 80, wins: 60, heroWins: { dot: 30, zip: 12 }, botRank: 4 }",
};
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true, args: ["--use-angle=default", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const page = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: true })).newPage();
  await page.routeWebSocket(/.*/, () => {}); // no hot reload: other agents may edit sources while this films
  page.on("pageerror", (e) => console.log("PAGEERROR", e.message));
  page.on("console", (m) => { if (m.type() === "error" && !/404/.test(m.text())) console.log("CONSOLE", m.text().slice(0, 300)); });
  await page.clock.install();
  const ready = () => page.waitForFunction("window.__game && window.__game.currentScene && window.__game.currentSceneName", null, { timeout: 30000 });
  const skipFilm = () => page.evaluate(() => { if (window.__game.currentSceneName === "story_intro") window.__game.switchScene("menu"); });
  await page.goto(`${BASE}/`); await ready(); await skipFilm();
  await page.evaluate(`(async () => { const m = await import("/src/config/progress.js"); const o = ${SEEDS[seed] ?? SEEDS.mid}; const p = { ...m.createProgress(), ...o }; if (o.goals === undefined) delete p.goals; m.saveProgress({ ...m.createProgress(), ...Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined)) }); })()`);
  await page.reload(); await ready(); await skipFilm(); await page.waitForTimeout(2500);
  let paused = false; let n = 0; let clockMs = 0;
  const pause = async () => { if (!paused) { await page.clock.pauseAt(await page.evaluate("Date.now() + 400")); paused = true; } };
  const spot = (id) => page.evaluate((id) => { const s = window.__game.currentScene; const c = (s.hitList ? s.hitList() : s.controls).find((k) => k.id === id); if (!c) return null; const r = c.touch ?? c.rect; const t = s.transform; return [t.offsetX + (r.x + r.width / 2) * t.scale, t.offsetY + (r.y + r.height / 2) * t.scale]; }, id);
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, p) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: p ? [{ x: p[0], y: p[1] }] : [] });
  let last = null;
  for (const step of steps) {
    const [op, arg = ""] = step.split(/=(.*)/s);
    if (op === "cold") {
      const [frames, ms] = arg.split("x").map(Number);
      const t0 = Date.now();
      await page.goto(`${BASE}/`, { waitUntil: "commit" });
      for (let i = 0; i < frames; i += 1) {
        const at = Date.now() - t0;
        await page.screenshot({ path: `${out}/cold-${String(i).padStart(3, "0")}-${String(at).padStart(5, "0")}.png` });
        const left = ms - (Date.now() - t0 - at); if (left > 0) await page.waitForTimeout(left);
      }
      await ready(); await skipFilm(); await page.waitForTimeout(1500);
    } else if (op === "wait") { if (paused) await page.clock.runFor(Number(arg)); else await page.waitForTimeout(Number(arg)); clockMs += Number(arg); }
    else if (op === "shot") { await page.screenshot({ path: `${out}/${arg}.png` }); }
    else if (op === "scene") { await page.evaluate((s) => window.__game.switchScene(s), arg); clockMs = 0; }
    else if (op === "tap" || op === "down") {
      await pause();
      const p = await spot(arg);
      if (!p) { console.log("NO CONTROL", arg, await page.evaluate("window.__game.currentSceneName")); continue; }
      await touch("touchStart", p); last = p; clockMs = 0;
      if (op === "tap") { await page.clock.runFor(34); clockMs += 34; await touch("touchEnd"); }
    } else if (op === "flick") { // from x,y to x,y in design px, in ms: the finger leaves with its speed
      await pause();
      const [x1, y1, x2, y2, ms] = arg.split(",").map(Number);
      const t = await page.evaluate(() => { const { scale, offsetX, offsetY } = window.__game.currentScene.transform; return [scale, offsetX, offsetY]; });
      const css = (k) => [t[1] + (x1 + (x2 - x1) * k) * t[0], t[2] + (y1 + (y2 - y1) * k) * t[0]];
      await touch("touchStart", css(0));
      for (let i = 1; i <= 6; i += 1) { await page.clock.runFor(ms / 6); await touch("touchMove", css(i / 6)); }
      await touch("touchEnd"); clockMs = 0;
    } else if (op === "again") { // a second tap on the place of the last one, whatever stands there now
      await touch("touchStart", last); await page.clock.runFor(34); clockMs += 34; await touch("touchEnd");
    } else if (op === "up") { await touch("touchEnd"); }
    else if (op === "film") {
      await pause();
      const [spec, label = `f${n}`] = arg.split("@");
      const [frames, ms] = spec.split("x").map(Number);
      for (let i = 0; i < frames; i += 1) {
        await page.screenshot({ path: `${out}/${label}-${String(i).padStart(3, "0")}-${String(clockMs).padStart(5, "0")}.png` });
        await page.clock.runFor(ms); clockMs += ms;
      }
      n += 1;
      console.log("filmed", label, "now in", await page.evaluate("window.__game.currentSceneName"));
    }
  }
  await b.close();
})();
