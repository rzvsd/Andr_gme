// Ways: how one gets from each floor of a map to the others. A robot walks by them, and the map maker proves with them that
// every place can be reached. Nobody writes them by hand: for each pair of floors a test fighter tries out some jumps with
// the real movement (movement.js) and the rules of the map, and what works is a way. So a new shape or a new rule needs
// nothing here.
// A way: { to, x: where it starts, kind, cost } and, by kind,
//   "jump" | "drop" | "through" | "pad"   land: the x to steer to in the air, via: the mushroom to land on first
//   "climb"  climb: 1 up, -1 down     "ride"  dir     "door"     "lift"  lift, up     "walk"

import { AIR_ACCEL, BODY_H, EDGE_HELP, JUMP, RISE_GRAVITY, RUN, floorUnder, stepMove, surfacesOf } from "../tower/movement.js";

const DT = 1 / 60;
const CLIMB = 5;
const DROP = 0.06; // how far through a thin floor one is put, to fall on

// Which side the wrap makes shorter.
export const shortWay = (dx, map) => (map.env?.wrap && Math.abs(dx) > map.half ? dx - Math.sign(dx) * 2 * map.half : dx);

// The stick in the air: toward x, and let go in time to stop there.
export function airStick(f, x, map) {
  const dx = shortWay(x - f.x, map);
  const slide = f.vx * dx > 0 ? (f.vx * f.vx) / (2 * AIR_ACCEL) : 0;
  return Math.abs(dx) < 0.2 || Math.abs(dx) < slide + 0.05 ? 0 : Math.sign(dx);
}

// The floor a point belongs to: the highest one under it.
export function floorAtOf(map) {
  return (x, y) => {
    let best = null;
    for (const s of map.floors) if (s.y < y + 0.1 && x >= s.x0 - EDGE_HELP && x <= s.x1 + EDGE_HELP && (!best || s.y > best.y)) best = s;
    return best;
  };
}

// One try: from x on floor s, steer to `land` on floor t. Returns the seconds it took, or 0.
function tryOut(map, surfaces, floorAt, s, t, { x, land, jump, through, via }) {
  const f = { x, y: s.y, vx: 0, vy: 0, facing: 1, onGround: true, blocked: false, coyote: 0, turn: 0, speed: 1 };
  if (through) Object.assign(f, { y: s.y - DROP, onGround: false, vy: -1 });
  let thrown = !via;
  for (let i = 0; i < 260; i += 1) {
    const aim = thrown ? land : via.x;
    const out = stepMove(f, { moveX: f.onGround ? Math.sign(shortWay(aim - f.x, map)) : airStick(f, aim, map), jumpEdge: jump && i === 0 }, surfaces, DT);
    if (map.env.wrap && Math.abs(f.x) > map.half) f.x -= Math.sign(f.x) * 2 * map.half;
    if (out.threw) thrown = true;
    if (f.y < -4) return 0;
    if (f.onGround && (i > 3 || !jump)) {
      const at = floorAt(f.x, f.y);
      if (at === t && Math.abs(f.y - t.y) < 0.02) return (i + 1) * DT;
      if (at !== s || f.y !== s.y || i > 60) return 0;
    }
  }
  return 0;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function findWays(map) {
  const surfaces = surfacesOf(map);
  Object.assign(surfaces.env, map.env, { wind: 0 });
  for (const p of map.pads) surfaces.stand.push({ x0: p.x0, x1: p.x1, y: p.cap, bounce: p.bounce });
  const floorAt = floorAtOf(map);
  const ways = new Map(map.floors.map((s) => [s, []]));
  const put = (s, way) => {
    const list = ways.get(s);
    const same = list.findIndex((w) => w.to === way.to && Math.abs(w.x - way.x) < 6);
    if (same < 0) list.push(way);
    else if (way.cost < list[same].cost) list[same] = way;
  };
  if (map.swim) return ways;

  const gravity = map.env.gravity ?? 1;
  const apex = (JUMP * JUMP) / (2 * RISE_GRAVITY * gravity);
  const air = (2 * JUMP) / (RISE_GRAVITY * gravity); // about how long a jump lasts
  for (const s of map.floors) {
    for (const t of map.floors) {
      if (s === t) continue;
      const dy = t.y - s.y;
      if (dy === 0 && (Math.abs(t.x0 - s.x1) < 0.7 || Math.abs(s.x0 - t.x1) < 0.7)) { // one floor in two pieces
        put(s, { to: t, x: t.x0 > s.x0 ? t.x0 + 0.6 : t.x1 - 0.6, kind: "walk", cost: 0.5 });
        continue;
      }
      const gap = Math.max(0, t.x0 - s.x1, s.x0 - t.x1);
      const round = map.env.wrap ? Math.max(0, 2 * map.half - Math.max(t.x1, s.x1) + Math.min(t.x0, s.x0)) : Infinity;
      if (dy > apex + 0.2 || Math.min(gap, round) > RUN * (air + Math.max(0, -dy) * 0.06) + 1) continue;
      if (dy < -14) continue;
      const tries = [];
      const lo = Math.max(s.x0, t.x0), hi = Math.min(s.x1, t.x1);
      const inS = (x) => clamp(x, s.x0 - 0.2, s.x1 + 0.2);
      const inT = (x) => clamp(x, t.x0 + Math.min(0.9, (t.x1 - t.x0) / 2), t.x1 - Math.min(0.9, (t.x1 - t.x0) / 2));
      if (dy > 0.01) {
        if (hi - lo > 0.6) for (const x of [lo + 0.5, (lo + hi) / 2, hi - 0.5]) tries.push({ x: inS(x), land: inT(x), jump: true });
        for (const x of [t.x0 - 0.7, t.x1 + 0.7, t.x0 - 2.5, t.x1 + 2.5]) if (x > s.x0 - 0.3 && x < s.x1 + 0.3) tries.push({ x, land: inT(x), jump: true });
        if (hi - lo <= 0.6) for (const x of [s.x0 - 0.2, s.x1 + 0.2]) tries.push({ x, land: inT(x), jump: true });
      } else {
        if (s.thin && hi - lo > 0.6) for (const x of [lo + 0.4, (lo + hi) / 2, hi - 0.4]) tries.push({ x: inS(x), land: inT(x), through: true });
        for (const [x, side] of [[s.x0, -1], [s.x1, 1]]) {
          if (map.env.wrap && Math.abs(x) >= map.half - 0.4) continue; // no edge there: the floor goes on at the other side
          tries.push({ x, land: inT(x + side * 1.4), drop: true }, { x: x + side * 0.2, land: inT(x + side * 3), jump: true });
        }
      }
      for (const go of tries) {
        const time = tryOut(map, surfaces, floorAt, s, t, go);
        if (time) put(s, { to: t, x: go.x, land: go.land, kind: go.jump ? "jump" : go.through ? "through" : "drop", cost: time * RUN });
      }
    }
    // Mushrooms on this floor (or on a step of it).
    for (const p of map.pads) {
      if (floorAt(p.x, p.y + 0.05) !== s) continue;
      for (const t of map.floors) {
        if (t.y < p.cap + 1 || t.y > p.y + 14 || t.x0 > p.x + 7 || t.x1 < p.x - 7) continue;
        const land = clamp(p.x, t.x0 + 0.9, t.x1 - 0.9);
        for (const x of [p.x - 1.9, p.x + 1.9]) {
          if (x < s.x0 || x > s.x1) continue;
          const time = tryOut(map, surfaces, floorAt, s, t, { x, land, jump: true, via: p });
          if (time) put(s, { to: t, x, land, via: p.x, kind: "pad", cost: time * RUN });
        }
      }
    }
    // Where the deep brings one back from above: over the end of a floor with nothing below it.
    if (map.fall) {
      for (const [x, side] of [[s.x0, -1], [s.x1, 1]]) {
        const out = x + side * 1.2;
        if (Math.abs(out) > map.half - 1 || floorAt(out, s.y - 0.2)) continue;
        const t = map.floors.filter((o) => o !== s && out > o.x0 - 4 && out < o.x1 + 4).sort((a, b) => b.y - a.y)[0];
        if (t) put(s, { to: t, x, land: clamp(out, t.x0 + 0.9, t.x1 - 0.9), kind: "fall", cost: 45 });
      }
    }
    if (map.env.wrap && s.x1 >= map.half - 0.4) {
      const t = map.floors.find((o) => o !== s && o.y === s.y && o.x0 <= -map.half + 0.4);
      if (t) {
        put(s, { to: t, x: map.half + 1, kind: "walk", cost: 1 });
        put(t, { to: s, x: -map.half - 1, kind: "walk", cost: 1 });
      }
    }
  }
  for (const l of map.ladders) {
    const low = floorAt(l.x, l.y0), high = floorAt(l.x, l.y1);
    if (!low || !high || low === high) continue;
    const cost = (l.y1 - l.y0) * (RUN / CLIMB);
    ways.get(low).push({ to: high, x: l.x, climb: 1, kind: "climb", cost });
    ways.get(high).push({ to: low, x: l.x, climb: -1, kind: "climb", cost });
  }
  for (const r of map.rides) {
    const s = floorAt(r.ax, r.ay), t = floorAt(r.bx, r.by);
    const dir = Math.sign(r.bx - r.ax);
    if (s && t) ways.get(s).push({ to: t, x: r.ax, dir, kind: "ride", cost: Math.hypot(r.bx - r.ax, r.by - r.ay) / 2 });
  }
  for (const door of map.doors) {
    const s = floorAt(door.x, door.y), t = floorAt(door.to.x, door.to.y);
    if (s && t && s !== t) ways.get(s).push({ to: t, x: door.x, kind: "door", cost: 4 });
  }
  for (const lift of map.lifts) {
    const w = lift.w / 2 + 0.6;
    const stops = [...map.floors].filter((s) => s.y >= lift.y0 - 0.01 && s.y <= lift.y1 + 0.01 &&
      (lift.loop ? [lift.x - w, lift.x + w].some((x) => x > s.x0 - 0.1 && x < s.x1 + 0.1) || (s.x0 < lift.x && s.x1 > lift.x)
        : floorAt(lift.x - w, s.y) === s || floorAt(lift.x + w, s.y) === s || floorAt(lift.x, s.y) === s) &&
      (lift.loop || Math.abs(s.y - lift.y0) < 0.02 || Math.abs(s.y - lift.y1) < 0.02));
    for (const s of stops) {
      for (const t of stops) {
        const up = t.y > s.y;
        if (s === t || (lift.loop && t.y !== s.y && (lift.loop > 0) !== up) || t.y === s.y) continue;
        ways.get(s).push({ to: t, x: lift.x, lift, up, kind: "lift", cost: 6 + (Math.abs(t.y - s.y) / lift.speed) * RUN });
      }
    }
  }
  return ways;
}

// The floors that one gets to from `start`.
export function reachFrom(ways, start) {
  const seen = new Set([start]);
  const todo = [start];
  while (todo.length) for (const w of ways.get(todo.pop())) if (!seen.has(w.to)) (seen.add(w.to), todo.push(w.to));
  return seen;
}

// The floors that can all be reached from each other: the largest such group.
export function ringOf(ways) {
  let best = new Set();
  const floors = [...ways.keys()];
  const reach = new Map(floors.map((s) => [s, reachFrom(ways, s)]));
  for (const s of floors) {
    const ring = new Set([...reach.get(s)].filter((t) => reach.get(t).has(s)));
    if (ring.size > best.size) best = ring;
  }
  return best;
}

export const STAND_ROOM = BODY_H;
export { floorUnder };
