// Verifier, T-205: frame time before and after, paired. Both versions are open at once in two Chromes and take turns in
// short blocks, so a load on the machine hits both. node try-1-verify-times.mjs <folder with the code before> [angle] [blocks]
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const [before, angle = "d3d11", blocks = "40"] = process.argv.slice(2);
const DIR = "harness/evidence/T-205";
const setup = readFileSync(`${DIR}/browser.mjs`, "utf8").match(/async function setup\(\) \{[\s\S]*?\n\}\n/)[0];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const kids = [];
async function open(root, n) {
  const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--config", `${DIR}/vite.mjs`], { stdio: "ignore", env: { ...process.env, ...(root ? { T205_ROOT: root } : {}) } });
  kids.push(vite);
  const port = 9800 + (process.pid % 90) * 2 + n;
  const gl = angle === "swiftshader" ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] : [`--use-angle=${angle}`, "--ignore-gpu-blocklist"];
  kids.push(spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${port}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t205v-"))}`, "--no-first-run", "--window-size=844,390", ...gl, "about:blank"], { stdio: "ignore" }));
  const get = async (f) => { for (let i = 0; i < 150; i += 1) { const v = await f().catch(() => null); if (v) return v; await wait(200); } throw new Error("timeout"); };
  await get(async () => (await fetch("http://127.0.0.1:5187/")).ok);
  const url = await get(async () => (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((p) => p.type === "page")?.webSocketDebuggerUrl);
  const ws = new WebSocket(url);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pending = new Map();
  ws.addEventListener("message", (m) => { const msg = JSON.parse(m.data); pending.get(msg.id)?.(msg); pending.delete(msg.id); });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description); return r.result?.result?.value; };
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  // The dev client must not see its server stop: it would reload the page with the other version.
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: "window.WebSocket = class { addEventListener() {} close() {} send() {} };" });
  await send("Page.navigate", { url: "http://127.0.0.1:5187/?fighters=taper,bonkle" });
  await get(() => evaluate("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)"));
  await wait(2000);
  await evaluate(`(${setup})()`);
  await evaluate(`T.match(); T.block = (n, read) => { T.place(); T.s.keys.clear(); T.s.keys.add("ArrowRight"); const t = performance.now(); for (let i = 0; i < n; i += 2) { T.frames(2); if (read) T.g.ctx.getImageData(0, 0, 1, 1); } return (performance.now() - t) / n; }; 1`);
  const alphaUsed = await evaluate("T.s.world.render.length + ' ' + T.s.world.render.toString().includes('draw(alpha)')");
  vite.kill(); // the page is loaded; the port is free for the other version
  for (let i = 0; i < 50 && (await fetch("http://127.0.0.1:5187/").then(() => true, () => false)); i += 1) await wait(200);
  return { evaluate, alphaUsed };
}
const med = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
try {
  const order = process.env.ORDER ?? "normal"; // swap: the new code opens first. same: the old code twice, a control
  const first = await open(order === "swap" ? null : before, 0);
  const second = await open(order === "normal" ? null : before, 1);
  const [old, now] = order === "swap" ? [second, first] : [first, second];
  console.log("order", order);
  console.log("before draws with alpha:", old.alphaUsed, "| after:", now.alphaUsed, "| angle", angle);
  const size = angle === "swiftshader" ? 4 : 60;
  for (const [name, n, read] of (process.env.ONLY === "frame" ? (l) => l.slice(0, 1) : (l) => l)([["whole frame (picture done)", size, true], ["script only (WebGL draw off)", 600, false]])) {
    if (!read) for (const p of [old, now]) await p.evaluate("T.seen.renderer.render = () => {}; 1");
    for (const p of [old, now]) for (let i = 0; i < 4; i += 1) await p.evaluate(`T.block(${n}, ${read})`);
    const a = [], b = [];
    for (let i = 0; i < +blocks; i += 1) for (const [p, l] of i % 2 ? [[old, a], [now, b]] : [[now, b], [old, a]]) l.push(await p.evaluate(`T.block(${n}, ${read})`));
    console.log(`${name}: ${blocks} pairs of ${n} frames | median ms before ${med(a).toFixed(3)} after ${med(b).toFixed(3)} ratio ${(med(b) / med(a)).toFixed(3)} | median of pair ratios ${med(b.map((v, i) => v / a[i])).toFixed(3)} | fastest before ${Math.min(...a).toFixed(3)} after ${Math.min(...b).toFixed(3)}`);
  }
  console.log("at the end, draws with alpha: before", await old.evaluate("T.s.world.render.toString().includes('draw(alpha)')"), "after", await now.evaluate("T.s.world.render.toString().includes('draw(alpha)')"));
} finally { for (const k of kids) k.kill(); }
process.exit();
