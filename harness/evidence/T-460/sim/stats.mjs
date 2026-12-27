// T-461: who hits whom in masher matches, and what the robot was doing when it was hit.
import { loadMeshes } from "./match.mjs";
import { EMPTY_INPUT, createTowerWorld } from "../../../../src/tower/towerWorld.js";
import { getHeroDef } from "../../../../src/scenes/versus/versusHeroLayer.js";
import { seededRandom } from "../../../../src/config/progress.js";
import { easedLevel, rivalCreatures } from "../../../../src/config/levels.js";
import { armForWorld } from "../../../../src/config/armoury.js";
const arm = process.env.ARM ? armForWorld({ id: process.env.ARM, level: 1 }) : null;
await loadMeshes();
const n = Number(process.argv.at(-1));
const level = easedLevel(n, 0);
const stub = () => ({ domElement: {}, info: { render: { calls: 0, triangles: 0 }, programs: [] }, compile() {}, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, forceContextLoss() {} });
const S = { shots: [0, 0], hits: [0, 0], state: {}, dist: [], roundT: [] };
for (let seed = 1; seed <= 8; seed++) {
  let w, ko = false;
  w = createTowerWorld([getHeroDef("dot"), ...rivalCreatures(level, "dot").map(getHeroDef)], (k, d) => {
    if (k === "shot") S.shots[d.team] += 1;
    if (k === "ko") ko = true;
    if (k === "shot" && d.team === 1) S.rshot = (S.rshot ?? 0) + 1;
    if (k === "hit") {
      const by = 1 - d.team; S.hits[by] += 1;
      if (by === 0) { const b = w.p2.bot; const st = b.aiming ? "aiming" : b.burst ? "burst" : w.p2.shots <= 0 ? "empty" : !w.p2.onGround ? "air" : "other"; S.state[st] = (S.state[st] ?? 0) + 1; S.dist.push(Math.abs(w.p1.x - w.p2.x)); }
    }
  }, { map: level.map, level, arm, makeRenderer: stub, random: seededRandom(seed * 7) });
  w.resize(844, 390, 1);
  const rnd = seededRandom(seed * 13), mash = { t: 0, x: 1 };
  for (let r = 0; r < 3; r++) {
    w.resetRound(r); w.setLit(false); ko = false; let tap = 0, t = 0;
    for (; t < 60 && !ko; t += 1 / 60) {
      tap -= 1 / 60; mash.t -= 1 / 60;
      if (mash.t <= 0) { mash.t = 0.3 + rnd() * 0.6; mash.x = rnd() < 0.5 ? -1 : 1; }
      w.step(1 / 60, { ...EMPTY_INPUT, moveX: mash.x, jumpEdge: rnd() < 0.02, shootEdge: tap <= 0 }, true);
      if (tap <= 0) tap = 0.25;
    }
    S.roundT.push(Math.round(t));
  }
  w.dispose();
}
S.dist = S.dist.map((d) => d.toFixed(1)).sort().join(" ");
console.log(n, JSON.stringify(S));
