// T-208 verifier browser check, written apart from the builder's script. Real taps on the home and Locker screens,
// scripted 60 Hz clock. node harness/evidence/T-208/try-1-verify-browser.mjs
import { spawn } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const OUT = "harness/evidence/T-208/try-1-verify4";
const PORT = 9389;
const chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", ["--headless=new", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${mkdtempSync(join(tmpdir(), "t208v-"))}`, "--no-first-run", "--window-size=844,390", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "about:blank"], { stdio: "ignore" });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const lines = [];
const say = (ok, what, v) => { const t = `${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(v)}`; console.log(t); lines.push(t); };
async function setup() {
  const pr = await import("/src/config/progress.js");
  const p = pr.createProgress();
  pr.saveProgress({ ...p, tutorialDone: true, stars: 60, wins: 3, unlocked: [...p.unlocked, "hat:beanie", "palette:mint"], equipped: { ...p.equipped, hero: "taper" } });
  const g = window.__game;
  cancelAnimationFrame(g.rafId);
  window.requestAnimationFrame = () => 0;
  let clock = (g.lastTime = performance.now());
  performance.now = () => clock;
  const L = window.__heroLayer;
  const draw = g.render;
  const V = (window.V = {
    g, L, s: g.scenes.get("versus"),
    ticks(n) { g.render = () => {}; for (let i = 0; i < n; i += 1) g.loop((clock += 1000 / 60)); g.render = draw; g.render(1); },
    lights(scene) { let n = 0; scene.traverse((o) => { if (o.isLight) n += 1; }); return n; },
    frame(ids, n = 1) { for (let i = 0; i < n; i += 1) L.render({ width: 844, height: 390, dpr: 2, unitPx: 60, nowMs: (clock += 1000 / 60), actors: ids.map((heroId, k) => ({ slot: "s" + k, heroId, x: 40 + k * 66, y: 330, facing: 1 })) }); },
    mem() { const i = L.renderer.info; return { geometries: i.memory.geometries, textures: i.memory.textures, programs: i.programs.length }; },
    tap(scene, r) { const s = g.scenes.get(scene); const t = s.transform; const b = g.canvas.getBoundingClientRect();
      const x = b.left + (t.offsetX + (r.x + r.width / 2) * t.scale) * b.width / g.viewWidth, y = b.top + (t.offsetY + (r.y + r.height / 2) * t.scale) * b.height / g.viewHeight;
      for (const type of ["pointerdown", "pointerup"]) { g.canvas.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, clientX: x, clientY: y, isPrimary: true, pointerType: "touch" })); V.ticks(2); }
      V.ticks(20); return g.currentSceneName; },
    pose(gap = 3) { const { p1, p2 } = V.s.world;
      Object.assign(p1, { x: 15, y: 0, vx: 0, vy: 0, facing: 1, shots: 3, cool: 0, hp: 3, climbing: null, locker: null, onGround: true });
      Object.assign(p2, { x: 15 + gap, y: 0, vx: 0, vy: 0, facing: -1, shots: 0, refill: 99, hp: 3, cool: 9, climbing: null, locker: null, onGround: true }); },
    // rim run in match px, both fighters, widths in css px from the uniform and from the drawn pixels
    rim() { const { world } = V.s; const c = document.createElement("canvas"); c.width = world.canvas.width; c.height = world.canvas.height; const x = c.getContext("2d"); x.drawImage(world.canvas, 0, 0);
      const k = world.canvas.width / g.viewWidth;
      return world.fighters.map((f) => { const m = f.rig.materials; const h = m.hull.color.clone().convertLinearToSRGB(); const w = [h.r * 255, h.g * 255, h.b * 255]; const [sx, sy] = world.toScreen(f.x, 1); const runs = [];
        for (let row = -12; row <= 12; row += 1) { const d = x.getImageData(Math.round(sx * k - 60), Math.round(sy * k + row), 60, 1).data; let best = 0, run = 0; for (let i = 0; i < 60; i += 1) { run = Math.hypot(d[i * 4] - w[0], d[i * 4 + 1] - w[1], d[i * 4 + 2] - w[2]) < 40 ? run + 1 : 0; best = Math.max(best, run); } runs.push(best); }
        runs.sort((a, b) => a - b); return { id: f.def.id, lantern: Boolean(m.hullWidth), uniformPx: +(m.hullWidth.value * world.view.px).toFixed(3), drawnPx: runs[12] / k }; }); },
  });
  let a = 1; Math.random = () => { a = (a * 16807) % 2147483647; return a / 2147483647; };
  // each starter as the player, PLAY tapped on home, seeded rival: the rim of both fighters
  V.all = () => ["taper", "bonkle", "lug", "fizz"].map((hero) => { pr.saveProgress(pr.equip(pr.loadProgress(), "hero", hero)); g.switchScene("menu"); V.ticks(3); a = 4321; V.tap("menu", { x: 320, y: 118, width: 251, height: 76 }); a = 99; V.pose(); V.ticks(20); V.pose(); V.ticks(1); return V.rim().map((r) => [r.id, r.lantern, r.uniformPx, r.drawnPx].join(" ")).join(" | "); });
  g.switchScene("menu");
  V.ticks(3);
}
let failed = 0;
try {
  let target;
  for (let i = 0; i < 100 && !target; i += 1) { await wait(200); try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((p) => p.type === "page"); } catch {} }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let id = 0; const pend = new Map(); const errors = [];
  ws.addEventListener("message", (m) => { const j = JSON.parse(m.data);
    if (j.method === "Runtime.exceptionThrown") errors.push(j.params.exceptionDetails?.exception?.description ?? "exception");
    if (j.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(j.params.type)) errors.push(j.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
    pend.get(j.id)?.(j); pend.delete(j.id); });
  const send = (method, params = {}) => new Promise((r) => { id += 1; pend.set(id, r); ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => { const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description?.split("\n").slice(0, 3).join(" | ")); return r.result?.result?.value; };
  const shot = async (n) => writeFileSync(`${OUT}-${n}.png`, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).result.data, "base64"));
  const check = async (what, code, rule, file) => { let v, ok = false; try { v = await ev(code); ok = Boolean(rule(v)); } catch (e) { v = e.message; } if (!ok) failed += 1; say(ok, what, v); if (file) await shot(file); return v; };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  await send("Emulation.setDeviceMetricsOverride", { width: 844, height: 390, deviceScaleFactor: 2, mobile: false });
  await send("Runtime.enable");
  await send("Page.navigate", { url: "http://127.0.0.1:5188/" });
  for (let i = 0; i < 100 && !(await ev("Boolean(window.__game?.currentSceneName && window.__heroLayer?.renderer)").catch(() => false)); i += 1) await wait(100);
  await wait(500);
  await ev(`(${setup})()`);
  await check("home shows the equipped lantern creature", `({ scene: V.g.currentSceneName, ids: [...V.L.actors.values()].map((a) => a.def.id + "/" + a.def.rig) })`, (v) => v.scene === "menu" && v.ids.join() === "taper/lantern", "home");
  await check("light count with 1, 4, 12 actors (menu preset), then 12 (match preset)", `(() => { const ids = ["taper", "bonkle", "lug", "fizz"]; const out = []; for (const n of [1, 4, 12]) { V.frame(Array.from({ length: n }, (_, i) => ids[i % 4]), 2); out.push(V.lights(V.L.scene)); } V.L.setLightPreset("match"); V.frame(Array.from({ length: 12 }, (_, i) => ids[i % 4]), 1); out.push(V.lights(V.L.scene)); V.L.setLightPreset("menu"); return out; })()`, (v) => v.every((n) => n === v[0]) && v[0] > 0, "actors-12");
  await check("light count and renderer.info.memory after 20 swaps, baseline = first drawn creature", `(() => { V.L.clear(); V.frame(["taper"], 2); const before = { lights: V.lights(V.L.scene), ...V.mem() }; const ids = ["bonkle", "lug~beanie~mint", "fizz", "taper~tophat~coral", "bonkle~beanie~coral"]; const peak = []; for (let i = 0; i < 20; i += 1) { V.frame([i === 19 ? "taper" : ids[i % 5]], 1); peak.push(V.mem().geometries); } return { before, after: { lights: V.lights(V.L.scene), ...V.mem() }, geometriesPerSwap: peak }; })()`, (v) => same(v.before, v.after));
  await check("the same with 4 actors at once, 20 swaps of all four", `(() => { V.L.clear(); const ids = ["taper", "bonkle", "lug", "fizz"]; V.frame(ids, 2); const before = { lights: V.lights(V.L.scene), ...V.mem() }; for (let i = 1; i <= 20; i += 1) V.frame(ids.map((_, k) => ids[(i + k) % 4]), 1); return { before, after: { lights: V.lights(V.L.scene), ...V.mem() } }; })()`, (v) => same(v.before, v.after));
  await check("tap PLAY on home: match with two starters, lit", `(() => { V.L.clear(); V.g.switchScene("menu"); V.ticks(3); const r = { x: 320, y: 118, width: 251, height: 76 }; const scene = V.tap("menu", r); V.pose(); V.ticks(20); V.pose(); V.ticks(1); return { scene, phase: V.s.phase, lit: V.s.world.lit ?? null, rim: V.rim() }; })()`,
    (v) => { globalThis.first = v.rim; return v.scene === "versus" && v.rim.length === 2 && v.rim.every((r) => r.lantern && ["taper", "bonkle", "lug", "fizz"].includes(r.id)) && v.rim[0].id !== v.rim[1].id; }, "match-lit");
  await check("the same match, dark: the far rival is not drawn", `(() => { for (let i = 0; i < 2000 && V.s.phase !== "play"; i += 1) V.ticks(1); V.pose(); V.ticks(50); V.pose(); V.s.world.p2.reveal = 0; V.ticks(1); return { phase: V.s.phase, rivalDrawn: V.s.world.p2.rig.root.visible }; })()`, (v) => v.phase === "play" && !v.rivalDrawn, "match-dark");
  const before = await check("rim in 4 matches from the menu before the Locker visit (id, lantern, uniform css px, drawn css px)", "V.all()", (v) => v.length === 4);
  await check("Locker visit by taps: home fighter, 4 items, done", `(() => { V.g.switchScene("menu"); V.ticks(3); const out = [V.tap("menu", { x: 78, y: 110, width: 180, height: 190 })]; const l = V.g.scenes.get("locker"); for (const k of [1, 2, 3, 0]) { const it = l.box.items[k]; if (it) V.tap("locker", it.rect); out.push([...V.L.actors.values()].map((a) => a.heroId).join()); } return out; })()`, (v) => v[0] === "locker" && new Set(v.slice(1)).size === 4, "locker");
  await check("the same 4 matches after the Locker visit", "V.all()", (v) => same(v, before), "match-after-locker");
  await check("snapshot returns an ImageBitmap of the size asked for", `(async () => { const { getHeroDef } = await import("/src/scenes/versus/versusHeroLayer.js"); const b = V.L.snapshot(getHeroDef("bonkle"), "win", 123, 177); return { kind: Object.prototype.toString.call(b), w: b.width, h: b.height }; })()`, (v) => v.kind === "[object ImageBitmap]" && v.w === 123 && v.h === 177);
  say(errors.length === 0, "page errors, warnings and shader errors", [...new Set(errors)].map((e) => e.replace(/https?:\/\/\S+/g, "<url>")).slice(0, 5));
  if (errors.length) failed += 1;
  lines.push(`${failed} failed`); console.log(`${failed} failed`);
  writeFileSync(`${OUT}-browser.log`, `${lines.join("\n")}\n`);
} finally { chrome.kill(); }
process.exit(failed ? 1 : 0);
