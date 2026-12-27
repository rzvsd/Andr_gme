globalThis.DBG = true;
import { loadMeshes } from "/home/user/Andr_gme/harness/evidence/T-460/sim/match.mjs";
import { EMPTY_INPUT, createTowerWorld } from "/home/user/Andr_gme/src/tower/towerWorld.js";
import { getHeroDef } from "/home/user/Andr_gme/src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "/home/user/Andr_gme/src/config/progress.js";
import { easedLevel, rivalCreatures } from "/home/user/Andr_gme/src/config/levels.js";
await loadMeshes();
const n = Number(process.argv.at(-1));
const level = easedLevel(n, 0);
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
for (let seed = 1; seed < 4; seed++) {
  let w;
  const log = [];
  w = createTowerWorld([getHeroDef("dot"), ...rivalCreatures(level, "dot").map(getHeroDef)], (k, d) => {
    if (k === "hit" || k === "ko" || k === "down") log.push(`${k} t${d.team ?? d.winner} d=${(w.p1.x - w.p2.x).toFixed(1)} dy=${(w.p1.y - w.p2.y).toFixed(1)}`);
  }, { map: level.map, level, makeRenderer: stub, random: seededRandom(seed) });
  w.resize(844, 390, 1);
  w.resetRound(0); w.setLit(false);
  let tap = 0;
  for (let t = 0; t < 40 && !log.some((l) => l.startsWith("ko")); t += 1 / 60) {
    tap -= 1 / 60;
    w.step(1 / 60, { ...EMPTY_INPUT, shootEdge: tap <= 0 }, true);
    if (tap <= 0) tap = 0.25;
    if (seed===2 && Math.round(t*60)%6===0 && Math.abs(w.p1.x-w.p2.x)<8 && Math.abs(w.p1.y-w.p2.y)<1) log.push(`[${t.toFixed(1)} p1 ${w.p1.x.toFixed(1)},${w.p1.y.toFixed(1)} s${w.p1.shots} r${w.p1.refill.toFixed(1)} | bot ${w.p2.x.toFixed(1)},${w.p2.y.toFixed(1)} s${w.p2.shots} g${w.p2.onGround?1:0} saw${w.p2.bot.saw?1:0} st${w.p1.stillT.toFixed(1)} sT${w.p2.bot.shootT.toFixed(2)}]`);
  }
  console.log(seed, log.join(" | "));
}
