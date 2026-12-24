// node scripts/film/audit.cjs <WxH> [screen/state ...]   (no states: all of dev/screens.html)
// Reads the kit log of a page at rest and lists every text that leaves the box it belongs to, lies over another text or
// is smaller than 11 px. Needs a dev server: npx vite --port 5190 --strictPort. Settings by environment as screen.cjs.
const { chromium } = require(process.env.PLAYWRIGHT_DIR || "playwright");
const BASE = process.env.GAME_URL || "http://localhost:5190";
const [size, ...asked] = process.argv.slice(2);
const [width, height] = size.split("x").map(Number);
const EDGE = 2; // design px a text may come to the edge of its box
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {}), headless: true });
  const page = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor: 1 })).newPage();
  await page.routeWebSocket(/.*/, () => {});
  const open = async (screen, state) => {
    await page.goto(`${BASE}/dev/screens.html?screen=${screen}&state=${state}`);
    await page.waitForFunction("window.__screens && window.__screens.ready", null, { timeout: 60000 });
  };
  let shots = asked;
  if (!shots.length) {
    await open("menu", "first");
    shots = await page.evaluate("Object.entries(window.__screens.list ?? {}).flatMap(([s, states]) => states.map((x) => `${s}/${x}`))");
  }
  let found = 0;
  for (const shot of shots) {
    const [screen, state] = shot.split("/");
    await open(screen, state);
    await page.waitForTimeout(1200);
    const error = await page.evaluate("window.__screens.error");
    if (error) {
      found += 1;
      console.log(`${size} ${shot}  not opened: ${error.split("\n")[0]}`);
      continue;
    }
    const bad = await page.evaluate((edge) => {
      const log = (window.__kitLog ?? []).filter((e) => e.text && e.rect);
      const say = (r) => [r.x, r.y, r.width, r.height].map((n) => Math.round(n)).join(",");
      const out = [];
      log.forEach((e, i) => {
        const { rect: r, owner: o } = e;
        if (e.realPx < 10.95) out.push(`small ${e.realPx.toFixed(1)}: ${e.text}`);
        if (r.x < 0 || r.x + r.width > 891) out.push(`off the screen: ${e.text} ${say(r)}`);
        if (o && (r.x < o.x + edge || r.x + r.width > o.x + o.width - edge)) out.push(`out of its box: ${e.text} ${say(r)} in ${say(o)}`);
        for (const f of log.slice(i + 1)) {
          const w = Math.min(r.x + r.width, f.rect.x + f.rect.width) - Math.max(r.x, f.rect.x);
          const h = Math.min(r.y + r.height, f.rect.y + f.rect.height) - Math.max(r.y, f.rect.y);
          if (w > 1 && h > 3) out.push(`over another: ${e.text} | ${f.text} ${Math.round(w)}x${Math.round(h)}`);
        }
      });
      return out;
    }, EDGE);
    found += bad.length;
    for (const line of bad) console.log(`${size} ${shot}  ${line}`);
  }
  console.log(`${size}: ${shots.length} pages, ${found} finding(s)`);
  await b.close();
})();
