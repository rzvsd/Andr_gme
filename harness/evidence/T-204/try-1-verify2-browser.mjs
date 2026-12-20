// T-204 browser check: the replay of a shot, a hit and a knockout on the real game page in headless Chrome. The script
// calls the real game loop with a 60 Hz clock (software WebGL is too slow for real time; see T-203/browser.mjs).
// node harness/evidence/T-204/browser.mjs [fighters] [url]   ("none" = the old fighters)
// It plays one round, logs what the two creatures show on each live tick and on each recorded frame of the replay, and
// compares them. It takes one sheet of crops of the replay and two whole screens, and it counts page and shader errors.
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [fighters = "taper,bonkle", base = "http://127.0.0.1:5187/"] = process.argv.slice(2);
const DIR = "harness/evidence/T-204";
const name = "try-1-verify2-" + fighters.replace(",", "-"); // verifier copy: own file names
const PORT = 9384;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t204v-chrome-"))}`,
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
  const draw = g.render;
  const T = (window.T = {
    g,
    s: g.scenes.get("versus"),
    crops: [],
    ticks(n, show = false) {
      g.render = () => {};
      for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60));
      g.render = draw;
      if (show) g.render(1);
    },
    until(done, max = 4000) {
      for (let i = 0; i < max; i += 1) {
        if (done()) return i;
        T.ticks(1);
      }
      throw new Error("never: " + done);
    },
    shown: (f) => { const o = f.view.motion?.out; return o && [o.moment, o.marks, o.light.toFixed(2), o.white, o.dust, o.squash.toFixed(3)].join(" "); },
    place(hp) {
      const { p1, p2 } = T.s.world;
      Object.assign(p1, { x: 15, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, hp: 3, climbing: null, locker: null, onGround: true });
      Object.assign(p2, { x: 18, y: 0, vx: 0, vy: 0, facing: -1, shots: 0, refill: 99, hp, cool: 9, climbing: null, locker: null, onGround: true });
      for (const p of T.s.world.pickups) p.wait = 9; // the base gun only
    },
    // Holds both on their places, so the camera and a turn come to rest.
    hold(hp, n) { for (let i = 0; i < n; i += 1) { T.place(hp); T.ticks(1); } },
    // One crop of the world canvas round the two fighters, with the label under it.
    crop(label) {
      const w = T.s.world;
      w.render();
      const k = w.canvas.width / w.view.width;
      const [x, y] = w.toScreen((w.p1.x + w.p2.x) / 2, 1.2);
      const c = document.createElement("canvas");
      [c.width, c.height] = [380, 190];
      const ctx = c.getContext("2d");
      ctx.drawImage(w.canvas, (x - 75) * k, (y - 34) * k, 150 * k, 75 * k, 0, 0, 380, 190);
      ctx.fillStyle = "#ffffff";
      ctx.font = "13px sans-serif";
      ctx.fillText(label, 8, 182);
      T.crops.push(c);
    },
    sheet() {
      const cols = 4;
      const c = document.createElement("canvas");
      c.width = cols * 384;
      c.height = Math.ceil(T.crops.length / cols) * 194;
      T.crops.forEach((crop, i) => c.getContext("2d").drawImage(crop, (i % cols) * 384, Math.floor(i / cols) * 194));
      return c.toDataURL("image/png").split(",")[1];
    },
  });
}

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
const out = { fighters };
try {
  const ws = new WebSocket(await page());
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener("message", (m) => {
    const msg = JSON.parse(m.data);
    if (msg.method === "Runtime.exceptionThrown") errors.push(msg.params.exceptionDetails?.exception?.description);
    if (msg.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(msg.params.type)) errors.push(msg.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    pending.get(msg.id)?.(msg);
    pending.delete(msg.id);
  });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pending.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description);
    return r.result?.result?.value;
  };
  const save = (file, data) => writeFileSync(`${DIR}/${name}-${file}.png`, Buffer.from(data, "base64"));
  const screen = async (file) => save(file, (await send("Page.captureScreenshot", { format: "png" })).result.data);
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: false });
  await send("Runtime.enable");
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", { source: `window.__links = []; window.__badLinks = 0; for (const C of [WebGL2RenderingContext, WebGLRenderingContext]) { const link = C.prototype.linkProgram;
    C.prototype.linkProgram = function (p) { link.call(this, p); window.__links.push([this, p]); if (!this.getProgramParameter(p, this.LINK_STATUS)) window.__badLinks += 1; }; }` });
  await send("Page.navigate", { url: fighters === "none" ? base : `${base}?fighters=${fighters}` });
  for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
  await wait(500);
  await evaluate(`(${setup})()`);
  await evaluate(`T.ticks(5, true); T.g.switchScene("versus", { map: "tower", botRank: 0 }); T.ticks(1, true);`);

  // The round: a hit, a jump, then the knockout. Every live tick is logged.
  await evaluate(`
    T.until(() => T.s.phase === "play");
    const { world } = T.s;
    const step = world.step;
    T.live = [];
    world.step = (...a) => { step(...a); T.live.push(world.fighters.map(T.shown)); };
    T.hold(3, 40); T.s.latch.shoot = true; T.ticks(30);
    T.hold(1, 30); T.s.latch.shoot = true;
    T.until(() => T.s.phase === "ko");
    T.replayed = [[], []];
    T.ko = false;
    world.fighters.forEach((f, i) => {
      const apply = f.view.applyReplayRow;
      f.view.applyReplayRow = (...a) => { apply(...a); if (i === 1) T.ko = a[0][7] > 0; if (i === 0) T.ev |= a[0][11];
        T.replayed[i].push(T.shown(f)); };
    });
    T.until(() => T.s.phase === "replay");`);

  // The replay, draw by draw: crops at the moments of the player's second shot and of the knockout.
  out.replayDraws = await evaluate(`(() => {
    const { world } = T.s;
    const { p1 } = world;
    const drawn = [], ev = []; T.ev = 0; let n = 0, shots = 0, was = "", hitAt = -1;
    while (T.s.phase === "replay") {
      T.ticks(1);
      if (T.s.phase !== "replay") break;
      n += 1;
      if (p1.rig.nodes) { drawn.push(+p1.rig.nodes.squash.scale.y.toFixed(3)); ev.push(T.ev); T.ev = 0; }
      const m = p1.view.motion?.out.moment ?? "";
      if (m === "shoot" && was !== "shoot") { shots += 1; T["shot" + shots] = n; }
      was = m;
      if (T.ko && hitAt < 0) hitAt = n;
      if (shots === 1 && [0, 2, 6].includes(n - T.shot1)) { T.crop("replay: shot 1, draw +" + (n - T.shot1)); }
      if (shots === 2 && [0, 3].includes(n - T.shot2)) T.crop("replay: shot 2, draw +" + (n - T.shot2));
      if (hitAt > 0 && [0, 4, 10, 20, 30, 40].includes(n - hitAt)) T.crop("replay: knockout, draw +" + (n - hitAt));
    }
    const bits = ev.map((e, i) => [i + 1, e]).filter(([, e]) => e & 1).map(([i]) => i);
    return { draws: n, shootStarts: shots, drawsWithShotBit: bits, drawnSquashYAroundShots: bits.map((i) => drawn.slice(i - 3, i + 12)) };
  })()`);
  save("sheet", await evaluate("T.sheet()"));

  // What each recorded frame showed, against what its live tick showed. The replay leaves out the last 1.1 s.
  if (fighters !== "none") {
    out.compare = await evaluate(`(() => {
      const n = T.replayed[0].length;
      const cut = T.live.length - Math.round(1.1 * 60);
      let same = 0, checked = 0; const diff = [];
      for (let back = 1; back <= Math.min(n, cut, 120); back += 1) for (const team of [0, 1]) {
        checked += 1;
        const live = T.live[cut - back][team], again = T.replayed[team][n - back];
        if (live === again) same += 1; else if (diff.length < 4) diff.push([back, team, live, again]);
      }
      return { recordedFrames: n, checked, same, diff };
    })()`);
  }

  // Round 2: two whole screens of the replay, on the shot and after the knockout.
  await evaluate(`T.until(() => T.s.phase === "play"); T.hold(1, 60); T.s.latch.shoot = true; T.until(() => T.s.phase === "replay"); T.ko = false;`);
  if (fighters !== "none") {
    await evaluate(`T.until(() => T.s.world.p1.view.motion.out.moment === "shoot"); T.ticks(4, true)`);
    await screen("replay-shot-screen");
  }
  await evaluate(`T.until(() => T.ko); T.ticks(30, true)`);
  await screen("replay-ko-screen");
  out.programs = await evaluate("T.s.world.info().programs");
  out.shader = await evaluate(`(() => { let linked = 0, bad = 0, gone = 0; const errs = [];
    for (const [gl, p] of window.__links) { if (gl.isContextLost() || !gl.isProgram(p)) { gone += 1; continue; }
      linked += 1; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { bad += 1; errs.push(gl.getProgramInfoLog(p)); } }
    const w = T.s.world.canvas.getContext("webgl2"); return { linksSeen: window.__links.length, linkedLive: linked, freed: gone, failed: bad, failedAtLink: window.__badLinks, errs, worldGlError: w.getError() }; })()`);
  out.pageErrors = errors;
  const text = JSON.stringify(out, null, 1);
  console.log(text);
  writeFileSync(`${DIR}/${name}-browser.log`, `${text}\n`);
  ws.close();
} finally {
  chrome.kill();
  await wait(1500); // the port is free again for a next run
}
process.exit();
