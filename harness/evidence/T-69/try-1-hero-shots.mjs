// T-69 screenshots at 844x390: each hero of the roster fires its blaster (base), and the first hero fires PLUMB.
// Per shot: the tick of the shot (full frame) and a 4x crop of the fighter. The log holds the start point of the
// bullet mesh before it flies, minus the feet: it must be 0.75, 1.15.
// node harness/evidence/T-69/shots.mjs [url] [outDir] [prefix]
// Starts a headless Chrome with a fresh profile and drives the dev page over the DevTools protocol (local only).
// Based on the T-67 script.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [url = "http://localhost:5187/", outDir = "harness/evidence/T-69", prefix = "after"] = process.argv.slice(2);
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";
const PORT = 9369;
const profile = mkdtempSync(join(tmpdir(), "t69-chrome-"));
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
const save = async (name, clip) => {
  const r = await send("Page.captureScreenshot", { format: "png", ...(clip && { clip }) });
  writeFileSync(join(outDir, `${prefix}-${name}.png`), Buffer.from(r.result.data, "base64"));
};

try {
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 1, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url });
  for (let i = 0; i < 50 && !(await evaluate("Boolean(window.__game)")); i += 1) await wait(200);
  await wait(1500);
  await evaluate(`(() => { window.__game.running = false; })()`);
  await wait(200);
  for (const [hero, weapon] of [["pudd", "base"], ["chonk", "base"], ["ninja", "base"], ["original", "base"], ["vector", "base"], ["pudd", "plumb"]]) {
    const entry = await evaluate(`(async () => {
      const progress = await import("/src/config/progress.js");
      const save = progress.createProgress();
      progress.saveProgress({ ...save, equipped: { ...save.equipped, hero: "${hero}" }, tutorialDone: true });
      let a = 1234;
      Math.random = () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
      const g = window.__game; g.switchScene("versus", { map: "tower", botRank: 0 });
      const s = g.scenes.get("versus"); const { createTowerWorld } = await import("/src/tower/towerWorld.js");
      const { getHeroDef } = await import("/src/scenes/versus/versusHeroLayer.js");
      s.world.dispose();
      s.world = createTowerWorld([getHeroDef("${hero}"), getHeroDef("chonk")], () => {}, { map: "tower", botRank: 0 });
      s.world.resize(844, 390, 1); s.world.resetRound(0);
      s.phase = "play"; s.roundT = 0;
      const w = s.world; w.setLit(true);
      const idle = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
      for (let i = 0; i < 60; i += 1) w.step(1 / 60, idle);
      const f = w.p1;
      if ("${weapon}" !== "base") { f.view.setWeapon("${weapon}"); f.weapon = "${weapon}"; f.uses = 2; }
      for (let i = 0; i < 20; i += 1) w.step(1 / 60, idle);
      await new Promise((r) => setTimeout(r, 800)); // ORIGINAL is a picture that loads after the rig is built
      // A step of almost no time: the bullet is still at its start point in the picture.
      w.step(1e-6, { ...idle, shootEdge: true });
      g.render(0);
      const scene = f.rig.root.parent;
      const bullets = scene.children.filter((o) => o.isMesh && o.position.z === 0.4 && o.geometry.type === "SphereGeometry");
      const sparks = scene.children.filter((o) => o.isMesh && o.position.z === 0.6 && o.geometry.type === "SphereGeometry");
      const off = (o) => [+((o.position.x - f.x) * f.facing).toFixed(3), +(o.position.y - f.y).toFixed(3)];
      return { hero: f.def.id, weapon: "${weapon}", bulletFromFeet: bullets.map(off), flashFromFeet: sparks.map(off), at: w.toScreen(f.x, f.y + 1) };
    })()`);
    const [x, y] = entry.at;
    await save(`${hero}-${weapon}`);
    await save(`${hero}-${weapon}-crop`, { x: x - 60, y: y - 40, width: 120, height: 70, scale: 4 });
    log.push(entry);
    console.log(JSON.stringify(entry));
  }
  writeFileSync(join(outDir, `${prefix}-shots.log`), JSON.stringify({ log, pageErrors }, null, 1));
  console.log("page errors:", pageErrors.length, pageErrors);
} finally {
  ws.close();
  chrome.kill();
}
