// verifier: random fights with the new hitDir field set on a frozen fighter. Squash, knockout travel, same objects, finite pose.
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, rigStateOf, EV } from "../../../src/hero/lantern/rigState.js";
const DT = 1 / 60; let bad = 0;
for (const reduce of [false, true]) for (const def of CREATURES) {
  let lo = 9, hi = 0, koPx = 0, same = true, finite = true, lean = 0, hits = 0;
  for (let seed = 1; seed <= 40; seed++) {
    let a = seed * 104729; const r = () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; };
    const rig = buildLantern(def), m = createMotion(def, { reduce, seed }), st = createRigState();
    const f = { x: 0, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, facing: 1, ko: 0, locker: null, reveal: 0, team: 0, hitDir: 0, ev: 0 };
    let after = 0;
    for (let t = 0; t < 1500; t++) {
      f.ev = 0; f.reveal = Math.max(0, f.reveal - DT);
      if (f.ko > 0) { f.ko = Math.max(0, f.ko - DT); f.vx = 0; if (!f.ko) f.ev = EV.respawn; }
      else { if (r() < 0.05) f.vx = [0, 7, -7][Math.floor(r() * 3)]; if (r() < 0.04) { f.ev |= EV.shot; f.reveal = 0.3; }
        if (r() < 0.05) { f.ev |= EV.hit; f.hitDir = r() < 0.5 ? -1 : 1; f.reveal = 0.5; if (r() < 0.1) { f.ev |= EV.ko; f.ko = 1.7; } } }
      f.x += f.vx * DT;
      const s = rigStateOf(Object.freeze({ ...f }), st), o = m.step(Object.freeze({ ...s }), DT); if (s !== st || o !== m.out) same = false;
      m.apply(rig, 1); const q = rig.nodes.squash.scale.y, z = rig.nodes.tilt.rotation.z; lo = Math.min(lo, q); hi = Math.max(hi, q); finite &&= Number.isFinite(q + z);
      if (f.ko > 0) koPx = Math.max(koPx, Math.abs(rig.root.position.x + rig.nodes.tilt.position.x - f.x) * 21);
    }
    rig.dispose();
  }
  for (const dir of [-1, 1]) for (const facing of [-1, 1]) { const rig = buildLantern(def), m = createMotion(def, { reduce }), s = createRigState(); s.facing = facing; for (let t = 0; t < 5; t++) m.step(s, DT); s.ev = EV.hit; s.hitDir = dir; m.step(s, DT); m.apply(rig, 1); hits++; if (rig.nodes.tilt.rotation.z * dir < 0) lean++; rig.dispose(); }
  const ok = same && finite && lo >= 0.75 && hi <= 1.25 && koPx <= 6 && lean === hits; if (!ok) bad++;
  console.log(`${ok ? "OK  " : "FAIL"} reduce=${reduce} ${def.id} same=${same} finite=${finite} squash ${lo.toFixed(3)}..${hi.toFixed(3)} koPx ${koPx.toFixed(2)} leans away ${lean}/${hits}`);
}
console.log(`hitdir: ${bad} failed`);
