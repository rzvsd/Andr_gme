// verifier: which plain events make a fast light change with reduce: true (DDC 4.4)
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, EV } from "../../../src/hero/lantern/rigState.js";
const DT = 1 / 60;
const S = {
  shotOnly: (s, t) => { s.reveal = Math.max(0, s.reveal - DT); if (t % 30 === 5) { s.ev = EV.shot; s.reveal = 0.3; } },
  win: (s, t) => { if (t === 5) s.ev = EV.win; },
  winAfterShot: (s, t) => { s.reveal = Math.max(0, s.reveal - DT); if (t === 1) { s.ev = EV.shot; s.reveal = 0.3; } if (t === 8) s.ev |= EV.win; },
  koThenRespawn: (s, t) => { s.reveal = Math.max(0, s.reveal - DT); if (t === 5) { s.ev = EV.hit | EV.ko; s.ko = true; s.reveal = 0.5; } if (t === 107) { s.ev = EV.respawn; s.ko = false; } },
  winThenKo: (s, t) => { if (t === 5) s.ev = EV.win; if (t === 40) { s.ev = EV.ko; s.ko = true; } },
  hitsEvery15: (s, t) => { s.reveal = Math.max(0, s.reveal - DT); if (t % 15 === 5) { s.ev = EV.hit; s.reveal = 0.5; } },
};
for (const [menu, reduce] of [[false, true], [true, true], [false, false]]) for (const dark of [false, true]) for (const [name, script] of Object.entries(S)) for (const def of CREATURES) {
  const rig = buildLantern(def), m = createMotion(def, { reduce, menu }), s = createRigState(); if (dark) rig.setDark(true);
  const top = reduce ? 1.3 : 1.7, base = dark ? 0.6 : 1; const F = [], B = []; const big = [];
  for (let t = 0; t < 240; t++) { s.ev = 0; script(s, t); m.step(s, DT); m.apply(rig, 1); F.push(rig.materials.face.color.r); const e = rig.materials.body; B.push(Math.max(e.emissive.r, e.emissive.g, e.emissive.b) * e.emissiveIntensity);
    if (t && Math.abs(F[t] - F[t - 1]) > (top - base) / 2) big.push(`t${t} ${F[t - 1].toFixed(2)}->${F[t].toFixed(2)} (${m.out.moment})`); }
  if (reduce && big.length) console.log(`reduce menu=${menu} dark=${dark} ${name} ${def.id}: one-tick face change over 50 % of ${(top - base).toFixed(1)} range: ${big.join("; ")}`);
  if (reduce && !dark && !menu && name === "hitsEvery15") console.log(`   ${def.id} body emissive max channel, hits every 15 ticks: ${B.slice(0, 40).map((x) => x.toFixed(2)).join(" ")}`);
}
