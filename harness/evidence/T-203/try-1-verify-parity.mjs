// Independent parity run: other seeds and inputs than the unit tests, bot ranks 0 and 3, natural fights (60 s).
import * as THREE from "three";
import { createTowerWorld } from "../../../src/tower/towerWorld.js";
import { seededRandom } from "../../../src/config/progress.js";
import { NINJA, PUDD } from "../../../src/hero/characterDef.js";
import { getCreature } from "../../../src/hero/lantern/creatures.js";
const DT = 1 / 60;
function run(map, seed, botRank, defs) {
  let scene; const ev = [], log = [], lights = new Set(); let hits = 0, bad = 0, hitNow = [];
  const stub = () => ({ domElement: {}, info: { render: {}, memory: {}, programs: [] }, shadowMap: {}, setSize() {}, setPixelRatio() {}, setClearColor() {}, render() {}, dispose() {}, forceContextLoss() {}, compile(s) { scene = s; } });
  const w = createTowerWorld(defs, (k, d) => { const { voice, ...r } = d ?? {}; ev.push(k + JSON.stringify(r)); if (k === "hit") hitNow.push(d.team); if (k === "ko") hitNow.push(1 - d.winner); }, { map, botRank, makeRenderer: stub, random: seededRandom(seed) });
  w.resize(844, 390, 1);
  const r = seededRandom(seed + 1000); let mx = 0, t = 0;
  for (let i = 0; i < 3600; i += 1) {
    if (--t <= 0) { mx = [-1, 0, 1][Math.floor(r() * 3)]; t = 20 + Math.floor(r() * 60); }
    const input = { moveX: mx, up: r() < 0.05, down: r() < 0.02, jumpEdge: r() < 0.03, shootEdge: r() < 0.08 };
    w.setLit(i % 900 < 300);
    if (i % 400 === 100) Object.assign(w.p2, { x: w.p1.x + 2.5 * w.p1.facing, y: w.p1.y, vx: 0 });
    hitNow = [];
    const ko = w.fighters.some((f) => f.ko > 0 && f.ko < 0.05);
    if (ko) w.resetRound(i % 2);
    w.step(DT, input);
    w.fighters.forEach((f, k) => { const want = hitNow.includes(k); if (want) hits += 1; if (Boolean(f.ev & 2) !== want) bad += 1; });
    log.push(JSON.stringify(w.fighters.map((f) => [f.x, f.y, f.vx, f.vy, f.facing, f.onGround, !!f.climbing, !!f.locker, f.hp, f.shots, f.cool, f.weapon, f.uses, f.reveal, f.ko, f.score, f.rig.root.visible])));
    let n = 0; scene?.traverse((o) => { if (o.isLight) n += 1; }); lights.add(n);
  }
  w.dispose?.();
  return { log, ev, hits, bad, lights: [...lights].join(), pl: w.info().pointLights };
}
let fail = 0;
for (const map of ["tower", "warehouse", "spire"]) for (const [seed, rank, a, b] of [[11, 0, "taper", "bonkle"], [12, 3, "bonkle", "fizz"], [13, 3, "lug", "taper"]]) {
  const o = run(map, seed, rank, [PUDD, NINJA]), l = run(map, seed, rank, [getCreature(a), getCreature(b)]);
  const d = o.log.findIndex((x, i) => x !== l.log[i]);
  const same = d < 0 && JSON.stringify(o.ev) === JSON.stringify(l.ev) && o.lights === l.lights;
  if (!same || l.bad || o.bad) fail += 1;
  console.log(`${map} seed ${seed} rank ${rank} ${a},${b}: same states ${d < 0 ? "yes" : "NO at tick " + d}; same events ${JSON.stringify(o.ev) === JSON.stringify(l.ev)} (${l.ev.length}); hits ${l.hits}, hit-bit mismatches ${l.bad}; scene lights old ${o.lights} lantern ${l.lights}`);
}
console.log(fail ? `FAIL ${fail}` : "ALL EQUAL");
