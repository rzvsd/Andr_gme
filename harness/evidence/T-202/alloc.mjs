// T-202: who allocates in motion.step / apply (sampling heap profiler, garbage included)
import inspector from "node:inspector";
import { buildLantern } from "../../../src/hero/lantern/buildLantern.js";
import { CREATURES } from "../../../src/hero/lantern/creatures.js";
import { createMotion } from "../../../src/hero/lantern/motion.js";
import { createRigState, rigStateOf } from "../../../src/hero/lantern/rigState.js";
const ses = new inspector.Session(); ses.connect();
const post = (m, p) => new Promise((ok, no) => ses.post(m, p, (e, r) => (e ? no(e) : ok(r))));
for (const which of ["step", "apply"]) for (const def of CREATURES) {
  const rig = buildLantern(def), m = createMotion(def), s = createRigState();
  const f = { x: 0, y: 0, vx: 7, vy: 0, onGround: true, climbing: null, facing: 1, ko: 0, locker: null, reveal: 0, team: 0, ev: 0 };
  const run = (n) => { for (let t = 0; t < n; t++) {
    f.ev = t % 60 === 0 ? 1 : t % 200 === 70 ? 2 : 0; f.reveal = t % 60 < 18 ? 0.1 : 0; f.x += 0.1;
    if (which === "step") m.step(rigStateOf(f, s), 1 / 60); else m.apply(rig, 0.5); } };
  m.step(s, 1 / 60); run(30000);
  await post("HeapProfiler.startSampling", { samplingInterval: 256, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
  const N = 20000; run(N);
  const { profile } = await post("HeapProfiler.stopSampling");
  const by = new Map();
  const walk = (n) => { const k = `${n.callFrame.functionName || "(anon)"}:${n.callFrame.lineNumber + 1}`; const b = n.selfSize; if (b) by.set(k, (by.get(k) ?? 0) + b); n.children.forEach(walk); };
  walk(profile.head);
  console.log(which, def.id, [...by].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, b]) => `${k} ${(b / N).toFixed(1)}B`).join("  "));
}
