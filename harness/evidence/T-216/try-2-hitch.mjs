// T-216 try 2: names the slow probe frame. Logs first program use, shader defines and newly shown meshes per frame.
// node harness/evidence/T-216/try-2-hitch.mjs [map]   (own vite on port 5187, stopped at the end)
import { spawn } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
const { openChrome } = await import(pathToFileURL(resolve("harness/evidence/T-210/cdp.mjs")).href);
const BASE = "http://127.0.0.1:5187/";
const map = process.argv[2] ?? "tower";
const server = spawn(process.execPath, ["node_modules/vite/bin/vite.js", "--config", "harness/evidence/T-216/vite.mjs"], { stdio: "ignore" });
for (let i = 0; i < 100 && !(await fetch(BASE).then(() => true, () => false)); i += 1) await new Promise((r) => setTimeout(r, 200));
const b = await openChrome();
try {
  await b.size(891, 411, 1);
  await b.open(BASE, "window.__game?.running && window.__heroLayer?.renderer");
  await b.size(891, 411, 1);
  const out = await b.evaluate(`(async () => {
    const P = await import("/src/config/progress.js");
    const C = await import("/src/hero/lantern/cards.js");
    const g = window.__game;
    cancelAnimationFrame(g.rafId);
    window.requestAnimationFrame = () => 0;
    const real = performance.now.bind(performance);
    let clock = (g.lastTime = real());
    performance.now = () => clock;
    const compiled = [];
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      const src = proto.shaderSource;
      proto.shaderSource = function (sh, text) { const m = text.match(/#define SHADER_NAME (\\S+)/); const d = text.match(/#define (USE_\\w+|FLAT_SHADED|NUM_POINT_LIGHTS \\d+)/g) || []; compiled.push((m ? m[1] : "?") + " " + d.slice(0,8).join(",")); return src.call(this, sh, text); };
    }
    const named = new Map(); const usedP = new Set(); const firstUse = [];
    for (const proto of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
      const att = proto.attachShader, use = proto.useProgram, ss = proto.shaderSource;
      const shName = new WeakMap();
      proto.shaderSource = function (sh, text) { const m = text.match(/#define SHADER_NAME (\S+)/); const defs = (text.match(/#define [A-Z_]+( \d+)?/g) || []).map((d) => d.slice(8)); shName.set(sh, (m ? m[1] : "?") + "|" + defs.filter((d) => !/^(PI|PI2|PI_HALF|RECIPROCAL_PI|RECIPROCAL_PI2|EPSILON|LOG2|saturate|whiteComplement|PRECISION|HIGH_PRECISION)/.test(d)).join(",").slice(0, 600)); return ss.call(this, sh, text); };
      proto.attachShader = function (p, sh) { named.set(p, (named.get(p) ? named.get(p) + " || " : "") + (shName.get(sh) ?? "?")); return att.call(this, p, sh); };
      proto.useProgram = function (p) { if (p && !usedP.has(p)) { usedP.add(p); firstUse.push(named.get(p)); } return use.call(this, p); };
    }
    localStorage.clear();
    const s = { ...P.createProgress(), tutorialDone: true, wins: 3, equipped: { hero: "bonkle", hat: "default", palette: "default", map: "${map}" } };
    P.saveProgress({ ...s, cards: C.cardsEarned(s), newCards: [] });
    const t0 = real(); g.switchScene("versus", { map: "${map}", botRank: 2 }); const enterMs = Math.round(real() - t0);
    g.accumulator = 0;
    const sc = g.currentScene; const w = sc.world;
    const frame = () => g.loop((clock += 1000 / 60 + 1e-6));
    for (let i = 0; i < 111; i += 1) frame();
    const shown = () => { const out = new Set(); const walk = (o) => { if (!o.visible) return; if (o.isInstancedMesh || (o.isMesh && o.material?.type === "MeshToonMaterial" && !o.material.vertexColors)) out.add((o.isInstancedMesh ? "I " : "M ") + (o.name || o.parent?.name || "?") + " count " + o.count + " col " + Boolean(o.instanceColor) + " vc " + o.material.vertexColors + " " + o.material.type); for (const c of o.children) walk(c); }; let top = w.fighters[0].rig.root; while (top.parent) top = top.parent; walk(top); return out; };
    let was = shown(); const everShown = new Set(was);
    const rows = [{ enterMs, earlierFirstUse: firstUse.slice() }];
    for (let i = 0; i < 160; i += 1) {
      const k = sc.keys; k.clear(); k.add(i % 240 < 120 ? "ArrowRight" : "ArrowLeft");
      if (i % 40 === 0) sc.latch.shoot = true;
      if (i % 90 === 0) sc.latch.jump = true;
      const before = compiled.length; const fu = firstUse.length; const a = real();
      let tu = 0, tw = 0, tr = 0;
      const ou = sc.update, owr = w.render, osr = sc.render;
      sc.update = function (...x) { const t = real(); const r = ou.apply(this, x); tu += real() - t; return r; };
      w.render = function (...x) { const t = real(); const r = owr.apply(this, x); tw += real() - t; return r; };
      sc.render = function (...x) { const t = real(); const r = osr.apply(this, x); tr += real() - t; return r; };
      frame();
      sc.update = ou; w.render = owr; sc.render = osr;
      const now = shown(); const newly = [...now].filter((n) => !everShown.has(n)); for (const n of now) everShown.add(n); was = now;
      const ms = real() - a;
      const inf = w.info();
      if (ms > 250 || compiled.length > before || firstUse.length > fu) rows.push({ newly, i: i - 60, ms: Math.round(ms), update: Math.round(tu), worldRender: Math.round(tw), sceneRender: Math.round(tr), firstUse: firstUse.slice(fu), progs: inf.programs, poolUsed: inf.poolUsed, newShaders: compiled.slice(before), hp: w.fighters.map((f) => f.hp), ko: w.fighters.map((f) => +(f.ko||0).toFixed(2)), ev: w.fighters.map((f) => f.ev), lit: sc.world.hud?.().lit });
    }
    return rows;
  })()`);
  console.log(JSON.stringify(out, null, 1));
} finally { b.close(); server.kill(); }
process.exit(0);
