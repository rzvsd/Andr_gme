// Renders the sound of the intro film (src/film/score.js) to a WAV file. With the dev server running:
//   node scripts/film/intro-sound.cjs out.wav
const { chromium } = require('playwright');
(async () => {
  const out = process.argv[2];
  if (!out) { console.error('usage: node scripts/film/intro-sound.cjs out.wav'); process.exit(1); }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 422, height: 195 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 600)));
  await page.goto('http://localhost:5173/film-lab.html?w=422&h=195&t=0');
  await page.waitForFunction(() => window.film && (window.film.done || window.film.error), null, { timeout: 180000 });
  const wav = await page.evaluate(() => window.film.sound());
  require('fs').writeFileSync(out, Buffer.from(wav, 'base64'));
  console.log(`${out}: ${(wav.length * 0.75 / 1e6).toFixed(1)} MB`);
  await browser.close();
})();
