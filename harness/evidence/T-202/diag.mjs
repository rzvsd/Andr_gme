// T-202 pose readout: node --expose-gc harness/evidence/T-202/diag.mjs
import * as THREE from "three";
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, EV } from "../../../src/hero/lantern/rigState.js";
import { RULES } from "../../../src/hero/lantern/rules.js";
const DT = 1 / 60, PX = RULES.unitPx;
const v = new THREE.Vector3(), im = new THREE.Matrix4();
function box(rig, roles, all) {
  rig.root.updateMatrixWorld(true);
  const b = new THREE.Box3();
  for (const m of rig.meshes) {
    if (!m.visible || !roles.includes(m.userData.role)) continue;
    const pos = m.geometry.attributes.position, n = m.isInstancedMesh ? m.count : 1;
    for (let k = 0; k < n; k++) { im.identity(); if (m.isInstancedMesh) m.getMatrixAt(k, im); im.premultiply(m.matrixWorld);
      for (let i = 0; i < pos.count; i++) b.expandByPoint(v.fromBufferAttribute(pos, i).applyMatrix4(im)); }
  }
  b.translate(new THREE.Vector3(-rig.root.position.x, -rig.root.position.y, 0));
  return b;
}
const ZONE = RULES.zoneRoles, SOLID = ["body", "signature", "face", "soft"];
function play(def, frames, opt, each) {
  const rig = buildLantern(def), m = createMotion(def, opt), s = createRigState();
  for (let t = 0; t < frames; t++) { each.drive(s, t); m.step(s, DT); s.ev = 0; m.apply(rig, 1); each.read?.(rig, m, t, s); }
  rig.dispose();
}
for (const def of CREATURES) {
  const scen = {
    idle: (s) => {},
    run: (s, t) => { s.vx = Math.min(7, t * 1.17); s.x += s.vx * DT; },
    jump: (s, t) => { if (t === 5) { s.vy = 12.5; s.onGround = false; s.ev = EV.jump; } if (!s.onGround) { s.vy -= (s.vy > 0 ? 30 : 42) * DT; s.y += s.vy * DT; if (s.y <= 0) { s.y = 0; s.vy = 0; s.onGround = true; s.ev = EV.land; } } },
    shoot: (s, t) => { s.reveal = Math.max(0, s.reveal - DT); if (t % 30 === 5) { s.ev = EV.shot; s.reveal = 0.3; } },
    runshoot: (s, t) => { scen.run(s, t); scen.shoot(s, t); },
    hit: (s, t) => { if (t === 5) { s.ev = EV.hit; s.vx = 3; } else s.vx = Math.max(0, s.vx - 1.5); },
    runhit: (s, t) => { scen.run(s, t); if (t === 20) { s.ev = EV.hit; s.vx -= 3; } },
    hitback: (s, t) => { if (t === 5) { s.ev = EV.hit; s.vx = -3; } else s.vx = Math.min(0, s.vx + 1.5); },
    ko: (s, t) => { if (t === 5) { s.ev = EV.hit | EV.ko; s.ko = true; } },
    win: (s, t) => { if (t === 5) s.ev = EV.win; },
  };
  for (const name in scen) {
    let L = 0, R = 0, T = 0, B = 9, S0 = 9, S1 = 0, low = 9;
    play(def, 110, {}, { drive: scen[name], read(rig, m, t) {
      const z = box(rig, ZONE), a = box(rig, SOLID);
      L = Math.min(L, z.min.x); R = Math.max(R, z.max.x); T = Math.max(T, z.max.y); B = Math.min(B, z.min.y); low = Math.min(low, a.min.y);
      S0 = Math.min(S0, m.out.squash); S1 = Math.max(S1, m.out.squash);
    } });
    const bad = name !== "ko" && name !== "win" && (R > 0.742 || L < -0.742 || T > 2.092 || B < -0.192);
    console.log(def.id.padEnd(7), name.padEnd(9), `x ${L.toFixed(3)}..${R.toFixed(3)} y ${B.toFixed(3)}..${T.toFixed(3)} low ${low.toFixed(3)} sq ${S0.toFixed(3)}..${S1.toFixed(3)}`, bad ? `OUT by ${(Math.max(R - 0.74, -0.74 - L, T - 2.09, -0.19 - B) * PX).toFixed(1)} px` : "");
  }
  let seq = []; play(def, 60, {}, { drive: scen.jump, read: (r, m) => seq.push(+m.out.squash.toFixed(2)) }); console.log("  squash", seq.slice(4).join(" "));
}
// heap growth of step + apply
const def = CREATURES[0], rig = buildLantern(def), m = createMotion(def), s = createRigState();
const drive = (n) => { for (let t = 0; t < n; t++) { s.ev = t % 60 === 0 ? 1 : 0; s.reveal = t % 60 < 18 ? 0.1 : 0; s.vx = 7; s.x += 0.1; m.step(s, DT); } };
drive(50000); global.gc?.(); const h0 = process.memoryUsage().heapUsed; drive(20000); const h1 = process.memoryUsage().heapUsed;
for (let i = 0; i < 20000; i++) m.apply(rig, 0.5); global.gc?.(); const h2 = process.memoryUsage().heapUsed; for (let i = 0; i < 20000; i++) m.apply(rig, 0.5); const h3 = process.memoryUsage().heapUsed;
console.log("bytes per step", ((h1 - h0) / 20000).toFixed(2), "per apply", ((h3 - h2) / 20000).toFixed(2));
const t0 = performance.now(); drive(20000); console.log("us per step", ((performance.now() - t0) / 20).toFixed(1));
