// How long the rank 5 bot with PLUMB needs to fire at a still rival one floor up, per start offset (T-69).
// Then every map: the bot under a still rival at many floor points, how many never fire in 10 s.
// node harness/evidence/T-69/bot-plumb-sweep.mjs [path of another towerWorld.js, for the code before the change]
import { NINJA, PUDD } from "../../../src/hero/characterDef.js";
import { seededRandom } from "../../../src/config/progress.js";
import { MAP_IDS, getMap } from "../../../src/tower/towerMaps.js";
import { pathToFileURL } from "node:url";
const { createTowerWorld } = await import(process.argv[2] ? pathToFileURL(process.argv[2]) : "../../../src/tower/towerWorld.js");

const stub = () => ({ domElement: {}, info: { render: {}, programs: [] }, compile() {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {}, forceContextLoss() {} });
const IDLE = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
const rows = [];
for (const facing of [1, -1]) for (let k = -12; k <= 12; k += 1) {
  const dx = k * 0.25;
  let shot = false;
  const world = createTowerWorld([PUDD, NINJA], (kind, d) => { if (kind === "shot" && d.team === 1) shot = true; }, { map: "spire", botRank: 5, random: seededRandom(7), makeRenderer: stub });
  world.resize(844, 390, 1);
  world.resetRound(0);
  const { p1, p2 } = world;
  world.setLit(true);
  Object.assign(p2, { x: -17, y: 0, vx: 0, vy: 0, facing, onGround: true, climbing: null, weapon: "plumb", uses: 2 });
  Object.assign(p1, { x: -17 + dx, y: 4.5, vx: 0, vy: 0, onGround: true, climbing: null });
  p2.view.respawn(p2); // the drawn arms start at the body, not at the old spawn point
  let tick = 0, flips = 0, last = p2.facing;
  for (; tick < 600 && !shot; tick += 1) {
    world.step(1 / 60, IDLE);
    if (p2.facing !== last) flips += 1;
    last = p2.facing;
  }
  const hp = p1.hp;
  for (let i = 0; i < 40; i += 1) world.step(1 / 60, IDLE);
  rows.push({ facing, dx, firedAfterS: shot ? +(tick / 60).toFixed(2) : "never in 10 s", facingFlips: flips, hit: p1.hp < hp, p1y: +p1.y.toFixed(2) });
  world.dispose();
}
for (const r of rows) console.log(JSON.stringify(r));

const median = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
for (const map of MAP_IDS) {
  const { floors, half } = getMap(map);
  const times = [];
  let runs = 0, never = 0, flips = 0;
  const stuck = [];
  for (const upper of floors) for (const lower of floors) {
    if (upper.y - lower.y < 1.6 || upper.y - lower.y > 5) continue;
    const x0 = Math.max(upper.x0, lower.x0, -half + 0.6), x1 = Math.min(upper.x1, lower.x1, half - 0.6);
    for (let x = x0; x <= x1; x += 0.5) for (const dx of [-1, -0.3, 0, 0.3, 1]) {
      const bx = x - dx;
      if (bx < x0 || bx > x1) continue;
      let shot = false;
      const w = createTowerWorld([PUDD, NINJA], (k, d) => { if (k === "shot" && d.team === 1) shot = true; }, { map, botRank: 5, random: seededRandom(7), makeRenderer: stub });
      w.resize(844, 390, 1);
      w.resetRound(0);
      w.setLit(true);
      Object.assign(w.p2, { x: bx, y: lower.y, vx: 0, vy: 0, facing: 1, onGround: true, climbing: null, weapon: "plumb", uses: 2 });
      Object.assign(w.p1, { x, y: upper.y, vx: 0, vy: 0, onGround: true, climbing: null });
      w.p2.view.respawn(w.p2);
      let i = 0, last = 1;
      for (; i < 600 && !shot; i += 1) {
        w.step(1 / 60, IDLE);
        if (w.p2.facing !== last) flips += 1;
        last = w.p2.facing;
      }
      runs += 1;
      if (shot) times.push(i / 60);
      else { never += 1; stuck.push([+x.toFixed(2), upper.y, dx]); }
      w.dispose();
    }
  }
  console.log(JSON.stringify({ map, runs, neverFired: never, medianS: +median(times).toFixed(2), slowerThan1s: times.filter((t) => t > 1).length, maxS: +Math.max(...times).toFixed(2), flipsPerRun: +(flips / runs).toFixed(1), stuck: stuck.slice(0, 8) }));
}
