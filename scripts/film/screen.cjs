// node scripts/film/screen.cjs <outdir> <WxH> <screen/state[:wait]> ...
// Needs a dev server: npx vite --port 5190 --strictPort. Settings by environment: GAME_URL, PLAYWRIGHT_DIR (folder of the playwright package), CHROME_PATH.
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");
const BASE = process.env.GAME_URL || "http://localhost:5190";
const [out, size, ...shots] = process.argv.slice(2);
const [w, h] = size.split("x").map(Number);
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true, args: ["--use-angle=default", "--enable-gpu", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
  for (const s of shots) {
    const [path, extra] = s.split(":");
    const [screen, state] = path.split("/");
    const page = await ctx.newPage();
    await page.routeWebSocket(/.*/, () => {}); // no hot reload: other agents may edit sources while this films
  page.on("pageerror", (e) => console.log("PAGEERROR", s, e.message));
    page.on("console", (m) => { if (m.type() === "error") console.log("CONSOLE", s, m.text().slice(0, 300)); });
    await page.goto(`${BASE}/dev/screens.html?screen=${screen}&state=${state}`);
    await page.waitForFunction("window.__screens && window.__screens.ready", null, { timeout: 60000 });
    const err = await page.evaluate("window.__screens.error");
    if (err) console.log("ERR", s, err);
    await page.waitForTimeout(Number(extra) || 1500);
    await page.screenshot({ path: `${out}/${screen}-${state}-${w}.png` });
    console.log("ok", s);
    await page.close();
  }
  await b.close();
})();
