// Map maker: draws a new map from its number, by rules (harness/design/level-ladder.md). The same number gives the same
// map on every phone, so a challenge link needs only the level. Any number works; nothing is stored.
// A made map has the form of the hand-made ones in towerMaps.js: the left half, mirrored, so both sides are fair.
// Order of work: a shape gives the floors, then ladders join them, then the furniture takes free places. A map that
// breaks a rule (`usable`) is thrown away and the next roll is tried.
// Changing what this file draws changes every made map: raise LEVEL_RULES (config/levels.js) when you do.

import { createDice, hashString } from "../utils/seeded.js";

export const FLOOR_GAP = 4.5;
const SEED = "map:1";
const TRIES = 400;
export const PICKUP_SPOTS = 8; // pickup places of a made map; each is a mirrored pair

const snap = (v) => Math.round(v * 2) / 2; // every place is on half units
const sum = (list) => list.reduce((a, b) => a + b, 0);

// ---------- floors ----------
// The floor between x0 and x1 (x1 = 0: up to the middle, so the mirror image goes on) with up to `holes` drop holes
// that a run jump crosses.
function split(d, x0, x1, holes) {
  const room = x1 - x0;
  let n = holes;
  while (n > 0 && room < n * 5 + (n + 1) * 5) n -= 1;
  const gaps = Array.from({ length: n }, () => snap(4 + d.next() * 1.5));
  const weights = Array.from({ length: n + 1 }, () => 0.4 + d.next());
  const spare = room - sum(gaps) - (n + 1) * 5;
  const pieces = [];
  let x = x0;
  weights.forEach((w, i) => {
    const end = i === n ? x1 : x + snap(5 + (spare * w) / sum(weights));
    pieces.push([x, end]);
    x = end + gaps[i];
  });
  return pieces;
}

// Each shape: (dice, half width, levels) -> level -> the floor pieces of the left half. Level 0 is always whole.
const SHAPES = {
  // Wide floors with holes; every second one stays off the walls.
  stack: (d, half) => (level) => split(d, level % 2 ? -half : -half + d.int(3, 8), level % 2 && d.chance(0.5) ? -2.5 : 0, half > 30 ? 2 : 1),
  // An open shaft down the middle, with a bridge on every third floor.
  shaft: (d, half) => {
    const edge = d.pick([2.5, 4.5, 6]);
    return (level) => (level % 3 === 2 ? split(d, -half + d.int(2, 6), 0, 1) : split(d, -half, -edge, half > 24 ? 1 : 0));
  },
  // Two towers with decks between them.
  twin: (d, half) => {
    const edge = snap(half * (0.32 + d.next() * 0.12));
    return (level) => {
      const tower = split(d, level % 2 ? -half : -half + d.int(1, 4), -edge, half > 34 ? 1 : 0);
      return level % 2 ? tower : [...tower, [-edge + 5, 0]];
    };
  },
  // Floors get shorter toward the top.
  pyramid: (d, half, levels) => {
    const step = (half - 11) / (levels - 1);
    return (level) => split(d, snap(-half + step * level), level % 2 && level < levels - 1 && d.chance(0.6) ? -2.5 : 0, half - step * level > 24 ? 1 : 0);
  },
  // Galleries along the walls: the opening in the middle grows toward the top.
  bowl: (d, half, levels) => {
    const step = (half - 13) / (levels - 1);
    return (level) => (level === levels - 1 ? split(d, -half + 2, 0, 2) : split(d, -half, snap(-2.5 - step * (level - 1)), half > 28 ? 1 : 0));
  },
  // Wall floors and middle decks take turns.
  zigzag: (d, half) => {
    const inner = snap(half * 0.28), outer = snap(half * 0.74);
    return (level) => (level % 2 ? split(d, -half, -inner, half > 26 ? 1 : 0) : split(d, -outer, 0, half > 30 ? 1 : 0));
  },
  // Many short shelves.
  shelves: (d, half) => (level) => split(d, -half + d.int(0, 5), level % 2 ? 0 : -2.5, half > 32 ? 3 : 2),
};
const SHAPE_IDS = Object.keys(SHAPES);

// The look of a map (theme, surprise, painted menu world) and the sizes that suit it.
const LOOKS = {
  tower: { half: [26, 40], levels: [4, 6], crates: [2, 4] },
  warehouse: { half: [32, 44], levels: [3, 5], crates: [5, 8] },
  spire: { half: [19, 27], levels: [6, 8], crates: [2, 4] },
};
const LOOK_IDS = Object.keys(LOOKS);

// ---------- ladders ----------
const LADDER_MARGIN = 1;
const NEAREST_MIDDLE = -2.5; // a ladder and its mirror image never touch

function makeLadders(d, floors) {
  const ladders = [];
  const near = (x, level, room) => ladders.some((l) => Math.abs(l.level - level) <= 1 && Math.abs(l.x - x) < room);
  const span = (a, b) => [Math.max(a[0], b[0]) + LADDER_MARGIN, Math.min(a[1], b[1], NEAREST_MIDDLE + LADDER_MARGIN) - LADDER_MARGIN];
  const add = (a, b, level) => {
    const [x0, x1] = span(a, b);
    for (let i = 0; i < 10 && x1 >= x0; i += 1) {
      const x = snap(x0 + d.next() * (x1 - x0));
      if (x < x0 || x > x1 || near(x, level, 2.5)) continue;
      ladders.push({ x, level });
      return true;
    }
    return false;
  };
  const joined = (piece, level) => ladders.some((l) => l.level === level && l.x > piece[0] && l.x < piece[1]);
  for (let level = 0; level < floors.length - 1; level += 1) {
    const upper = d.shuffle(floors[level + 1]);
    for (const a of floors[level]) {
      // A way up from every piece, two from a long one; then a way to every piece above.
      let left = a[1] - a[0] > 20 ? 2 : 1;
      for (const b of upper) if (left > 0 && add(a, b, level)) left -= 1;
      if (left > 0 && a[1] - a[0] > 20) for (const b of upper) if (left > 0 && add(a, b, level)) left -= 1;
    }
    for (const b of upper) if (!joined(b, level)) floors[level].some((a) => add(a, b, level));
  }
  return ladders;
}

// ---------- the way through ----------
// Every piece can be reached from every piece: by ladder, by a drop, or by a run jump over a gap of 6 or less.
const JUMP_GAP = 6;
function connected(floors, ladders, half) {
  const pieces = floors.flatMap((list, level) =>
    list.flatMap(([x0, x1]) => (x1 === 0 ? [{ level, x0, x1: -x0 }] : [{ level, x0, x1 }, { level, x0: -x1, x1: -x0 }])));
  const at = (x, level) => pieces.findIndex((p) => p.level === level && x >= p.x0 && x <= p.x1);
  const ways = pieces.map(() => new Set());
  for (const l of ladders) {
    for (const x of [l.x, -l.x]) {
      const a = at(x, l.level), b = at(x, l.level + 1);
      if (a < 0 || b < 0) return false;
      ways[a].add(b);
      ways[b].add(a);
    }
  }
  pieces.forEach((p, i) => {
    for (const x of [p.x0 - 0.8, p.x1 + 0.8]) {
      if (Math.abs(x) >= half) continue;
      for (let level = p.level - 1; level >= 0; level -= 1) {
        const below = at(x, level);
        if (below < 0) continue;
        ways[i].add(below);
        break;
      }
    }
    pieces.forEach((q, j) => {
      if (i !== j && p.level === q.level && Math.max(q.x0 - p.x1, p.x0 - q.x1) <= JUMP_GAP) ways[i].add(j);
    });
  });
  const reach = (from, next) => {
    const seen = new Set([from]);
    for (const i of seen) for (const j of next(i)) seen.add(j);
    return seen.size === pieces.length;
  };
  return reach(0, (i) => ways[i]) && reach(0, (i) => pieces.map((_, j) => j).filter((j) => ways[j].has(i)));
}

// ---------- furniture ----------
// Room that a thing needs to each side.
const ROOM = { ladder: 1, crate: 0.9, locker: 0.9, pickup: 1.2, spawn: 1.6 };

function furnish(d, look, half, floors, ladders) {
  const taken = ladders.flatMap((l) => [{ ...l, r: ROOM.ladder }, { x: l.x, level: l.level + 1, r: ROOM.ladder }]);
  const free = (x, level, r) => !taken.some((t) => t.level === level && Math.abs(t.x - x) < t.r + r);
  // A free place on `level`, `r` clear to each side and `edge` from a floor end, or null.
  const place = (level, r, { edge = r + 0.5, limit = 0 } = {}) => {
    for (let i = 0; i < 12; i += 1) {
      const [x0, x1] = d.pick(floors[level]);
      const from = x0 + edge, to = Math.min(x1 === 0 ? -r - 0.5 : x1 - edge, limit);
      if (to < from) continue;
      const x = snap(from + d.next() * (to - from));
      if (x < from || x > to || !free(x, level, r)) continue;
      taken.push({ x, level, r });
      return { x, level };
    }
    return null;
  };
  const levels = floors.length;
  // Things go round the levels in a random order, so they spread over the whole map.
  const spread = (count, make) => {
    const out = [];
    let order = [];
    for (let i = 0; i < count * 3 && out.length < count; i += 1) {
      if (!order.length) order = d.shuffle(floors.map((_, level) => level));
      const thing = make(order.pop());
      if (thing) out.push(thing);
    }
    return out;
  };

  // The firework crate of the warehouse look stands in the middle of the ground (mapEvents.js).
  const crates = look === "warehouse" ? [{ x: 0, level: 0, stack: 1, kind: "firework" }] : [];
  if (crates.length) taken.push({ x: 0, level: 0, r: 1.5 });
  // Starts: far enough from the middle that no one sees the other at once.
  const spawns = spread(4, (level) => place(level, ROOM.spawn, { limit: -12 }));
  const pickups = [];
  const mid = floors.map((list, level) => level).filter((level) => level > 0 && floors[level].at(-1)[1] === 0 && floors[level].at(-1)[0] <= -3);
  if (mid.length) {
    const level = d.pick(mid);
    pickups.push({ x: 0, level });
    taken.push({ x: 0, level, r: ROOM.pickup });
  }
  pickups.push(...spread(PICKUP_SPOTS - pickups.length, (level) => place(level, ROOM.pickup)));
  const lockers = spread(d.int(2, 3), (level) => place(level, ROOM.locker));
  crates.push(...spread(d.int(...LOOKS[look].crates), (level) => {
    const at = place(level, ROOM.crate, { edge: 2 });
    return at && { ...at, stack: d.chance(0.3) ? 2 : 1 };
  }));
  // Lamps hang over the floor, so they need no free place on it.
  const lamps = [];
  const wanted = Math.round((sum(floors.flat().map(([x0, x1]) => x1 - x0)) * 2) / 55);
  for (let i = 0; i < wanted * 6 && lamps.length < wanted; i += 1) {
    const level = i < levels ? i : d.int(0, levels - 1);
    const [x0, x1] = d.pick(floors[level]);
    const x = snap(x0 + 1 + d.next() * (x1 - x0 - 2));
    if (x <= -1.5 && !lamps.some((l) => l.level === level && Math.abs(l.x - x) < 7)) lamps.push({ x, level });
  }
  return { crates, spawns, pickups, lockers, lamps };
}

// ---------- names ----------
// 48 x 22 names per look: 3168 maps before a name comes back with a number behind it.
const FIRST = ("RUSTY SILENT CROOKED HOLLOW BROKEN SUNKEN DUSTY FROZEN HIDDEN LOST GOLDEN SMOKY WINDY SLEEPY FOGGY HAUNTED MOSSY " +
  "RAINY MIDNIGHT VELVET COPPER IRON SILVER AMBER PAPER GLASS STONE SECRET UPSIDE LUCKY GRUMPY HUMMING WHISPER SHADOW " +
  "MARBLE NEON CHALKY SALTY THUNDER MOON COMET EMBER ECHO TICKING LONELY WOBBLY TANGLED DRIFTING").split(" ");
const SECOND = {
  tower: "OFFICE LOBBY PLAZA HOTEL BLOCK ARCADE STUDIO CLINIC SCHOOL MUSEUM LIBRARY BANK CINEMA PALACE GALLERY ROOFTOP TERRACE STAIRS HALLS FLATS LOFT ATRIUM",
  warehouse: "DOCK HANGAR FACTORY GARAGE CELLAR MARKET STATION FOUNDRY SAWMILL BAKERY TUNNEL QUARRY HARBOR SHED BARN MINE YARD VAULT KITCHEN LAUNDRY SUBWAY BUNKER",
  spire: "BELFRY CHAPEL TURRET STEEPLE BEACON CASTLE PAGODA CLOCK MAST CHIMNEY SILO WINDMILL KEEP PILLAR NEEDLE LADDER PERCH NEST CROWN ATTIC CLIFF OBELISK",
};
for (const id of LOOK_IDS) SECOND[id] = SECOND[id].split(" ");

function nameOf(turn, look) {
  const all = FIRST.length * SECOND[look].length;
  const k = (turn * 389 + LOOK_IDS.indexOf(look) * 353 + 7) % all; // 389 shares no factor with 1056: all names come before one returns
  const again = Math.floor(turn / all);
  return `${FIRST[k % FIRST.length]} ${SECOND[look][Math.floor(k / FIRST.length)]}${again ? ` ${again + 1}` : ""}`;
}

// ---------- a map ----------
function draw(index, attempt) {
  const d = createDice(hashString(`${SEED}:${index}:${attempt}`));
  const look = LOOK_IDS[index % LOOK_IDS.length];
  const rules = LOOKS[look];
  const half = d.int(...rules.half);
  const levels = d.int(...rules.levels);
  const turn = Math.floor(index / 3) * 3 + (index % 3) * 2 + Math.floor(attempt / 40); // a shape that never fits makes way
  const shape = SHAPES[SHAPE_IDS[turn % SHAPE_IDS.length]](d, half, levels);
  const floors = [[[-half, 0]]];
  for (let level = 1; level < levels; level += 1) floors.push(shape(level));
  const ladders = makeLadders(d, floors);
  return { look, half, levels, floors, ladders, ...furnish(d, look, half, floors, ladders) };
}

const usable = (m) => m.floors.flat().every(([x0, x1]) => x1 - x0 >= (x1 === 0 ? 2.5 : 4)) && connected(m.floors, m.ladders, m.half) &&
  m.spawns.length === 4 && m.pickups.length === PICKUP_SPOTS && m.lockers.length >= 2 && m.crates.length >= 2 && m.lamps.length >= 3;

// The map with this number, in the form of MAP_DEFS (towerMaps.js) plus `look` (a hand-made map id) and `hue`
// (degrees its colours turn, so two maps with one look do not look the same). Pickups have no weapon: the level sets it.
export function makeMapDef(index) {
  for (let attempt = 0; attempt < TRIES; attempt += 1) {
    const map = draw(index, attempt);
    if (usable(map)) return { ...map, attempt, name: nameOf(Math.floor(index / LOOK_IDS.length), map.look), hue: ((index % 12) * 150 + 30) % 360 };
  }
  throw new Error(`map ${index}: no usable roll`);
}
