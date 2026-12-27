import { createRequire } from "node:module";
import { mkdirSync, writeFileSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
const require = createRequire("/home/user/Andr_gme/package.json");
const { chromium } = require("playwright");
const [query, out, w = "1500", h = "640", frames = "120"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: +w, height: +h } });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.goto(`http://localhost:5173/harness/evidence/LO-mock/lab.html?live=0&w=${w}&h=${h}&${query}`);
await p.waitForFunction(() => window.__ready && window.__ready(), null, { timeout: 30000 });
await p.waitForTimeout(1500);
await p.evaluate(() => window.__tick(60));
const dir = `/tmp/lo/frames-${Date.now()}`; mkdirSync(dir);
for (let i = 0; i < +frames; i += 1) {
  const ev = i === 40 ? "win" : i === 100 ? "hit" : "";
  const data = await p.evaluate((ev) => { if (ev === "win") window.__win(); else if (ev === "hit") window.__hit(); window.__tick(1); window.__tick(1); return document.getElementById("c").toDataURL("image/jpeg", 0.9); }, ev);
  writeFileSync(`${dir}/${String(i).padStart(4, "0")}.jpg`, Buffer.from(data.split(",")[1], "base64"));
}
await b.close();
execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", `${dir}/%04d.jpg`, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "24", "-movflags", "+faststart", out]);
execFileSync("cp", [`${dir}/0030.jpg`, out.replace(/\.mp4$/, ".jpg")]);
rmSync(dir, { recursive: true });
console.log("ok", out);
