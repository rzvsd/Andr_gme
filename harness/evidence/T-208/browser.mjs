// T-208 browser check: the real game page in headless Chrome at 844x390, 2 px per css px. Software WebGL is slower than
// real time, so the script calls the game loop with its own 60 Hz clock.
// node harness/evidence/T-208/browser.mjs [log name] [url]
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const [name = "try-1-browser", base = "http://127.0.0.1:5188/"] = process.argv.slice(2);
const DIR = "harness/evidence/T-208";
const PORT = 9388;
const chrome = spawn(process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "t208-chrome-"))}`,
  "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank",
], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Runs in the page once: stops the real clock and puts the helpers on `T`.
async function setup() {
  const progress = await import("/src/config/progress.js");
  const save = (equipped) => {
    const p = progress.createProgress();
    progress.saveProgress({ ...p, tutorialDone: true, stars: 60, wins: 3,
      unlocked: [...p.unlocked, "hero:lug", "hero:fizz", "hero:taper", "hat:beanie", "palette:mint", "hat:tophat", "palette:coral"],
      equipped: { ...p.equipped, ...equipped } });
  };
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let a = 1234;
  const seed = () => { a = 1234; };
  Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  let clock = (g.lastTime = performance.now());
  performance.now = () => clock; // the menu layer reads this clock
  const draw = g.render;
  const L = window.__heroLayer;
  const { shared } = await import("/src/hero/lantern/buildLantern.js");
  const entry = (slot, heroId, x, more = {}) => ({ slot, heroId, x, y: 330, facing: 1, visible: true, ...more });
  const T = (window.T = {
    g, L, save, seed, shared, entry,
    s: g.scenes.get("versus"),
    layer: undefined,
    ticks(n, show = false) {
      g.render = () => {};
      for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60));
      g.render = draw;
      if (show) g.render(1);
    },
    until(done, max = 4000) {
      for (let i = 0; i < max; i += 1) { if (done()) return i; T.ticks(1); }
      throw new Error("never: " + done);
    },
    // the menu layer alone, n frames of 1/60 s
    frames(actors, n = 1, more = {}) {
      for (let i = 0; i < n; i += 1) L.render({ width: 844, height: 390, dpr: 2, unitPx: 60, nowMs: (clock += 1000 / 60), actors, ...more });
    },
    lights() { let n = 0; L.scene.traverse((o) => { if (o.isLight) n += 1; }); return n; },
    memory: () => ({ ...L.renderer.info.memory }),
    listeners: () => Object.fromEntries(Object.entries(shared).map(([k, r]) => [k, r._listeners?.dispose?.length ?? 0])),
    faceOff(gap = 4) {
      const { p1, p2 } = T.s.world;
      Object.assign(p1, { x: 15, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, hp: 3, climbing: null, locker: null, onGround: true });
      Object.assign(p2, { x: 15 + gap, y: 0, vx: 0, vy: 0, facing: -1, shots: 0, refill: 99, hp: 3, cool: 9, climbing: null, locker: null, onGround: true });
    },
    // A lit idle frame of a match from the menu. The rim of player 1 on the pixels of the match canvas: the run of rim
    // coloured px from the left edge inward, middle of 21 rows over the body, in css px.
    litMatch() {
      seed();
      g.switchScene("versus", { map: "tower", botRank: 0 });
      T.ticks(1, true);
      T.faceOff(3); T.ticks(40); T.faceOff(3); T.ticks(1, true);
      const { world } = T.s;
      const { rig } = world.p1;
      if (!rig.materials) throw new Error("the match draws " + world.p1.def.id + " with the old rig");
      const c = document.createElement("canvas");
      const src = world.canvas;
      c.width = src.width; c.height = src.height;
      const ctx = c.getContext("2d");
      ctx.drawImage(src, 0, 0);
      const [sx, sy] = world.toScreen(world.p1.x, 1);
      const hull = rig.materials.hull.color.clone().convertLinearToSRGB();
      const want = [hull.r * 255, hull.g * 255, hull.b * 255];
      const runs = [];
      for (let row = -10; row <= 10; row += 1) {
        const y = Math.round(sy * 2 + row);
        const d = ctx.getImageData(Math.round(sx * 2 - 60), y, 60, 1).data;
        let best = 0, run = 0;
        for (let i = 0; i < 60; i += 1) {
          const near = Math.hypot(d[i * 4] - want[0], d[i * 4 + 1] - want[1], d[i * 4 + 2] - want[2]) < 40;
          run = near ? run + 1 : 0;
          best = Math.max(best, run);
        }
        runs.push(best / 2);
      }
      runs.sort((p, q) => p - q);
      return { defs: world.fighters.map((f) => f.def.id), rimUniformPx: +(rig.materials.hullWidth.value * world.view.px).toFixed(3), rimPixels: runs[10], programs: world.info().programs };
    },
  });
  save({ hero: "bonkle" });
  g.switchScene("menu");
  T.ticks(1, true);
}

// Each check gives a value and the rule it must pass. They run in order in one page.
const CHECKS = [
  ["home draws a creature of the roster", `(() => { const [a] = T.L.actors.values(); return { id: a.def.id, rig: a.def.rig ?? "old" }; })()`, (v) => v.id === "bonkle" && v.rig === "lantern", "home"],
  ["light count with 1, 4 and 12 actors", `(() => { T.g.switchScene("versus", { map: "tower", botRank: 0 }); T.g.switchScene("menu"); T.L.clear();
      const ids = ["taper", "bonkle", "lug", "fizz"]; const out = [];
      for (const n of [1, 4, 12]) { T.frames(Array.from({ length: n }, (_, i) => T.entry("a" + i, ids[i % 4], 40 + i * 66)), 2); out.push(T.lights()); }
      return out; })()`, (v) => v[0] === v[1] && v[1] === v[2] && v[0] <= 2, "actors-12"],
  ["light count and memory after 20 swaps", `(() => { T.L.clear(); const ids = ["taper", "bonkle~beanie~mint", "lug", "fizz~tophat~coral"];
      T.frames([T.entry("a", "taper", 400)], 3); const before = { lights: T.lights(), ...T.memory(), programs: T.L.renderer.info.programs.length };
      for (let i = 1; i <= 20; i += 1) T.frames([T.entry("a", ids[i % 4], 400)], 3);
      T.frames([T.entry("a", "lug", 400)], 3); T.frames([T.entry("a", "taper", 400)], 3);
      return { before, after: { lights: T.lights(), ...T.memory(), programs: T.L.renderer.info.programs.length } }; })()`, (v) => JSON.stringify(v.before) === JSON.stringify(v.after)],
  ["a swap frame in ms (build, draw, free)", `(() => { const now = Date.now; const t = now(); for (let i = 0; i < 20; i += 1) T.frames([T.entry("a", i % 2 ? "lug" : "taper", 400)], 1); return +((now() - t) / 20).toFixed(1); })()`, () => true],
  ["a dimmed creature and back, a win, painted", `(() => { T.frames([T.entry("a", "bonkle~beanie~coral", 120), T.entry("b", "bonkle~beanie~coral", 280, { dim: 0.45, rimColor: "#8a93a6" }), T.entry("c", "fizz", 440, { win: true }), T.entry("d", "taper", 600, { win: true }), T.entry("e", "lug~tophat~sky", 760, { facing: -1 })], 43); return T.L.actors.size; })()`, (v) => v === 5, "looks"],
  ["light order: the face is 1.5 x the body or more, idle and in the win", `(() => { const L = T.L; const out = {};
      const lin = (v) => { const c = v / 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      const read = () => { const c = document.createElement("canvas"); c.width = L.canvas.width; c.height = L.canvas.height; const x = c.getContext("2d"); x.drawImage(L.canvas, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      const median = (d, e) => { const l = []; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - e[i]) + Math.abs(d[i + 1] - e[i + 1]) > 12) l.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2])); l.sort((a, b) => a - b); return l[l.length >> 1]; };
      for (const id of ["taper", "bonkle", "lug", "fizz"]) for (const win of [false, true]) { L.clear(); T.frames([T.entry("a", id, 400, { win })], 43); const { face, body } = L.actors.get("a").rig.materials; const all = read();
        const without = (m) => { const old = m.color.clone(); m.color.setScalar(0); const e = m.emissiveIntensity; if (m.isMeshToonMaterial) m.emissiveIntensity = 0; L.renderer.render(L.scene, L.camera); const d = read(); m.color.copy(old); if (m.isMeshToonMaterial) m.emissiveIntensity = e; return d; };
        const f = median(all, without(face)); const b = median(all, without(body)); out[id + (win ? " win" : " idle")] = [+b.toFixed(2), +f.toFixed(2), +(f / b).toFixed(2)]; }
      T.frames(["bonkle~beanie~coral", "fizz", "taper", "lug", "bonkle"].map((h, i) => T.entry("z" + i, h, 100 + i * 160)), 1);
      return out; })()`, (v) => Object.values(v).every((x) => x[2] >= 1.5)],
  ["rim in the menu is 2 css px", `(() => { const out = [...T.L.actors.values()].map((a) => +(a.rig.materials.hullWidth.value * 60).toFixed(3)); T.L.clear(); return out; })()`, (v) => v.length === 5 && v.every((x) => x === 2)],
  ["match from the menu, lit, before a Locker visit", `(() => { const r = T.litMatch(); window.firstMatch = r; return r; })()`, (v) => v.defs[0] === "bonkle" && v.defs.every((d) => ["taper", "bonkle", "lug", "fizz"].includes(d)) && v.rimUniformPx === 2 && v.rimPixels >= 1, "match-lit"],
  ["the same match, dark", `(() => { T.until(() => T.s.phase === "play"); T.faceOff(3); T.ticks(50); T.faceOff(3); T.s.world.p2.reveal = 0; T.ticks(1, true); return { rivalHidden: !T.s.world.p2.rig.root.visible }; })()`, (v) => v.rivalHidden, "match-dark"],
  ["the same match, a shot and its hit", `(() => { T.s.latch.shoot = true; T.until(() => T.s.world.p2.hp < 3); T.ticks(3, true); return T.s.world.p2.hp; })()`, (v) => v === 2, "match-hit"],
  ["Locker visit", `(() => { T.g.switchScene("locker"); T.ticks(30, true); const l = T.g.scenes.get("locker"); for (const id of ["lug", "taper", "fizz"]) { l.pick(id); T.ticks(5, true); } l.setTab("hat"); l.pick("beanie"); l.setTab("palette"); l.pick("mint"); T.ticks(5, true); const [a] = T.L.actors.values(); return { id: a.heroId, cap: a.rig.state?.cap, paint: a.rig.state?.paint }; })()`, (v) => v.id === "fizz~beanie~mint" && v.cap === "beanie" && v.paint === "mint", "locker"],
  ["match rim after the Locker visit", `(() => { T.save({ hero: "bonkle" }); const r = T.litMatch(); return { before: window.firstMatch, after: r }; })()`, (v) => JSON.stringify(v.before) === JSON.stringify(v.after)],
  ["menu memory and shared listeners over 3 matches", `(() => { const out = []; for (let i = 0; i < 3; i += 1) { T.g.switchScene("menu"); T.ticks(3, true); out.push({ ...T.memory(), ...T.listeners() }); T.g.switchScene("versus", { map: "tower", botRank: 0 }); T.ticks(2, true); } T.g.switchScene("menu"); T.ticks(3, true); out.push({ ...T.memory(), ...T.listeners() }); return out; })()`, (v) => v.every((x) => JSON.stringify(x) === JSON.stringify(v[0])) && v[0].gradient === 1 && v[0].bead <= 1],
  ["still size, kind and time", `(async () => { const { getHeroDef } = await import("/src/scenes/versus/versusHeroLayer.js"); window.getHeroDef = getHeroDef;
      const before = T.memory(); const keep = T.L.canvas.width + "x" + T.L.canvas.height; const t = Date.now(); const all = [];
      for (const pose of ["idle", "win", "unlit"]) for (const id of ["taper", "bonkle", "lug", "fizz~tophat~coral"]) all.push(T.L.snapshot(getHeroDef(id), pose, 264, 352));
      const ms = (Date.now() - t) / 12;
      const big = T.L.snapshot(getHeroDef("lug"), "win", 600, 900);
      const kept = T.L.canvas.width + "x" + T.L.canvas.height === keep; T.ticks(2, true);
      const c = document.createElement("canvas"); c.id = "stills"; c.width = 1688; c.height = 780; c.style.cssText = "position:fixed;inset:0;width:844px;height:390px;z-index:9;background:#05060a";
      const x = c.getContext("2d"); x.fillStyle = "#05060a"; x.fillRect(0, 0, 1688, 780); all.forEach((b, i) => x.drawImage(b, (i % 4) * 264 + 10, Math.floor(i / 4) * 258, 190, 253)); x.drawImage(big, 1130, 0, 520, 780); document.body.append(c);
      return { kind: all[0].constructor.name, sizes: [...new Set(all.map((b) => b.width + "x" + b.height))], big: big.width + "x" + big.height, kept, msEach: +ms.toFixed(1), before, after: T.memory() }; })()`,
    (v) => v.kind === "ImageBitmap" && v.sizes.join() === "264x352" && v.big === "600x900" && v.kept && JSON.stringify(v.before) === JSON.stringify(v.after), "stills"],
  ["a still leaves the live picture as it was", `(() => { document.getElementById("stills")?.remove(); const L = T.L; const read = () => { const c = document.createElement("canvas"); c.width = L.canvas.width; c.height = L.canvas.height; const x = c.getContext("2d"); x.drawImage(L.canvas, 0, 0); return x.getImageData(0, 0, c.width, c.height).data; };
      T.g.render(1); const a = read(); T.g.render(1); L.snapshot(window.getHeroDef("lug"), "win", 100, 130); const b = read(); let drawn = 0, diff = 0; for (let i = 0; i < a.length; i += 1) { if (a[i]) drawn += 1; if (a[i] !== b[i]) diff += 1; } return { drawn, diff }; })()`, (v) => v.drawn > 1000 && v.diff === 0],
  ["result of a win and of a loss", `(() => { T.g.switchScene("game_over", { playerLook: "lug", versus: { winnerIndex: 1 }, stats: {} }); T.ticks(5, true); return T.L.actors.size; })()`, (v) => v === 1, "result-loss"],
];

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
const lines = [];
const say = (text) => { console.log(text); lines.push(text); };
let failed = 0;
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
    if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n")[0]);
    return r.result?.result?.value;
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url: base });
  for (let i = 0; i < 100 && !(await evaluate("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
  await wait(500);
  await evaluate(`(${setup})()`);
  for (const [what, code, rule, file] of CHECKS) {
    let value;
    let ok = false;
    try {
      value = await evaluate(code);
      ok = Boolean(rule(value));
    } catch (error) {
      value = error.message;
    }
    if (!ok) failed += 1;
    say(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(value)}`);
    if (file && process.env.SHOTS !== "0") {
      const r = await send("Page.captureScreenshot", { format: "png" });
      writeFileSync(`${DIR}/${name}-${file}.png`, Buffer.from(r.result.data, "base64"));
    }
  }
  const bad = errors.filter(Boolean).map((e) => e.replace(/https?:\/\/\S+/g, "<url>"));
  if (bad.length) failed += 1;
  say(`${bad.length ? "FAIL" : "PASS"}  page errors, warnings and shader errors: ${bad.length} ${JSON.stringify([...new Set(bad)].slice(0, 5))}`);
  say(`${failed} failed`);
  writeFileSync(`${DIR}/${name}.log`, `${lines.join("\n")}\n`);
  ws.close();
} finally {
  chrome.kill();
}
process.exit(failed ? 1 : 0);
