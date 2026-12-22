// Measures the DDC 5 rows in the real tower world (stub renderer, 60 Hz), so the same script runs on the code before
// and after T-200. Also: which same-level gaps the player and the bot cross.
// node harness/evidence/T-200/probe.mjs
import { createTowerWorld } from "../../../src/tower/towerWorld.js";
import { MAP_IDS, getMap } from "../../../src/tower/towerMaps.js";
import { NINJA, PUDD } from "../../../src/hero/characterDef.js";
import { seededRandom } from "../../../src/config/progress.js";

const DT = 1 / 60;
const stub = () => ({ domElement: {}, info: { render: {}, programs: [] }, compile() {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {}, forceContextLoss() {} });
const IDLE = { moveX: 0, up: false, down: false, jumpEdge: false, shootEdge: false };
const make = (map, seed = 7) => {
  const w = createTowerWorld([PUDD, NINJA], () => {}, { map, botRank: 3, makeRenderer: stub, random: seededRandom(seed) });
  w.resize(844, 390, 1);
  w.resetRound(0);
  return w;
};
const round = (n, d = 3) => Number(n.toFixed(d));
function rows() {
  const out = {};
  let w = make("tower");
  const bare = (input) => { Object.assign(w.p2, { x: 39, y: 22.5, vx: 0, vy: 0 }); w.step(DT, { ...IDLE, ...input }); };
  const put = (p) => Object.assign(w.p1, { x: 20, y: 0, vx: 0, vy: 0, onGround: true, climbing: null, ...p });
  put({ x: 18 });
  let n = 0;
  while (w.p1.vx < 6.999 && n < 60) { bare({ moveX: 1 }); n += 1; }
  out.ticksToFullSpeed = n;
  const x0 = w.p1.x;
  n = 0;
  while (w.p1.vx > 0 && n < 60) { bare({}); n += 1; }
  out.slide = round(w.p1.x - x0);
  put({ x: 22, vx: -7 });
  n = 0;
  while (w.p1.vx < 6.999 && n < 60) { bare({ moveX: 1 }); n += 1; }
  out.turnTicks = n;
  put({ x: 22 });
  bare({ jumpEdge: true });
  n = 1;
  let apex = w.p1.y;
  while (!w.p1.onGround && n < 120) { bare({}); n += 1; apex = Math.max(apex, w.p1.y); }
  out.apex = round(apex);
  out.airTicks = n;
  // A fall through the middle hole of the tower from the top level.
  put({ x: 13, y: 22.5, onGround: false });
  let low = 0;
  for (let i = 0; i < 120; i += 1) { bare({}); low = Math.min(low, w.p1.vy); }
  out.lowestVy = round(low);
  // Coyote: run off the edge of tower level 1 (x1 = -5) and press jump k ticks after the ground is gone.
  out.coyote = [1, 2, 3, 4, 5, 6, 7].filter((k) => {
    put({ x: -7, y: 4.5, vx: 7 });
    let off = -1;
    for (let i = 0; i < 60; i += 1) {
      const press = off >= 0 && i === off + k;
      bare({ moveX: 1, jumpEdge: press });
      if (press) return w.p1.vy > 0;
      if (off < 0 && !w.p1.onGround) off = i;
    }
    return false;
  });
  w.dispose();
  return out;
}

const gapsOf = (map) => map.floors.flatMap((a) => map.floors
  .filter((b) => b.y === a.y && b.x0 > a.x1 && !map.floors.some((c) => c.y === a.y && c.x0 > a.x1 && c.x0 < b.x0))
  .map((b) => ({ a, b, gap: b.x0 - a.x1 })));

function playerCrosses(map, { a, b }) {
  for (let lead = 0; lead < 12; lead += 1) {
    const w = make(map.id);
    Object.assign(w.p1, { x: a.x1 - 2.0 - lead * 0.01, y: a.y, vx: 7, vy: 0, onGround: true });
    for (let i = 0; i < 120; i += 1) {
      Object.assign(w.p2, { x: map.half - 1, y: 0, vx: 0 });
      // Jump on the last tick on the floor.
      const jump = w.p1.onGround && w.p1.x + 7 * DT > a.x1 + (globalThis.HELP ?? 0.3);
      w.step(DT, { ...IDLE, moveX: 1, jumpEdge: jump });
      if (w.p1.x > b.x0 + 0.2) break;
    }
    const ok = w.p1.onGround ? w.p1.y === b.y : w.p1.y > b.y;
    w.dispose();
    if (ok) return true;
  }
  return false;
}
// The bot hears a loud sound across the gap: from how many of 20 start places does it land on the far floor?
function botCrosses(map, { a, b }, side) {
  let ok = 0;
  for (let k = 0; k < 20; k += 1) {
    const w = make(map.id, k + 1);
    const from = side > 0 ? a.x1 - 2 - k * 0.031 : b.x0 + 2 + k * 0.031;
    const to = side > 0 ? b.x0 + 2 : a.x1 - 2;
    Object.assign(w.p2, { x: from, y: a.y, vx: 0, vy: 0, onGround: true, facing: side });
    w.p1.locker = w.lockers[0];
    for (let i = 0; i < 150; i += 1) {
      if (i === 0) w.events.push({ x: to, y: a.y, kind: "shot", who: w.p1, loud: true, t: 0, fx: to, fy: a.y, heard: false });
      w.step(DT, IDLE);
      if (w.p2.y < a.y - 0.6) break; // it fell into the hole
      if (w.p2.onGround && w.p2.y === a.y && (side > 0 ? w.p2.x > b.x0 - 0.5 : w.p2.x < a.x1 + 0.5)) {
        ok += 1;
        break;
      }
    }
    w.dispose();
  }
  return ok;
}

try {
  const m = await import("../../../src/tower/movement.js");
  globalThis.HELP = m.EDGE_HELP;
  console.log("movement.js: present");
} catch {
  console.log("movement.js: MISSING");
}
console.log("DDC 5 targets: 6 ticks, slide 0.27 +-0.03, turn <= 8, apex 2.55 to 2.65, air 46 +-1, vy >= -22, coyote 1 to 5");
console.log(JSON.stringify(rows()));
for (const id of MAP_IDS) {
  const map = getMap(id);
  for (const g of gapsOf(map).filter(({ a, b }) => a.x1 < 0 || Math.abs(a.x1 + b.x0) < 0.01)) {
    const line = { map: id, y: g.a.y, from: g.a.x1, to: g.b.x0, gap: g.gap, playerCrosses: playerCrosses(map, g) };
    if (g.gap <= 6) Object.assign(line, { botRight: `${botCrosses(map, g, 1)} of 20`, botLeft: `${botCrosses(map, g, -1)} of 20` });
    console.log(JSON.stringify(line));
  }
}
