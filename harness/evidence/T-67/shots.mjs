// T-67 screenshots at 844x390, dpr 1: lit and dark per map, with a fixed Math.random seed and a fixed step count,
// so a run before and a run after the move can be compared pixel by pixel.
// node harness/evidence/T-67/shots.mjs [url] [outDir] [prefix] [comparePrefix]
// With comparePrefix, each new shot is compared with `${comparePrefix}-<name>` and the count of changed pixels is logged.
// Starts a headless Chrome with a fresh profile and drives the dev page over the DevTools protocol (local only).
// Based on the T-104 script of the maps swarm.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url = "http://localhost:5187/", outDir = "harness/evidence/T-67", prefix = "before", comparePrefix = ""] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9367;
const profile = mkdtempSync(join(tmpdir(), "t67-chrome-"));
const chrome = spawn(CHROME, [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "--no-first-run",
  "--window-size=844,390", "--use-angle=swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 150; i += 1) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await wait(200);
  }
  throw new Error("no Chrome page");
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener("open", r, { once: true }));
let id = 0;
const pending = new Map();
const pageErrors = [];
ws.addEventListener("message", (m) => {
  const msg = JSON.parse(m.data);
  if (msg.method === "Runtime.exceptionThrown") pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) => new Promise((r) => {
  id += 1;
  pending.set(id, r);
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
  if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
  return r.result?.result?.value;
};
const log = [];
const shot = async (name) => {
  const r = await send("Page.captureScreenshot", { format: "png" });
  writeFileSync(join(outDir, `${prefix}-${name}`), Buffer.from(r.result.data, "base64"));
  const entry = { shot: `${prefix}-${name}` };
  const other = join(outDir, `${comparePrefix}-${name}`);
  if (comparePrefix && existsSync(other)) {
    const old = readFileSync(other).toString("base64");
    entry.changedPixels = await evaluate(`(async () => {
      const load = async (b) => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); return i; };
      const [a, b] = await Promise.all([load(${JSON.stringify(old)}), load(${JSON.stringify(r.result.data)})]);
      const px = (img) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height;
        const g = c.getContext("2d"); g.drawImage(img, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
      const da = px(a), db = px(b);
      if (da.length !== db.length) return -1;
      let n = 0;
      for (let i = 0; i < da.length; i += 4) if (da[i] !== db[i] || da[i + 1] !== db[i + 1] || da[i + 2] !== db[i + 2]) n += 1;
      return n;
    })()`);
    entry.comparedWith = `${comparePrefix}-${name}`;
  }
  log.push(entry);
  console.log(JSON.stringify(entry));
};

// The game loop is stopped; the script steps the game itself: 90 fixed steps of 1/60 s per view, then one render.
const steps = (n) => evaluate(`(() => { const g = window.__game; for (let i = 0; i < ${n}; i += 1) g.update(1 / 60); g.render(0); })()`);

try {
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url });
  for (let i = 0; i < 50 && !(await evaluate("Boolean(window.__game)")); i += 1) await wait(200);
  await wait(1500);
  await evaluate(`(() => { window.__game.running = false; })()`);
  await wait(200);
  for (const map of ["tower", "warehouse", "spire"]) {
    // Same seed per map: the bot goals and the blink timers are the same in every run.
    await evaluate(`(() => {
      let a = 1234;
      Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const g = window.__game; g.switchScene("versus", { map: "${map}", botRank: 0 });
      const s = g.scenes.get("versus"); s.phase = "play"; s.roundT = 0; s.world.setLit(true); })()`);
    await steps(90);
    const info = { map, lit: await evaluate(`window.__game.scenes.get("versus").world.info()`) };
    await shot(`${map}-lit.png`);
    await evaluate(`(() => { const s = window.__game.scenes.get("versus"); s.roundT = 0; s.world.setLit(false); })()`);
    await steps(90);
    info.dark = await evaluate(`window.__game.scenes.get("versus").world.info()`);
    await shot(`${map}-dark.png`);
    log.push(info);
  }
  // Replay and exit on the last map: the replay rows drive the rigs, then leaving the scene disposes the world.
  await evaluate(`(() => { const s = window.__game.scenes.get("versus"); s.phase = "replay"; s.world.startReplay(0, 0); })()`);
  await steps(60);
  await shot("spire-replay.png");
  await evaluate(`(() => { window.__game.switchScene("menu", {}); })()`);
  await steps(5);
  log.push({ exitedTo: await evaluate(`window.__game.currentSceneName`) });
  writeFileSync(join(outDir, `${prefix}-shots.log`), JSON.stringify({ log, pageErrors }, null, 1));
  console.log("page errors:", pageErrors.length, pageErrors);
} finally {
  ws.close();
  chrome.kill();
}
