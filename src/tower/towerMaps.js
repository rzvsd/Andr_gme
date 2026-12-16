// The maps of the match. Each map is written as its left half; the right half is the mirror image, so
// both fighters always have the same paths. World units are the hero rig's units (a fighter is about 1.9 tall).
// A floor is one-way: a climber passes up through it. Gaps in floors are drop holes. A ladder joins the floor at
// `level` with the floor one level up, at the same x.

const FLOOR_GAP = 4.5;

const MAP_DEFS = {
  tower: {
    name: "TOWER",
    half: 40,
    levels: 6,
    floors: [
      [[-40, 0]],
      [[-40, -27], [-22, -5]],
      [[-35, -13], [-8, 0]],
      [[-40, -24], [-19, -3]],
      [[-32, -11], [-6, 0]],
      [[-40, -16], [-10, 0]],
    ],
    ladders: [
      { x: -35, level: 0 }, { x: -13.5, level: 0 }, { x: -29, level: 1 }, { x: -7, level: 1 }, { x: -33, level: 2 },
      { x: -5, level: 2 }, { x: -27, level: 3 }, { x: -4.5, level: 3 }, { x: -19, level: 4 }, { x: -3, level: 4 },
    ],
    lockers: [{ x: -31, level: 1 }, { x: -16, level: 3 }, { x: -28, level: 5 }],
    crates: [{ x: -17, level: 1, stack: 1 }, { x: -27, level: 2, stack: 2 }, { x: -22, level: 4, stack: 1 }, { x: -6, level: 0, stack: 1 }],
    lamps: [{ x: -14, level: 1 }, { x: -30, level: 2 }, { x: -25, level: 3 }, { x: 0, level: 4 }, { x: -33, level: 0 }],
    pickups: [
      { x: -9, level: 1, weapon: "wide" }, { x: -30, level: 3, weapon: "quiet" }, { x: 0, level: 4, weapon: "flare" },
      { x: -33, level: 0, weapon: "trap" }, { x: -18, level: 2, weapon: "quiet" }, { x: -20, level: 5, weapon: "bouncer" },
    ],
    spawns: [{ x: -30, level: 1 }, { x: -20, level: 5 }, { x: -30, level: 3 }, { x: -24, level: 0 }],
  },

  // Low and wide: few floors, long runs, many crates to hide behind.
  warehouse: {
    name: "DEPOT",
    half: 44,
    levels: 4,
    floors: [
      [[-44, 0]],
      [[-44, -30], [-25, -8]],
      [[-38, -18], [-13, 0]],
      [[-44, -26], [-20, -4]],
    ],
    ladders: [
      { x: -40, level: 0 }, { x: -16, level: 0 }, { x: -33, level: 1 }, { x: -10, level: 1 }, { x: -28, level: 2 },
      { x: -7, level: 2 },
    ],
    lockers: [{ x: -42, level: 0 }, { x: -12.5, level: 1 }, { x: -34, level: 3 }],
    crates: [
      { x: -36, level: 0, stack: 1 }, { x: -22, level: 0, stack: 2 }, { x: -9, level: 0, stack: 1 },
      { x: -20, level: 1, stack: 1 }, { x: -31, level: 2, stack: 1 }, { x: -3, level: 2, stack: 1 },
      { x: -38, level: 3, stack: 1 },
      // The firework crate (surprise, mapEvents.js): a real crate on the centre line.
      { x: 0, level: 0, stack: 1, kind: "firework" },
    ],
    lamps: [{ x: -30, level: 0 }, { x: 0, level: 0 }, { x: -18, level: 1 }, { x: -24, level: 2 }, { x: -12, level: 3 }],
    pickups: [
      { x: -27, level: 0, weapon: "wide" }, { x: -14, level: 1, weapon: "quiet" }, { x: 0, level: 2, weapon: "flare" },
      { x: -41, level: 3, weapon: "trap" }, { x: -37, level: 1, weapon: "punch" },
    ],
    spawns: [{ x: -38, level: 1 }, { x: -30, level: 3 }, { x: -15, level: 0 }, { x: -10, level: 2 }],
  },

  // Tall and narrow: eight floors, short runs, a fight about who is above whom.
  spire: {
    name: "SPIRE",
    half: 22,
    levels: 8,
    floors: [
      [[-22, 0]],
      [[-22, -12], [-8, 0]],
      [[-18, -4]],
      [[-22, -14], [-9, 0]],
      [[-16, -5]],
      [[-22, -11], [-6, 0]],
      [[-19, -3]],
      [[-22, -10], [-5, 0]],
    ],
    ladders: [
      { x: -18, level: 0 }, { x: -4, level: 0 }, { x: -14, level: 1 }, { x: -6, level: 1 }, { x: -16, level: 2 },
      { x: -7, level: 2 }, { x: -15, level: 3 }, { x: -6.5, level: 3 }, { x: -13, level: 4 }, { x: -5.5, level: 4 },
      { x: -12, level: 5 }, { x: -4, level: 5 }, { x: -15, level: 6 }, { x: -4.2, level: 6 },
    ],
    lockers: [{ x: -20.5, level: 1 }, { x: -10, level: 4 }, { x: -18.5, level: 7 }],
    crates: [{ x: -10, level: 0, stack: 2 }, { x: -19, level: 3, stack: 1 }, { x: -9, level: 6, stack: 1 }],
    lamps: [
      { x: -12, level: 0 }, { x: 0, level: 1 }, { x: -11, level: 2 }, { x: -18, level: 3 }, { x: -9, level: 4 },
      { x: 0, level: 5 }, { x: -12, level: 6 }, { x: -14, level: 7 },
    ],
    pickups: [
      { x: -14, level: 0, weapon: "wide" }, { x: -11, level: 2, weapon: "quiet" }, { x: 0, level: 3, weapon: "flare" },
      { x: -17, level: 5, weapon: "trap" }, { x: -16, level: 6, weapon: "plumb" }, { x: -13, level: 7, weapon: "quiet" },
    ],
    spawns: [{ x: -18, level: 1 }, { x: -12, level: 4 }, { x: -16, level: 7 }, { x: -20, level: 3 }],
  },
};

export const MAP_IDS = Object.freeze(Object.keys(MAP_DEFS));

const mirror = (items) => items.flatMap((item) => (item.x === 0 ? [item] : [item, { ...item, x: -item.x }]));
const atLevel = (items) => mirror(items).map(({ level, ...rest }) => ({ ...rest, level, y: level * FLOOR_GAP }));

export function buildMap(id) {
  const def = MAP_DEFS[id] ?? MAP_DEFS.tower;
  const key = MAP_DEFS[id] ? id : "tower";
  const floors = def.floors.flatMap((segments, level) => {
    const y = level * FLOOR_GAP;
    return segments.flatMap(([x0, x1]) =>
      x1 === 0 ? [{ y, level, x0, x1: -x0 }] : [{ y, level, x0, x1 }, { y, level, x0: -x1, x1: -x0 }]
    );
  });
  return Object.freeze({
    id: key,
    name: def.name,
    half: def.half,
    floorGap: FLOOR_GAP,
    levels: def.levels,
    top: def.levels * FLOOR_GAP,
    floors,
    ladders: mirror(def.ladders).map(({ x, level }) => ({ x, y0: level * FLOOR_GAP, y1: (level + 1) * FLOOR_GAP })),
    lockers: atLevel(def.lockers),
    crates: atLevel(def.crates),
    lamps: atLevel(def.lamps),
    pickups: atLevel(def.pickups),
    // Player 1 starts on the left, player 2 at the mirror point. The start changes each round.
    spawns: def.spawns.map(({ x, level }) => [
      { x, y: level * FLOOR_GAP, facing: 1 },
      { x: -x, y: level * FLOOR_GAP, facing: -1 },
    ]),
  });
}

const cache = new Map();
export function getMap(id) {
  if (!cache.has(id)) cache.set(id, buildMap(id));
  return cache.get(id);
}
