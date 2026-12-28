// Joins the built pictures of the intro film (scripts/film/blender/make.py) with its words, title and cracked screen
// (src/film/smile.js) into a video. With the dev server running:
//   node scripts/film/intro-record.cjs pictures_dir out.mp4 [--from 0] [--to end] [--w 1280] [--h 592] [--port 5173]
//                                      [--wordless]  (no words: for people who judge the pictures alone)
//                                      [--stills 2,5.5,9]  (writes JPEG files next to out instead of a video)
const { chromium } = require('playwright');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const arg = (name, or) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? or : process.argv[i + 1]; };

(async () => {
  const [dir, out] = process.argv.slice(2);
  if (!dir || !out) { console.error('usage: node scripts/film/intro-record.cjs pictures_dir out.mp4'); process.exit(1); }
  const W = Number(arg('w', 1280)), H = Number(arg('h', 592)), FPS = 24;
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  page.on('pageerror', (e) => console.log('PAGE ERROR', String(e).slice(0, 600)));
  await page.goto(`http://localhost:${arg('port', 5173)}/film-lab.html?w=${W}&h=${H}`);
  await page.waitForFunction(() => window.film && (window.film.done || window.film.error), null, { timeout: 60000 });
  const length = await page.evaluate(() => window.film.length);
  const options = { without: process.argv.includes('--wordless') };
  const frame = async (i) => {
    const file = path.join(dir, `${String(i).padStart(5, '0')}.jpg`);
    const url = fs.existsSync(file) ? `data:image/jpeg;base64,${fs.readFileSync(file).toString('base64')}` : '';
    const jpg = await page.evaluate(([t, u, o]) => window.film.frame(t, u, o), [i / FPS, url, options]);
    return Buffer.from(jpg.slice(jpg.indexOf(',') + 1), 'base64');
  };
  const stills = arg('stills', '');
  if (stills) {
    for (const t of stills.split(',')) fs.writeFileSync(`${out}-${t}.jpg`, await frame(Math.round(Number(t) * FPS)));
  } else {
    const from = Math.round(Number(arg('from', 0)) * FPS), to = Math.round(Number(arg('to', length)) * FPS);
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let i = from; i < to; i += 1) if (!ff.stdin.write(await frame(i))) await new Promise((r) => ff.stdin.once('drain', r));
    ff.stdin.end();
    await new Promise((r) => ff.on('close', r));
  }
  await browser.close();
})();
