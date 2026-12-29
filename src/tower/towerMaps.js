// The maps of the match. Each map is written as its left half; the right half is the mirror image, so
// both fighters always have the same paths. World units are the hero rig's units (a fighter is about 1.9 tall).
// A floor is one-way: a climber passes up through it. Gaps in floors are drop holes. A ladder joins the floor at
// `level` with the floor one level up, at the same x.
// Every other map ("m3", "m4", ...) comes from the map maker (mapMaker.js), by its number.
// The worlds ("w1", "w2", ...) are maps of another kind: src/worlds, by their number too; so are the maps of the story's
// levels ("s41": src/worlds/chapters.js).

import { makeWorld } from "../worlds/build.js";
import { storyRecipe } from "../worlds/chapters.js";
import { recipeOf, worldNumber } from "../worlds/plan.js";
import { FLOOR_GAP, makeMapDef } from "./mapMaker.js";

// more: pickup places that only a level uses, when it brings more arms than the map has.
const MAP_DEFS = {
  tower: {
    name: "TOWER",
    paint: "tower", // the painted picture it stands in (src/worlds/look); without one it is built of plain boxes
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
    more: [{ x: -6, level: 5 }, { x: -10, level: 3 }],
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
    more: [{ x: -12, level: 3 }, { x: -23, level: 2 }, { x: -12.5, level: 0 }],
    spawns: [{ x: -38, level: 1 }, { x: -30, level: 3 }, { x: -15, level: 0 }, { x: -10, level: 2 }],
  },

  // Tall and narrow: eight floors, short runs, a fight about who is above whom.
  spire: {
    name: "SPIRE",
    paint: "lighthouse",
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
    more: [{ x: -16, level: 1 }, { x: -8, level: 4 }],
    spawns: [{ x: -18, level: 1 }, { x: -12, level: 4 }, { x: -16, level: 7 }, { x: -20, level: 3 }],
  },
};

// The maps of the story only (config/levels.js CHAPTER_MAPS): never in a list of maps to choose from, nor in the ladder after it.
const STORY_MAPS = {
  // The lantern room at the top of the lighthouse: glass all round, galleries that climb to the lamp in the middle.
  lantern: {
    name: "LANTERN ROOM",
    paint: "lantern",
    look: "tower",
    quiet: true, // no valve, no sprinklers: nothing happens up here but the match
    half: 26,
    levels: 5,
    floors: [
      [[-26, 0]],
      [[-26, -15], [-10, -3]],
      [[-20, -6], [-2.5, 0]],
      [[-26, -13], [-9, 0]],
      [[-19, -4]],
    ],
    ladders: [
      { x: -21, level: 0 }, { x: -6, level: 0 }, { x: -17, level: 1 }, { x: -8, level: 1 }, { x: -15, level: 2 },
      { x: -7.5, level: 2 }, { x: -17, level: 3 }, { x: -6, level: 3 },
    ],
    lockers: [{ x: -24, level: 1 }, { x: -12, level: 4 }],
    crates: [{ x: -13, level: 0, stack: 1 }, { x: -10.5, level: 2, stack: 1 }, { x: -22, level: 3, stack: 1 }],
    lamps: [{ x: -16, level: 0 }, { x: -6, level: 1 }, { x: -12, level: 2 }, { x: -20, level: 3 }, { x: -9, level: 4 }],
    pickups: [
      { x: -24, level: 0, weapon: "wide" }, { x: -18, level: 2, weapon: "quiet" }, { x: 0, level: 3, weapon: "flare" },
      { x: -16, level: 4, weapon: "trap" }, { x: -20, level: 1, weapon: "punch" },
    ],
    more: [{ x: -4, level: 0 }, { x: -7, level: 4 }, { x: 0, level: 2 }],
    spawns: [{ x: -20, level: 0 }, { x: -17, level: 3 }, { x: -20, level: 1 }, { x: -15, level: 2 }],
  },
};

export const MAP_IDS = Object.freeze(Object.keys(MAP_DEFS));

const mirror = (items) => items.flatMap((item) => (item.x === 0 ? [item] : [item, { ...item, x: -item.x }]));
const atLevel = (items) => mirror(items).map(({ level, ...rest }) => ({ ...rest, level, y: level * FLOOR_GAP }));

const MADE = /^m[1-9]\d{0,6}$/;

export function buildMap(id) {
  const recipe = worldNumber(id) ? recipeOf(worldNumber(id)) : storyRecipe(id);
  const world = recipe && makeWorld(recipe);
  if (world) return Object.freeze(world);
  const made = MADE.test(id) ? makeMapDef(Number(id.slice(1))) : null;
  const story = Object.hasOwn(STORY_MAPS, id) ? STORY_MAPS[id] : null;
  const key = made || story || Object.hasOwn(MAP_DEFS, id) ? id : "tower";
  const def = made ?? story ?? MAP_DEFS[key];
  const floors = def.floors.flatMap((segments, level) => {
    const y = level * FLOOR_GAP;
    return segments.flatMap(([x0, x1]) =>
      x1 === 0 ? [{ y, level, x0, x1: -x0 }] : [{ y, level, x0, x1 }, { y, level, x0: -x1, x1: -x0 }]
    );
  });
  return Object.freeze({
    id: key,
    name: def.name,
    paint: def.paint ?? null,
    look: def.look ?? key, // the hand-made map whose theme and surprise it has
    quiet: Boolean(def.quiet),
    hue: def.hue ?? 0, // degrees the colours of that look turn
    made: Boolean(made),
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
    more: atLevel(def.more ?? []),
    // Player 1 starts on the left, player 2 at the mirror point. The start changes each round.
    spawns: def.spawns.map(({ x, level }) => [
      { x, y: level * FLOOR_GAP, facing: 1 },
      { x: -x, y: level * FLOOR_GAP, facing: -1 },
    ]),
  });
}

// The pickups of a level: `arms` (weapon ids) go in turn to the first `spots` places of the map. A place and its mirror
// image get the same weapon, so both sides are fair.
export function placeArms(map, arms, spots) {
  const places = [];
  return [...map.pickups, ...map.more].flatMap((p) => {
    const place = `${p.level}:${Math.abs(p.x)}`;
    if (!places.includes(place)) places.push(place);
    const i = places.indexOf(place);
    return i < spots ? [{ ...p, weapon: arms[i % arms.length] }] : [];
  });
}

const cache = new Map();
const CACHE_MAX = 40; // the ladder can show many made maps
export function getMap(id) {
  if (!cache.has(id)) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(id, buildMap(id));
  }
  return cache.get(id);
}
