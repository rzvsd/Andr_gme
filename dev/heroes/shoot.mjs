// Draws check sheets to PNG with a headless browser.
//   node dev/heroes/shoot.mjs --out <dir> --hero shark --views poses,turn,small,big
//   node dev/heroes/shoot.mjs --out <dir> --views line,line:black [--heroes shark,cat]
// Playwright is not a project dependency: PLAYWRIGHT_DIR names a folder whose node_modules has it. CHROME_BIN: the browser file, if needed.
import { createServer } from "node:http"; import { readFile, mkdir } from "node:fs/promises"; import { createRequire } from "node:module"; import { dirname, join, normalize } from "node:path"; import { fileURLToPath } from "node:url";
import { bakeAll } from "./bake.mjs"; import { IDS } from "./roster.js";
const T0 = performance.now(), lap = (n) => console.log(`  ${n} at ${((performance.now() - T0) / 1000).toFixed(1)} s`);
const here = dirname(fileURLToPath(import.meta.url)), arg = (n, d) => { const i = process.argv.indexOf(`--${n}`); return i < 0 ? d : process.argv[i + 1]; };
const out = arg("out", "."), hero = arg("hero", "shark"), heroes = arg("heroes", ""), views = arg("views", "poses").split(",");
await mkdir(out, { recursive: true });
const cache = join(out, "baked"); if (views.some((v) => !/^(line|acts|blind)/.test(v))) await bakeAll([hero], cache); if (views.some((v) => /^(line|acts|blind)/.test(v))) await bakeAll(heroes ? heroes.split(",") : IDS, cache);
const { chromium } = createRequire(join(process.env.PLAYWRIGHT_DIR, "x.js"))("playwright");
const types = { ".js": "text/javascript", ".html": "text/html" };
const srv = createServer(async (q, r) => { try { const p = normalize(decodeURIComponent(q.url.split("?")[0])).replace(/^([\\/]|\.\.)+/, ""); const b = await readFile(p.startsWith("baked") ? join(out, p) : join(here, p)); r.writeHead(200, { "content-type": types[p.slice(p.lastIndexOf("."))] ?? "application/octet-stream" }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, "127.0.0.1");
await new Promise((r) => srv.on("listening", r)); 
const b = await chromium.launch({ executablePath: process.env.CHROME_BIN, args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
lap("browser open"); let bad = 0;
await Promise.all(views.map(async (v) => {
  const [view, flag] = v.split(":"), p = await b.newPage({ viewport: { width: 1640, height: 1120 } });
  p.on("pageerror", (e) => console.log("page error:", e.message));
  await p.goto(`http://127.0.0.1:${srv.address().port}/sheet.html?hero=${hero}&view=${view}${heroes ? `&heroes=${heroes}` : ""}${flag ? `&${flag}` : ""}`);
  await p.waitForFunction("window.__done", null, { timeout: 60000 });
  const d = await p.evaluate("window.__done"), f = join(out, `${/line|acts|blind/.test(view) ? "all" : hero}-${view}${flag ? `-${flag.replace("mode=", "")}` : ""}.png`);
  if (d.ok) await p.locator("canvas").screenshot({ path: f }); else bad = 1;
  console.log(d.ok ? `${f}  ${d.ms} ms` : `FAILED ${v}: ${d.error}`);
}));
lap("pictures done"); srv.closeAllConnections(); srv.close(); await Promise.race([b.close(), new Promise((r) => setTimeout(r, 1500))]); lap("closed"); process.exit(bad);
