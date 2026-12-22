// A still fighter fires each weapon at every crate stack from 3 units away, standing: does the crate stop the shot, and
// does the depot firework crate start? (T-69: the shot height went from about 0.79 to 1.15; a single crate is 1.1 high.)
// node harness/evidence/T-69/crate-shots.mjs [path of another towerWorld.js, for the code before the change]
import { pathToFileURL } from "node:url";
import { NINJA, PUDD } from "../../../src/hero/characterDef.js";
import { MAP_IDS } from "../../../src/tower/towerMaps.js";
const { createTowerWorld } = await import(process.argv[2] ? pathToFileURL(process.argv[2]) : "../../../src/tower/towerWorld.js");
const stub = () => ({ domElement: {}, info: { render: {}, programs: [] }, compile() {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {}, forceContextLoss() {} });
const IDLE = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
for (const map of MAP_IDS) for (const weapon of ["base", "wide", "quiet", "bouncer", "punch"]) {
  const out = { map, weapon, single: "", double: "" };
  const tally = { single: [0, 0], double: [0, 0] };
  const probe = createTowerWorld([PUDD, NINJA], () => {}, { map, makeRenderer: stub });
  const crates = probe.map.crates;
  probe.dispose();
  for (const c of crates) {
    let surprise = false;
    const w = createTowerWorld([PUDD, NINJA], (k) => { if (/surprise|firework/i.test(k)) surprise = k; }, { map, makeRenderer: stub, random: () => 0.5 });
    w.resize(844, 390, 1);
    w.resetRound(0);
    Object.assign(w.p1, { x: c.x - 3, y: c.y, facing: 1, weapon, uses: 3 });
    Object.assign(w.p2, { x: c.x + 2, y: c.y, hp: 3 });
    w.p1.view.respawn(w.p1);
    for (let i = 0; i < 10; i += 1) w.step(1 / 60, IDLE, false);
    Object.assign(w.p2, { x: c.x + 2, y: c.y });
    w.step(1 / 60, { ...IDLE, shootEdge: true }, true);
    for (let i = 0; i < 30; i += 1) w.step(1 / 60, IDLE, false);
    const t = tally[c.stack === 1 ? "single" : "double"];
    t[1] += 1;
    if (w.p2.hp < 3) t[0] += 1;
    if (c.kind === "firework") out.fireworkStarts = surprise || JSON.stringify(w.hud?.() ?? null);
    w.dispose();
  }
  for (const k of ["single", "double"]) out[k] = `${tally[k][0]} of ${tally[k][1]} rivals behind it hit`;
  console.log(JSON.stringify(out));
}
