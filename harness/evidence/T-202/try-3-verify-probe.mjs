// verifier probe: independent of the repo tests. Random and scripted inputs on the real rigs.
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion, PERSONALITIES, JOKES } from "../../../src/hero/lantern/motion.js";
import { createRigState, rigStateOf, EV } from "../../../src/hero/lantern/rigState.js";
const DT = 1 / 60, PX = 1 / 21;
let bad = 0;
const row = (name, ok, info) => { if (!ok) bad++; console.log(`${ok ? "OK  " : "FAIL"} ${name} :: ${info}`); };
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// rising or falling edges of more than half of a FIXED range (given), worst count of rises in any 60 ticks
function worst(v, range) {
  const ups = []; let up = true, mark = v[0];
  v.forEach((x, t) => { if (up ? x < mark : x > mark) mark = x; if (Math.abs(x - mark) > range / 2) { if (up) ups.push(t); up = !up; mark = x; } });
  let w = 0, gap = Infinity; ups.forEach((t, i) => { w = Math.max(w, ups.filter((u) => u >= t && u < t + 60).length); if (i) gap = Math.min(gap, t - ups[i - 1]); });
  return { w, gap };
}
// random fight; returns logs. Fighter fields like the world's.
function fight(def, seed, ticks, { reduce = false, dark = false, menu = false } = {}) {
  const r = rng(seed), rig = buildLantern(def), m = createMotion(def, { reduce, menu });
  if (dark) (rig.setDark ?? (() => { throw new Error("no setDark"); })).call(rig, true);
  const f = { x: 0, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, facing: 1, ko: 0, locker: null, reveal: 0, team: 0, ev: 0 };
  const st = createRigState(); const L = { face: [], body: [], glass: [], white: 0, sq: [], same: true, koPx: 0 };
  let cool = 0; const rate = [15, 17, 22, 30][seed % 4], rev = [0.09, 0.01, 0.3][seed % 3];
  let first = null;
  for (let t = 0; t < ticks; t++) {
    f.ev = 0; f.reveal = Math.max(0, f.reveal - DT); cool--;
    if (f.ko > 0) { f.ko -= DT; f.vx = 0; if (f.ko <= 0) { f.ko = 0; f.ev |= EV.respawn; f.x = r() * 10; f.y = 0; f.onGround = true; f.vy = 0; } }
    else {
      if (r() < 0.05) { f.vx = [0, 7, -7][Math.floor(r() * 3)]; if (f.vx) f.facing = Math.sign(f.vx); }
      if (f.onGround && r() < 0.02) { f.vy = 12.5; f.onGround = false; f.ev |= EV.jump; }
      if (cool <= 0 && r() < 0.8) { f.ev |= EV.shot; f.reveal = Math.max(f.reveal, rev); cool = rate; }
      if (r() < 0.06) { f.ev |= EV.hit; f.reveal = 0.5 * r(); f.vx += 3; }
      if (r() < 0.003) { f.ev |= EV.ko; f.ko = 1.7; } else if (r() < 0.003) f.ev |= EV.win;
    }
    if (!f.onGround) { f.vy -= (f.vy > 0 ? 30 : 42) * DT; f.y += f.vy * DT; if (f.y <= 0) { f.y = 0; f.vy = 0; f.onGround = true; f.ev |= EV.land; } }
    f.x += f.vx * DT;
    const fz = Object.freeze({ ...f }); const s2 = rigStateOf(fz, st); if (s2 !== st) L.same = false;
    const o = m.step(Object.freeze({ ...st }), DT); first ??= o; if (o !== first) L.same = false;
    m.apply(rig, 1);
    const { body, face } = rig.materials; const g = rig.meshes.find((q) => q.material.transparent);
    L.face.push(face.color.r); L.body.push(Math.min(1, body.emissive.g * body.emissiveIntensity)); L.glass.push(g ? g.material.color.r : 1);
    if (o.white || body.emissiveIntensity > 1.01) L.white++;
    L.sq.push(rig.nodes.squash.scale.y);
    if (f.ko > 0) L.koPx = Math.max(L.koPx, Math.abs(rig.root.position.x + rig.nodes.tilt.position.x - f.x) * 21);
  }
  rig.dispose(); return L;
}
for (const def of CREATURES) {
  let same = true, lo = 9, hi = 0, koPx = 0, w = { face: 0, body: 0, glass: 0 }, rg = { face: 1e9, body: 1e9, glass: 1e9 }, whiteR = 0, whiteN = 0, maxR = 0, jump = 0;
  for (let seed = 1; seed <= 40; seed++) for (const dark of [false, true]) {
    const a = fight(def, seed, 1500, { dark, menu: seed % 5 === 0 }), b = fight(def, seed, 1500, { dark, reduce: true });
    same &&= a.same && b.same; lo = Math.min(lo, ...a.sq, ...b.sq); hi = Math.max(hi, ...a.sq, ...b.sq); koPx = Math.max(koPx, a.koPx, b.koPx);
    const base = dark ? 0.6 : 1; const R = { face: 1.7 - base, body: 1, glass: Math.max(...a.glass) - Math.min(...a.glass) || 1 }, Q = { face: 1.3 - base, body: Math.max(...b.body) || 1, glass: 0.4 };
    for (const k of ["face", "body", "glass"]) { w[k] = Math.max(w[k], worst(a[k], R[k]).w); rg[k] = Math.min(rg[k], worst(b[k], Q[k]).gap); }
    whiteN += a.white; whiteR += b.white; maxR = Math.max(maxR, ...b.face);
    for (let t = 1; t < b.face.length; t++) jump = Math.max(jump, b.face[t] - b.face[t - 1] - (1.3 - base) / 6);
  }
  row(`${def.id} frozen state ok, same objects`, same, same);
  row(`${def.id} squash 0.75..1.25`, lo >= 0.75 && hi <= 1.25, `${lo.toFixed(3)}..${hi.toFixed(3)}`);
  row(`${def.id} ko travel <= 6 px`, koPx <= 6, koPx.toFixed(2));
  row(`${def.id} rises per 60 ticks <= 3 (fuzz, 40 seeds x lit/dark)`, Math.max(w.face, w.body, w.glass) <= 3, JSON.stringify(w));
  row(`${def.id} reduce: no white`, whiteR === 0 && whiteN > 0, `reduce ${whiteR}, normal ${whiteN}`);
  row(`${def.id} reduce: face max 1.3`, maxR <= 1.3 + 1e-6, maxR.toFixed(4));
  row(`${def.id} reduce: largest step over the fixed ramp step`, jump < 1e-6, jump.toFixed(5));
  row(`${def.id} reduce: min ticks between rises >= 75 (DDC 4.4, not in the check line)`, Math.min(rg.face, rg.body, rg.glass) >= 75, JSON.stringify(rg));
}
for (const dark of [false, true]) for (const def of CREATURES) {
  const rig = buildLantern(def), m = createMotion(def, { reduce: true }), st = createRigState(); if (dark) rig.setDark(true);
  const v = []; for (let t = 0; t < 12; t++) { st.ev = t === 2 ? EV.shot : 0; st.reveal = t >= 2 ? 0.3 : 0; m.step(st, DT); m.apply(rig, 1); v.push(rig.materials.face.color.r); }
  const d = v.slice(2, 8).map((x, i) => x - v[1 + i]);
  row(`${def.id} ${dark ? "dark" : "lit"} ramp`, d.every((x) => Math.abs(x - d[0]) < 1e-6) && Math.abs(v[7] - 1.3) < 1e-6 && Math.abs(v[11] - 1.3) < 1e-6, v.map((x) => x.toFixed(3)).join(" "));
}
// jump stretch and landing squash as drawn per creature (DDC 4.1 table)
for (const def of CREATURES) {
  const rig = buildLantern(def), m = createMotion(def), st = createRigState(); const v = [];
  for (let t = 0; t < 70; t++) { st.ev = 0; if (t === 5) { st.vy = 12.5; st.onGround = false; st.ev = EV.jump; } if (!st.onGround) { st.vy -= (st.vy > 0 ? 30 : 42) * DT; st.y += st.vy * DT; if (st.y <= 0) { st.y = 0; st.vy = 0; st.onGround = true; st.ev = EV.land; } } m.step(st, DT); m.apply(rig, 1); v.push(rig.nodes.squash.scale.y); }
  const p = PERSONALITIES[def.pers]; console.log(`INFO ${def.id} (${def.pers}) drawn stretch ${v[5].toFixed(3)} of ${p.stretch}, landing ${Math.min(...v).toFixed(3)} of ${p.land}`);
}
for (const kind of ["win", "ko"]) { const c = {}; for (const d of CREATURES) { const k = JOKES[kind][d[kind]].shape; c[k] = (c[k] ?? 0) + 1; } row(`${kind} shapes <= 2`, Object.values(c).every((n) => n <= 2), JSON.stringify(c)); }
console.log(`probe: ${bad} failed`);
