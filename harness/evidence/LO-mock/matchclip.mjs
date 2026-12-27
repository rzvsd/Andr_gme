import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const require = createRequire("/home/user/Andr_gme/package.json");
const { chromium } = require("playwright");
const [fighters, level, out, frames = "100"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.route(/play-counts/, (r) => r.abort());
await p.clock.install();
await p.goto(`http://localhost:5173/?fighters=${fighters}`);
await p.clock.pauseAt(Date.now() + 500);
const run = async (ms) => { for (let t = 0; t < ms; t += 33) await p.clock.runFor(33); };
await run(1500); await new Promise((r) => setTimeout(r, 3000)); await run(500);
await p.evaluate((n) => window.__game.switchScene("versus", { level: n }), +level);
await run(800); await new Promise((r) => setTimeout(r, 4000)); await run(3500);
const dir = `/tmp/lo/mf-${Date.now()}`; mkdirSync(dir);
const plan = { 8: ["press", "KeyF"], 22: ["down", "ArrowRight"], 40: ["press", "Space"], 52: ["up", "ArrowRight"], 58: ["press", "KeyF"], 72: ["down", "ArrowLeft"], 86: ["up", "ArrowLeft"], 90: ["press", "KeyF"] };
for (let i = 0; i < +frames; i += 1) {
  const a = plan[i]; if (a) await p.keyboard[a[0]](a[1]);
  await p.clock.runFor(33);
  await p.screenshot({ path: `${dir}/${String(i).padStart(4, "0")}.jpg`, type: "jpeg", quality: 85 });
}
await b.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", `${dir}/%04d.jpg`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "23", "-movflags", "+faststart", out]);
for (const f of ["0000", "0010", "0060", "0092"]) execFileSync("cp", [`${dir}/${f}.jpg`, out.replace(/\.mp4$/, `-${f}.jpg`)]);
rmSync(dir, { recursive: true });
console.log("ok", out);
