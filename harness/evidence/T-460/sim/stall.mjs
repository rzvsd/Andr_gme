// T-461: does a robot always come to a player who hides and waits? (Owner verdict 2: level 5 NEON stalled after lights on.)
import { loadMeshes } from "./match.mjs";
import { EMPTY_INPUT, createTowerWorld } from "../../../../src/tower/towerWorld.js";
import { getHeroDef } from "../../../../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../../../../src/config/progress.js";
import { easedLevel, rivalCreatures } from "../../../../src/config/levels.js";
await loadMeshes();
const n = Number(process.argv.at(-1));
const level = easedLevel(n, 0);
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
const out = [];
for (let seed = 1; seed <= 8; seed++) {
  let hitAt = null, t = 0;
  const w = createTowerWorld([getHeroDef("dot"), ...rivalCreatures(level, "dot").map(getHeroDef)], (k, d) => { if (k === "hit" && d.team === 0 && hitAt === null) hitAt = t; }, { map: level.map, level, makeRenderer: stub, random: seededRandom(seed * 11) });
  w.resize(844, 390, 1);
  w.resetRound(seed % 3); w.setLit(false);
  if (process.env.LOW) { const fl = [...w.map?.floors ?? []]; }
  if (process.env.X) Object.assign(w.p1, { x: Number(process.env.X) + seed, y: Number(process.env.Y) });
  const path = [];
  for (; t < 120 && hitAt === null; t += 1 / 60) {
    if (t >= 60 && !w.isLit()) w.setLit(true);
    w.step(1 / 60, EMPTY_INPUT, true);
    if (Math.round(t * 60) % 600 === 0) path.push(`${w.p2.x.toFixed(0)},${w.p2.y.toFixed(0)}`);
  }
  out.push(`seed ${seed}: p1 ${w.p1.x.toFixed(0)},${w.p1.y.toFixed(0)} first hit ${hitAt === null ? "never" : hitAt.toFixed(0) + "s"} robot ${path.join(" ")}`);
  w.dispose();
}
console.log(out.join("\n"));
