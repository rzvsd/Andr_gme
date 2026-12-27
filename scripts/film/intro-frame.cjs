// One picture of the intro film (film-lab.html), with the dev server running: node scripts/film/intro-frame.cjs out.jpg "shot=bite&u=.75" [w h]
const { chromium } = require('playwright');
(async () => {
  const [out, query, w = 1688, h = 780] = process.argv.slice(2);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: Number(w), height: Number(h) }, deviceScaleFactor: 1 });
  const logs = [];
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') logs.push(m.text().slice(0, 600)); });
  page.on('pageerror', (e) => logs.push('PAGEERROR ' + String(e).slice(0, 800)));
  const t0 = Date.now();
  await page.goto(`http://localhost:5173/film-lab.html?w=${w}&h=${h}&${query}`);
  await page.waitForFunction(() => window.film && (window.film.done || window.film.error), null, { timeout: 180000 }).catch((e) => logs.push('TIMEOUT ' + e.message.slice(0, 100)));
  const err = await page.evaluate(() => window.film && window.film.error);
  if (err) logs.push('FILM ERROR ' + err);
  const data = await page.evaluate(() => document.getElementById('film').toDataURL('image/jpeg', 0.93));
  require('fs').writeFileSync(out, Buffer.from(data.split(',')[1], 'base64'));
  console.log(`${out} ${Date.now() - t0}ms`);
  for (const l of [...new Set(logs)].slice(0, 12)) console.log('LOG', l);
  await browser.close();
})();
