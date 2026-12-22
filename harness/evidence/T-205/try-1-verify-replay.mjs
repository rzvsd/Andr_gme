// T-205 browser check: what the game page really draws, frame by frame, on a 120 Hz schedule. Headless Chrome with software
// WebGL is slower than real time, so the script calls the real Game.loop with its own clock.
// node harness/evidence/T-205/browser.mjs [label] [fighters] [url]   ("none" = the old fighters)
// ONLY=log | times | shots does one part (shots: three screens at 2 px per css px).
// The places are read from the scene in `scene.onBeforeRender`, so they are the ones WebGL gets; the script works on the
// code before the change too. It logs: frames in which camera x, fighter x or bullet x did not change (play, replay,
// pause), the spread of the step per frame, a hash of the match canvas at whole ticks, and the time of a frame.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [label = "after", fighters = "taper,bonkle", base = "http://127.0.0.1:5187/"] = process.argv.slice(2);
const DIR = "harness/evidence/T-205";
const PORT = 9400 + (process.pid % 400); // a new one per run: the last Chrome may still hold its port
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t205-chrome-"))}`,
  "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const progress = await import("/src/config/progress.js");
  progress.saveProgress({ ...progress.createProgress(), tutorialDone: true });
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let a = 1234;
  Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  let clock = (g.lastTime = performance.now());
  const s = g.scenes.get("versus");
  const seen = {};
  const T = (window.T = {
    g, s, seen,
    // A new match, its scene hooked: the hook runs inside each WebGL render.
    match() {
      a = 1234;
      g.accumulator = 0;
      g.switchScene("versus", { map: "tower", botRank: 0 });
      const scene = s.world.p1.rig.root.parent;
      scene.onBeforeRender = (renderer, _, camera) => {
        const shots = scene.children.filter((o) => o.isMesh && o.visible && o.position.z === 0.4);
        const shot = shots[0];
        Object.assign(seen, { renderer, scene, camera: camera.position.x, fighter: s.world.p1.rig.root.position.x, shot: shot?.position.x ?? null, shots: shots.length });
      };
      T.until(() => s.phase === "play");
    },
    // Every place is handed to WebGL as before, but no pixel is drawn: for a long log.
    noPixels() {
      T.frames(1);
      seen.renderer.render = (scene, camera) => scene.onBeforeRender(seen.renderer, scene, camera);
    },
    frames(n, hz = 120) {
      const log = [];
      for (let i = 0; i < n; i += 1) {
        g.loop((clock += 1000 / hz));
        log.push({ phase: s.phase, camera: seen.camera, fighter: seen.fighter, shot: seen.shot });
      }
      return log;
    },
    ticks(n) {
      const draw = g.render;
      g.render = () => {};
      T.frames(n, 60);
      g.render = draw;
    },
    until(done, max = 4000) {
      for (let i = 0; i < max && !done(); i += 1) T.ticks(1);
      if (!done()) throw new Error("never: " + done);
    },
    // The ground floor of the tower, between two crates. The bot cannot act and stands far away, or in front of the player.
    place(rival = 30, hp = 3) {
      const { p1, p2 } = s.world;
      Object.assign(p1, { x: -5, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, hp: 3, climbing: null, locker: null, onGround: true });
      Object.assign(p2, { x: rival, y: 0, vx: 0, vy: 0, facing: -1, shots: 0, refill: 99, hp, cool: 99, climbing: null, locker: null, onGround: true });
    },
    // Of a run of values: how many frames did not change, and the smallest and largest step.
    series(values) {
      const d = values.slice(1).map((v, i) => v - values[i]);
      return { frames: d.length, same: d.filter((v) => Math.abs(v) < 1e-6).length, step: [Math.min(...d), Math.max(...d)].map((v) => +v.toFixed(4)) };
    },
    hash() {
      const c = document.createElement("canvas");
      const src = s.world.canvas;
      c.width = src.width; c.height = src.height;
      const x = c.getContext("2d", { willReadFrequently: true });
      x.drawImage(src, 0, 0);
      let h = 0;
      for (const v of x.getImageData(0, 0, c.width, c.height).data) h = (h * 31 + v) | 0;
      return (h >>> 0).toString(16);
    },
  });
}

const CHECKS = {
  // A run to the right with a shot, 0.5 s at 120 Hz. The bullet counts while it flies, the others from full speed on.
  play: `(() => { T.match(); T.place(); T.s.keys.add("ArrowRight"); T.s.latch.shoot = true; const log = T.frames(60); T.s.keys.clear();
    return { camera: T.series(log.slice(15).map((f) => f.camera)), fighter: T.series(log.slice(15).map((f) => f.fighter)), bullet: T.series(log.filter((f) => f.shot !== null).map((f) => f.shot)),
      sample: log.slice(30, 36).map((f) => [f.camera, f.fighter, f.shot].map((v) => +v.toFixed(4))) }; })()`,
  // The player still runs when the pause comes.
  pause: `(() => { T.match(); T.place(); T.s.keys.add("ArrowRight"); T.frames(31); const last = { ...T.seen }; T.s.setPaused(true); const log = T.frames(12); T.s.setPaused(false);
    return { moved: log.filter((f) => f.camera !== last.camera || f.fighter !== last.fighter).length }; })()`,
  // A knockout on the run, then its replay at 120 Hz, drawn. The first shot that flies in the replay.
  replay: `(() => { T.match(); T.place(4, 1); T.s.keys.add("ArrowRight"); T.s.latch.shoot = true; T.until(() => T.s.phase === "replay");
    T.noPixels(); const log = T.frames(700).filter((f) => f.phase === "replay"); const from = log.findIndex((f) => f.shot !== null); const run = log.slice(from + 30, from + 54);
    return { frames: log.length, camera: T.series(run.map((f) => f.camera)), fighter: T.series(run.map((f) => f.fighter)), bullet: T.series(log.filter((f) => f.shot !== null).map((f) => f.shot)),
      sample: run.slice(0, 6).map((f) => [f.camera, f.fighter].map((v) => +v.toFixed(4))) }; })()`,
  // At a whole tick (alpha 1) the picture must be the one of the code before the change.
  hashes: `(() => { T.match(); T.place(8); const out = []; T.s.world.setLit(true);
    for (const [n, shoot, lit] of [[1, 0, 1], [8, 1, 1], [4, 0, 0], [14, 0, 0], [5, 1, 0], [30, 0, 1]]) { T.s.world.setLit(Boolean(lit)); if (shoot) T.s.latch.shoot = true; T.ticks(n); T.g.render(1); out.push(T.hash()); }
    return out; })()`,
};
// Frame times at 120 Hz in ms, the player on a run: all = the loop and a read of one pixel (so the picture is done), two
// frames per sample (one with a tick, one without); js = the loop with WebGL off, 200 frames per sample.
const TIMES = `(() => { T.match(); const stat = (l) => { l.sort((a, b) => a - b); return +l[l.length >> 1].toFixed(4); };
  const run = (samples, size, read) => { const l = []; for (let i = 0; i < samples; i += 1) { if (i * size % 200 === 0) { T.place(); T.s.keys.clear(); T.s.keys.add("ArrowRight"); } const t = performance.now(); T.frames(size); if (read) T.g.ctx.getImageData(0, 0, 1, 1); l.push((performance.now() - t) / size); } return stat(l); };
  run(10, 2, true); const all = run(80, 2, true); T.seen.renderer.render = () => {}; run(20, 200, false); const js = run(60, 200, false); T.s.keys.clear(); return { all, js }; })()`;

const page = async () => {
  for (let i = 0; i < 150; i += 1) {
    try {
      const t = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === "page");
      if (t) return t.webSocketDebuggerUrl;
    } catch {}
    await wait(200);
  }
  throw new Error("no Chrome page");
};
const out = { label, fighters };
try {
  const ws = new WebSocket(await page());
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description?.split("\n")[0]);
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 200));
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.result?.value;
  };
  const shot = async (file) => {
    const r = await send("Page.captureScreenshot", { format: "png" });
    writeFileSync(`${DIR}/${label}-${file}.png`, Buffer.from(r.result.data, "base64"));
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: process.env.ONLY === "shots" ? 2 : 1, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url: fighters === "none" ? base : `${base}?fighters=${fighters}` });
  for (let i = 0; i < 300 && !(await evaluate("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
  await wait(500);
  await evaluate(`(${setup})()`);
  if (["log", undefined].includes(process.env.ONLY)) for (const [name, code] of Object.entries(CHECKS)) out[name] = await evaluate(code);
  if (["times", undefined].includes(process.env.ONLY)) out.frameMs = await evaluate(TIMES);
  // Verifier: the replay drawn with real pixels in every draw, at 5 moments; what the scene holds is logged.
  await evaluate(`T.match(); T.place(4, 1); T.s.world.setLit(true); T.s.keys.add("ArrowRight"); T.s.latch.shoot = true; T.until(() => T.s.phase === "replay"); 1`);
  out.moments = [];
  const look = `(() => { const w = T.s.world; const v = (f) => ({ x: +f.x.toFixed(3), drawX: +f.drawX?.toFixed(3), root: +f.rig.root.position.x.toFixed(3), y: +f.rig.root.position.y.toFixed(3), visible: f.rig.root.visible, inScene: f.rig.root.parent === T.seen.scene, scale: f.rig.root.scale.toArray(), screen: w.toScreen(f.rig.root.position.x, f.rig.root.position.y).map(Math.round) }); return { phase: T.s.phase, shots: T.seen.shots, shotX: T.seen.shot, camera: T.seen.camera, p1: v(w.p1), p2: v(w.p2) }; })()`;
  for (const [n, name] of [[2, "a"], [1, "b"], [16, "c"], [16, "d"], [60, "e"]]) {
    await evaluate(name === "b" ? `for (let i = 0; i < 600 && !T.seen.shots; i += 1) T.frames(1); T.frames(6); 1` : `T.frames(${n}); 1`);
    out.moments.push(await evaluate(look));
    await shot(`replay-${name}`);
  }
  out.pageErrors = errors;
  console.log(JSON.stringify(out));
  ws.close();
} finally {
  chrome.kill();
}
process.exit();
