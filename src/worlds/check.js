// Is a map good enough to play, and different enough from another? The map maker throws away what fails here
// (makeWorld), and scripts/check-worlds.mjs tries a thousand numbers.
import { roomOver } from "./geometry.js";
import { STAND_ROOM, findWays, ringOf } from "./ways.js";

const near = (a, b, by = 0.02) => Math.abs(a - b) < by;
const wide = (f) => f.x1 - f.x0;

// Does the map do what its rule says? A map that promises mushrooms must have some.
const SHOWS = {
  ice: (m) => m.floors.filter((f) => f.icy).reduce((sum, f) => sum + wide(f), 0) > m.half,
  moon: (m) => m.top >= 17,
  bounce: (m) => m.pads.length >= 6,
  swim: (m) => m.swim,
  lifts: (m) => m.lifts.length >= 4,
  doors: (m) => m.doors.length >= 8,
  lava: (m) => m.floors.some((f) => f.y > m.lava.high + 3) && m.floors.some((f) => f.y < m.lava.high),
  cake: (m) => m.blocks.length >= 40,
  wind: (m) => Boolean(m.wind),
  loop: (m) => m.env.wrap,
  calm: (m) => m.ladders.length >= 6,
};

// What is wrong with a map, in words; none: it can be played.
export function faultsOf(map, { reached = false } = {}) { // reached: the map maker has walked it, and no crate came after
  const faults = map.rules.filter((r) => !SHOWS[r](map)).map((r) => `${r} does not show`);
  const same = (list, keys) => list.every((a) => list.some((b) => keys.every(([k, l]) => near(a[k], -b[l])) && near(a.y ?? a.y0, b.y ?? b.y0)));
  if (!same(map.floors, [["x0", "x1"], ["x1", "x0"]])) faults.push("the halves differ");
  if (!reached && !map.swim && ringOf(findWays(map)).size !== map.floors.length) faults.push("a place cannot be reached");
  for (const [a, b] of map.spawns) {
    if (near(a.y, b.y, 1) && Math.abs(a.x - b.x) < 12) faults.push("the starts see each other");
    for (const s of [a, b]) if (roomOver(map.solids, s.x, s.y) < STAND_ROOM) faults.push("a start is in a wall");
  }
  const under = (p, y) => map.floors.some((f) => near(f.y, y, 0.05) && p.x > f.x0 - 0.7 && p.x < f.x1 + 0.7);
  if (!map.doors.every((p) => under(p, p.y))) faults.push("a door hangs in the air");
  if (!map.pads.every((p) => under(p, p.y))) faults.push("a mushroom hangs in the air");
  if (!map.ladders.every((l) => under(l, l.y0) && under(l, l.y1))) faults.push("a ladder ends in the air");
  return faults;
}

// How far two maps are from each other, 0 (the same) to 1: what it looks like, how one stands and moves in it, what it
// does, and its size. Two maps in a row have 0.6 or more: another world, another shape and another rule.
export function distance(a, b) {
  const share = (list, other) => list.some((r) => other.includes(r));
  const size = Math.min(1, Math.abs(a.half - b.half) / 20 + Math.abs(a.top - b.top) / 14);
  const floors = (m) => m.floors.length / (m.half * m.top);
  const dense = Math.min(1, Math.abs(floors(a) - floors(b)) / Math.max(floors(a), floors(b)));
  return (a.world !== b.world) * 0.25 + (a.shape !== b.shape) * 0.25 + !share(a.rules, b.rules) * 0.25 + size * 0.15 + dense * 0.1;
}
