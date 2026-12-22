// verifier: random fight, all light terms (face, body r g b, glass, tint), both teams, lit and dark, reduce off and on.
// Counts rises of more than half of a fixed range inside any 60 ticks. Limit 3.
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, EV } from "../../../src/hero/lantern/rigState.js";
const DT = 1 / 60;
const rng = (a) => () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
function rises(v, range) { const ups = []; let up = true, mark = v[0];
  v.forEach((x, t) => { if (up ? x < mark : x > mark) mark = x; if (Math.abs(x - mark) <= range / 2) return; if (up) ups.push(t); up = !up; mark = x; }); return ups; }
let bad = 0;
for (const reduce of [false, true]) for (const def of CREATURES) {
  const worst = {}, gap = {};
  for (let seed = 1; seed <= 60; seed++) for (const dark of [false, true]) {
    const team = seed % 2, r = rng(seed * 7919), rig = buildLantern(def), m = createMotion(def, { reduce, menu: seed % 4 === 0 }), s = createRigState();
    rig.setTeam(team); if (dark) rig.setDark(true); s.team = team;
    const L = { face: [], r: [], g: [], b: [], glass: [], tint: [] }; let ko = 0, cool = 0, hitP = [0.03, 0.08, 0.2][seed % 3];
    const glass = rig.meshes.find((q) => q.material.transparent);
    for (let t = 0; t < 1200; t++) {
      s.ev = 0; s.reveal = Math.max(0, s.reveal - DT); cool--;
      if (s.ko) { if (--ko <= 0) { s.ko = false; s.ev = EV.respawn; s.x = r() * 9; } }
      else { if (cool <= 0 && r() < 0.6) { s.ev |= EV.shot; s.reveal = Math.max(s.reveal, [0.3, 0.09, 0.01][seed % 3]); cool = 15; }
        if (r() < hitP) { s.ev |= EV.hit; s.reveal = 0.5; } if (r() < 0.004) s.ev |= EV.win;
        if (r() < 0.004) { s.ev |= EV.hit | EV.ko; s.ko = true; ko = 102; } }
      const o = m.step(s, DT); m.apply(rig, 1); const e = rig.materials.body;
      L.face.push(rig.materials.face.color.r); for (const c of ["r", "g", "b"]) L[c].push(Math.min(1, e.emissive[c] * e.emissiveIntensity)); L.glass.push(glass ? glass.material.color.r : 1); L.tint.push(o.tint);
    }
    rig.dispose();
    for (const [k, v] of Object.entries(L)) { const R = Math.max(...v) - Math.min(...v); if (R < 0.05) continue; const up = rises(v, R);
      worst[k] = Math.max(worst[k] ?? 0, ...up.map((t) => up.filter((u) => u >= t && u < t + 60).length)); up.forEach((t, i) => { if (i) gap[k] = Math.min(gap[k] ?? 1e9, t - up[i - 1]); }); }
  }
  const over = Math.max(...Object.values(worst)) > 3; if (over) bad++;
  console.log(`${over ? "FAIL" : "OK  "} reduce=${reduce} ${def.id} worst rises per 60 ticks ${JSON.stringify(worst)} smallest gap in ticks ${JSON.stringify(gap)}`);
}
console.log(`fuzz: ${bad} failed`);
