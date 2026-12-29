// Map maker of the worlds: a recipe (plan.js: world, shape, rules, seed) in, a map out. The map has the form of the
// hand-made ones (src/tower/towerMaps.js) and more: solid ground, thin floors at any height, and the toys of its rules.
// The same recipe gives the same map on every phone. Order of work: the shape gives the ground, the rules put their toys
// on it, what cannot be reached is taken away, then the furniture takes free places far from each other.

import { createDice, hashString } from "../utils/seeded.js";
import { faultsOf } from "./check.js";
import { both, bothOps, clearFloor, flip, roomOver, sculpt, topsOf, without } from "./geometry.js";
import { GO_UP, RULES, STORY_RULES } from "./rules.js";
import { SHAPES } from "./shapes.js";
import { findWays, floorAtOf, ringOf } from "./ways.js";

export const FLOOR_GAP = 4.5; // of the hand-made maps: lamps and the camera count with it
const SIGHT = 26; // how far a shot flies: two starts on one line are further apart, or something stands between

const near = (a, b) => Math.abs(a - b) < 0.02;
const mirrored = (f, g) => near(f.y, g.y) && near(f.x0, -g.x1) && near(f.x1, -g.x0);

// The floors, solid and thin, inside the map. thin: one jumps through it from below, and can let oneself fall through.
function floorsOf(geo, solids) {
  const solid = topsOf(solids).map((f) => ({ ...f, thin: false }));
  const thin = both(geo.decks).flatMap((k) => clearFloor(k, solids))
    .flatMap((k) => without(k.x0, k.x1, solid.filter((f) => near(f.y, k.y)).map((f) => [f.x0, f.x1])).map(([x0, x1]) => ({ ...k, x0, x1, thin: true })));
  return [...solid, ...thin]
    .map((f) => ({ ...f, x0: Math.max(f.x0, -geo.half), x1: Math.min(f.x1, geo.half) }))
    .filter((f) => f.x1 - f.x0 > 0.5 && f.y < geo.top - 1)
    .sort((a, b) => a.y - b.y || a.x0 - b.x0)
    .map((f) => ({ ...f, level: f.y / FLOOR_GAP }));
}

// What a rule says about the floors: the same on both sides. A belt runs the other way on the mirror image.
function markFloors(floors, rules, d) {
  for (const f of floors) {
    if (f.x0 + f.x1 > 0.02) continue;
    const image = floors.find((g) => mirrored(f, g));
    for (const rule of rules) {
      const mark = rule.floor?.(f, d) ?? {};
      if (image === f && mark.belt) continue; // a belt in the middle would be on one side
      Object.assign(f, mark);
      if (image && image !== f) Object.assign(image, mark, mark.belt ? { belt: -mark.belt } : {});
    }
  }
}

// Pairs of doors that join the floors until all are one house, and no more (the first kids found too many, 2026-12-28).
function setDoors(floors, half, d, isFree) {
  const doors = [];
  const rooms = floors.filter((f) => f.x1 - f.x0 > 4);
  const group = new Map(rooms.map((f) => [f, f]));
  const root = (f) => (group.get(f) === f ? f : root(group.get(f)));
  const taken = new Map(rooms.map((f) => [f, []]));
  const spot = (f) => {
    for (let i = 0; i < 40; i += 1) {
      const x = Math.round((f.x0 + 1.4 + d.next() * (f.x1 - f.x0 - 2.8)) * 2) / 2;
      if (Math.abs(x) > 1.8 && taken.get(f).every((o) => Math.abs(o - x) > 3.4) && isFree(x, f.y)) return x;
    }
    return null;
  };
  const image = (f) => rooms.find((g) => mirrored(f, g)) ?? f;
  let hue = 0;
  const join = (f, g) => {
    const a = spot(f);
    if (a === null) return false;
    taken.get(f).push(a);
    taken.get(image(f)).push(-a);
    const b = spot(g);
    if (b === null) {
      taken.get(f).pop();
      taken.get(image(f)).pop();
      return false;
    }
    taken.get(g).push(b);
    taken.get(image(g)).push(-b);
    for (const s of [1, -1]) {
      const from = { x: a * s, y: f.y, hue }, to = { x: b * s, y: g.y, hue };
      Object.assign(from, { to: { x: to.x, y: to.y } });
      Object.assign(to, { to: { x: from.x, y: from.y } });
      doors.push(from, to);
    }
    hue += 1;
    for (const [p, q] of [[f, g], [image(f), image(g)]]) group.set(root(p), root(q));
    return true;
  };
  // Neighbours in height first, so that a door is a way up or down; far jumps come after.
  const list = d.shuffle(rooms.filter((f) => f.x0 < 0.02));
  const apart = () => new Set(rooms.map(root)).size > 1;
  for (let round = 0; round < 3 || (round < 12 && apart()); round += 1) {
    for (const f of list) {
      const others = d.shuffle(rooms).filter((g) => root(g) !== root(f)).sort((a, b) => Math.abs(a.y - f.y) - Math.abs(b.y - f.y));
      // A door is a way up or down. One to the next room of the same floor only where no other one fits: the first
      // kids lost their way in a manor where most doors led sideways (2026-12-28).
      const [up, side] = [others.filter((g) => Math.abs(g.y - f.y) >= 0.1), others.filter((g) => Math.abs(g.y - f.y) < 0.1)];
      if (!up.slice(0, 5).some((g) => join(f, g)) && round >= 3) side.slice(0, 5).some((g) => join(f, g));
    }
  }
  return doors;
}

// Free places on the floors of the left half: { x, y, f }, every half unit.
function freeSpots(map, floors) {
  const spots = [];
  for (const f of floors) {
    for (let x = Math.ceil((f.x0 + 1) * 2) / 2; x <= Math.min(f.x1 - 1, 0); x += 0.5) {
      const clear = (list, at, by) => list.every((o) => Math.abs(at(o).x - x) > by || Math.abs(at(o).y - f.y) > 0.6);
      if (roomOver(map.solids, x, f.y) < 2.4) continue;
      if (!clear(map.ladders, (l) => ({ x: l.x, y: l.y0 }), 1.4) || !clear(map.ladders, (l) => ({ x: l.x, y: l.y1 }), 1.4)) continue;
      if (!clear(map.pads, (p) => p, 2.4) || !clear(map.doors, (p) => p, 1.9)) continue;
      if (!clear(map.rides, (r) => ({ x: r.ax, y: r.ay }), 2) || !clear(map.rides, (r) => ({ x: r.bx, y: r.by }), 2.5)) continue;
      if (map.lifts.some((l) => Math.abs(l.x - x) < l.w / 2 + 0.8 && f.y >= l.y0 - 0.1)) continue;
      spots.push({ x, y: f.y, f });
    }
  }
  return spots;
}

const far = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * 1.6);

// Takes `count` places, each as far as it can from the ones before and from everything in `taken`.
function spread(spots, count, taken, d, { fits = () => true, gap = 2.2 } = {}) {
  const out = [];
  const pool = spots.filter(fits);
  for (let i = 0; i < count; i += 1) {
    let best = null, bestScore = -1;
    for (const s of pool) {
      const own = Math.min(30, ...out.map((o) => far(s, o)));
      const other = Math.min(9, ...taken.map((o) => far(s, o)));
      if (other < gap || own < 4) continue;
      const score = own + other * 0.8 + d.next() * 5;
      if (score > bestScore) [best, bestScore] = [s, score];
    }
    if (!best) break;
    out.push(best);
    taken.push(best);
  }
  return out;
}

// True when a level shot flies free from a to b.
function seesAcross(map, a, b) {
  if (Math.abs(a.y - b.y) > 1.9) return false;
  const [x0, x1] = [Math.min(a.x, b.x), Math.max(a.x, b.x)];
  if (x1 - x0 > SIGHT) return false;
  const y = Math.max(a.y, b.y) + 0.95;
  return !map.solids.some((r) => r.x0 > x0 && r.x1 < x1 && r.y0 < y && r.y1 > y);
}

const at = (list) => both(list.map(({ x, y, f: _f, ...rest }) => ({ x, y, level: y / FLOOR_GAP, ...rest })));

function furnish(map, geo, d) {
  const left = map.floors.filter((f) => f.x0 < 0);
  const spots = freeSpots(map, left);
  const taken = [];
  const depth = geo.lava ? 3 : -1;
  const startFits = (s) => s.y > depth && s.x < -Math.min(10, map.half * 0.4) && !seesAcross(map, s, { x: -s.x, y: s.y }) && !s.f.belt && s.f.x1 - s.f.x0 > 3;
  // Where the sides join, the far corners of a map are neighbours: there the two start halfway, on two floors.
  const loop = map.env.wrap;
  const loopFits = (s) => Math.abs(s.x + map.half / 2) < 3.4 && s.f.x1 - s.f.x0 > 3;
  const starts = spread(spots, 4, taken, d, { fits: loop ? loopFits : startFits });
  map.spawns = starts.map(({ x, y }, i) => {
    const other = loop ? starts[(i + 2) % starts.length] : { x, y };
    return [{ x, y, facing: 1 }, { x: -other.x, y: other.y, facing: -1 }];
  });
  const wide = (w) => (s) => s.f.x1 - s.f.x0 > w && s.x < -1.5;
  map.lockers = at(spread(spots, map.half < 25 ? 2 : 3, taken, d, { fits: (s) => wide(4)(s) && !s.f.belt && s.x > 2.4 - map.half, gap: 2.6 })); // not half in the wall
  // Lamps hang from what is above them, or stand on a post.
  const lampFits = (s) => s.f.x1 - s.f.x0 > 3.5 && s.x < -0.9 && (roomOver(map.solids, s.x, s.y) >= 3.4 || geo.closed);
  map.lamps = at(spread(spots, map.half < 25 ? 3 : 5, taken, d, { fits: lampFits }).map((s) => {
    const over = Math.min(roomOver(map.solids, s.x, s.y), ...map.floors.filter((f) => f.y > s.y + 2 && s.x > f.x0 && s.x < f.x1).map((f) => f.y - s.y - 0.4));
    return { ...s, hang: over < 6.5 ? over : 0 };
  }));
  const guns = ["wide", "quiet", "flare", "trap", "bouncer", "punch"];
  const places = spread(spots, 8, taken, d, { fits: (s) => s.x < -0.9 && s.f.x1 - s.f.x0 > 2.4 });
  map.pickups = at(places.slice(0, 5).map((s, i) => ({ ...s, weapon: guns[i % guns.length] })));
  map.more = at(places.slice(5));
  const boxes = geo.cake || geo.swim ? 0 : map.half < 25 ? 1 : d.int(3, 5);
  // On small islands the crates are the only cover, so they stand on shorter floors too.
  const [boxFloor, boxEdge] = geo.noGround ? [5.9, 1.8] : [8, 2.4];
  const boxFits = (s) => s.x < -2 && s.f.x1 - s.f.x0 > boxFloor && s.x - s.f.x0 > boxEdge && s.f.x1 - s.x > boxEdge && roomOver(map.solids, s.x, s.y) > 3.3 && !s.f.belt;
  map.crates = at(spread(spots, boxes, taken, d, { fits: boxFits }).map((s) => ({ ...s, stack: 1 })));
  return starts.length === 4 && places.length >= 6 && map.lamps.length >= 4;
}

// Cake between the floors: two rows of blocks in each storey. The places of the furniture and the ladders stay free.
function fillCake(map, d) {
  const blocks = [];
  const W = 1.6, H = 2.05;
  const keep = [...map.spawns.flat().map((s) => ({ ...s, by: 2.4 })), ...map.lockers.map((s) => ({ ...s, by: 1 })), ...map.lamps.map((s) => ({ ...s, by: 0.9 })),
    ...map.ladders.flatMap((l) => [{ x: l.x, y: l.y0, by: 1.2 }])];
  const first = d.int(0, 2);
  let storey = 0;
  for (const f of map.floors) {
    if (f.x1 - f.x0 < 8 || f.x0 > -W) continue;
    // Every storey is a cake of its own: one taste, here and there a piece of another.
    const own = (first + storey) % 3, taste = () => (d.chance(0.1) ? d.int(0, 2) : own);
    storey += 1;
    const n = Math.floor((Math.min(f.x1, 0) - 0.0001 - f.x0) / W);
    for (let i = 0; i < n; i += 1) {
      const x0 = f.x0 + i * W;
      const hole = d.chance(0.05);
      for (const row of [0, 1]) {
        const r = { x0, x1: x0 + W, y0: f.y + row * H, y1: f.y + (row + 1) * H };
        // Out on a step of the cake, with the sky over it, the second row is only here and there.
        const inside = map.floors.some((g) => g.y > f.y + 1 && g.y < f.y + 6 && g.x0 < r.x0 && g.x1 > r.x1);
        if (hole || (row === 1 && d.chance(inside ? 0.1 : 0.72))) continue;
        const image = { x0: -r.x1, x1: -r.x0, y0: r.y0, y1: r.y1 };
        const free = (b) => roomOver(map.solids, (b.x0 + b.x1) / 2, f.y) > b.y1 - f.y && !keep.some((k) => Math.abs(k.y - f.y) < 0.1 && k.x > b.x0 - k.by && k.x < b.x1 + k.by);
        if (free(r) && free(image)) blocks.push({ ...r, taste: taste() }, { ...image, taste: taste() });
      }
    }
  }
  return blocks;
}

// recipe: { id, n, name, world, shape, rules: [ids], seed }. Returns the map, or null when this seed gives no fair one.
export function buildWorld(recipe) {
  const { id, n, name, world, shape, rules: ruleIds, seed } = recipe;
  const d = createDice(hashString(`world:${shape}:${ruleIds.join("+")}:${seed}`));
  const rules = ruleIds.map((r) => RULES[r] ?? STORY_RULES[r]);
  const geo = Object.assign({ rides: [], ladders: [], pads: [], lifts: [], parts: [] }, SHAPES[shape](d));
  for (const rule of rules) rule.place?.(geo, d);
  for (const l of geo.links) GO_UP[rules[0].goUp](geo, l, d);
  const ops = bothOps(geo.ops);
  const solids = sculpt(ops);
  const map = {
    id, name, world, shape, rules: ruleIds, seed, look: world, hue: 0, made: true, number: n, tip: rules[0].tips?.[world] ?? rules[0].tip,
    half: geo.half, floorGap: FLOOR_GAP, levels: Math.round(geo.top / FLOOR_GAP), top: geo.top,
    solids, hollows: sculpt(ops, "cut"), floors: floorsOf(geo, solids),
    ladders: both(geo.ladders), pads: both(geo.pads), lifts: both(geo.lifts).map((l) => (l.loop && l.x > 0 ? { ...l } : l)), rides: both(geo.rides), doors: [],
    env: Object.assign({}, ...rules.map((r) => r.env)), swim: Boolean(geo.swim), lava: geo.lava ?? null, wind: geo.wind ?? null,
    fall: Boolean(geo.noGround), tiles: Boolean(geo.tiles), closed: Boolean(geo.closed), openTop: Boolean(geo.openTop), blocks: [], crates: [],
    parts: both(geo.parts), // which ground is built, and of what: for the painters only
  };
  markFloors(map.floors, rules, d);
  if (rules[0].goUp === "door") {
    map.doors = setDoors(map.floors, map.half, d, (x, y) => roomOver(map.solids, x, y) > 3);
  }
  if (!map.swim) {
    // Thin floors that nobody gets to, or away from, are taken out; solid ones make the seed useless.
    let whole = false;
    for (let i = 0; i < 5 && !whole; i += 1) {
      const ring = ringOf(findWays(map));
      const lost = map.floors.filter((f) => !ring.has(f));
      whole = !lost.length;
      if (lost.some((f) => !f.thin && f.x1 - f.x0 > 2.4)) return null;
      const out = new Set(lost.flatMap((f) => [f, map.floors.find((g) => mirrored(f, g))]));
      if (whole) break;
      map.floors = map.floors.filter((f) => !out.has(f));
      map.ledges = [...(map.ledges ?? []), ...[...out].filter((f) => f && !f.thin)];
    }
    if (!whole) return null;
  }
  if (!furnish(map, geo, d)) return null;
  if (geo.cake) map.blocks = fillCake(map, d);
  return map;
}

// The map of a recipe: the first seed whose map is fair and does what its rule says (check.js).
const TRIES = 40;
export function makeWorld(recipe) {
  for (let i = 0; i < TRIES; i += 1) {
    const map = buildWorld({ ...recipe, seed: recipe.seed + i });
    if (map && !faultsOf(map, { reached: !map.crates.length }).length) return map;
  }
  return null;
}

export { flip, floorAtOf };
