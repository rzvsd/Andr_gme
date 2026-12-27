// A real match with the rival drawn as its haunt (eyes and grin only), for the look on a real map (T-485).
// node harness/evidence/T-485/matchshot.mjs gulp1 nap1 3 out.jpg [eyes] [grin]   (dev server on :5173)
// The match code is not changed: the page wraps the rival's view so it shows the haunt every tick, and keeps it near.
import { createRequire } from "node:module";
const require = createRequire("/home/user/Andr_gme/package.json");
const { chromium } = require("playwright");
const [me, rival, level, out, eyes = "1", grin = "1"] = process.argv.slice(2);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
p.on("pageerror", (e) => console.log("ERR", e.message));
await p.route(/play-counts/, (r) => r.abort());
await p.clock.install();
await p.goto(`http://localhost:5173/?fighters=${me},${rival}`);
await p.clock.pauseAt(Date.now() + 500);
const run = async (ms) => { for (let t = 0; t < ms; t += 33) await p.clock.runFor(33); };
await run(1500); await new Promise((r) => setTimeout(r, 3000)); await run(500);
await p.evaluate((n) => window.__game.switchScene("versus", { level: n }), +level);
await run(800); await new Promise((r) => setTimeout(r, 5000)); await run(3500);
const ok = await p.evaluate(([e, g]) => {
  const w = window.__game.currentScene.world;
  const f = w?.fighters?.find((x) => x !== w.p1);
  if (!f) return false;
  const end = f.view.endStep;
  f.view.endStep = (...a) => { if (window.__near !== false) Object.assign(f, { x: w.p1.x + 6.5, y: w.p1.y, vx: 0, vy: 0 }); end(...a); f.view.rig.root.visible = true; f.view.rig.setHaunt({ eyes: e, grin: g }); };
  return true;
}, [+eyes, +grin]);
await run(1200);
await p.screenshot({ path: out, type: "jpeg", quality: 88 });
console.log(ok ? "ok" : "no world", out);
await b.close();
