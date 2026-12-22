// verifier: rises of more than 50 % of each light term's own range, per 60 ticks, for hits every N ticks. All colour channels.
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, EV } from "../../../src/hero/lantern/rigState.js";
const DT = 1 / 60;
function worst(v) { const R = Math.max(...v) - Math.min(...v); if (R < 0.1) return 0; const ups = []; let up = true, mark = v[0];
  v.forEach((x, t) => { if (up ? x < mark : x > mark) mark = x; if (Math.abs(x - mark) <= R / 2) return; if (up) ups.push(t); up = !up; mark = x; });
  return Math.max(0, ...ups.map((t) => ups.filter((u) => u >= t && u < t + 60).length)); }
for (const reduce of [false, true]) for (const team of [0, 1]) for (const every of [11, 15, 18, 22, 30]) { const line = [];
  for (const def of CREATURES) { const rig = buildLantern(def), m = createMotion(def, { reduce }), s = createRigState(); rig.setTeam?.(team); s.team = team;
    const L = { r: [], g: [], b: [], tint: [], white: [], face: [] };
    for (let t = 0; t < 240; t++) { s.ev = 0; s.reveal = Math.max(0, s.reveal - DT); if (t % every === 5) { s.ev = EV.hit; s.reveal = 0.5; } const o = m.step(s, DT); m.apply(rig, 1);
      const e = rig.materials.body; for (const c of ["r", "g", "b"]) L[c].push(e.emissive[c] * e.emissiveIntensity); L.tint.push(o.tint); L.white.push(+o.white); L.face.push(rig.materials.face.color.r); }
    const w = Object.fromEntries(Object.entries(L).map(([k, v]) => [k, worst(v)])); line.push(`${def.id} ${JSON.stringify(w)}${Math.max(...Object.values(w)) > 3 ? " OVER 3" : ""}`); }
  console.log(`reduce=${reduce} team=${team} hit every ${every} ticks: ${line.join(" | ")}`); }
