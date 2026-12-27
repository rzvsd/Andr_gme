// Films the intro film (film-lab.html) by stepping its clock, one picture at a time, and hands the pictures to ffmpeg.
// With the dev server running:
//   node scripts/film/intro-record.cjs out.mp4 [--w 1688] [--h 780] [--fps 30] [--from 0] [--to <end>] [--crf 17] [--port 5173]
// The film has no clock of its own: every picture is drawn from its time alone, so the result is the same on any machine.
const { chromium } = require('playwright');
const { spawn } = require('child_process');

const args = process.argv.slice(2);
const out = args[0];
const opt = (name, fallback) => { const i = args.indexOf(`--${name}`); return i > 0 ? Number(args[i + 1]) : fallback; };
if (!out) { console.error('usage: node scripts/film/intro-record.cjs out.mp4 [--w 1688 --h 780 --fps 30 --from 0 --to 43.5 --crf 17]'); process.exit(1); }

(async () => {
  const w = opt('w', 1688), h = opt('h', 780), fps = opt('fps', 30), crf = opt('crf', 17);
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e).slice(0, 600)));
  await page.goto(`http://localhost:${opt('port', 5173)}/film-lab.html?w=${w}&h=${h}&t=0`);
  await page.waitForFunction(() => window.film && (window.film.done || window.film.error), null, { timeout: 180000 });
  const state = await page.evaluate(() => ({ error: window.film.error ?? null, duration: window.film.duration }));
  if (state.error) { console.error(state.error); await browser.close(); process.exit(1); }
  const from = opt('from', 0), to = Math.min(opt('to', state.duration), state.duration);
  const count = Math.round((to - from) * fps);
  const ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  const closed = new Promise((resolve) => ffmpeg.on('close', resolve));
  const t0 = Date.now();
  for (let i = 0; i < count; i += 1) {
    const data = await page.evaluate((t) => { window.film.seek(t); return document.getElementById('film').toDataURL('image/jpeg', 0.95); }, from + i / fps);
    if (!ffmpeg.stdin.write(Buffer.from(data.slice(data.indexOf(',') + 1), 'base64'))) await new Promise((resolve) => ffmpeg.stdin.once('drain', resolve));
    if (i % 60 === 59) console.log(`${i + 1}/${count} pictures, ${((Date.now() - t0) / (i + 1)).toFixed(0)} ms each`);
  }
  ffmpeg.stdin.end();
  const code = await closed;
  await browser.close();
  for (const e of [...new Set(errors)].slice(0, 8)) console.log('PAGE ERROR', e);
  console.log(`${out}: ${count} pictures, ${(count / fps).toFixed(1)} s, ffmpeg ${code === 0 ? 'ok' : `failed (${code})`}`);
  process.exit(code === 0 && !errors.length ? 0 : 1);
})();
