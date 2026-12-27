import { hashString, seededRandom } from "../../utils/seeded.js";
import { SIZES, THINGS } from "./things.js";
import { LO_WORLDS } from "./lightsout/index.js";
import { LIGHTS_OUT } from "../../config/edition.js";

// A world: what a player builds on a planet. Small plain data, so it is saved per character and fits in a link:
// { colour: a COLOURS id, design: 0..6, things: [{ id, size: 1..3, down, round }] }.
// down: 0 (the top) to 31, 3 degrees each; round: 0 (the front) to 63, a full turn, towards the side of the weapon hand.
// Pure rules: no storage, no DOM. The look never touches the hit box, the speed or a shot.

export const DOWN_STEP = 3;
export const ROUND_STEP = 360 / 64;
export const DOWN_MAX = 26; // 78 degrees: lower down a thing would stand on an arm or a leg
export const CROWD = 24; // degrees between two things

// Planet colours: ground, land, arms and legs. null = the character's own. The order is part of the code: never reorder.
export const COLOURS = Object.freeze({
  default: { name: "CLASSIC", pal: null },
  mint: { name: "MINT", pal: ["#2fd6b0", "#f4fff0", "#17a386"] },
  sky: { name: "ICE", pal: ["#9fe8ff", "#ffffff", "#5cc8ee"] },
  coral: { name: "LAVA", pal: ["#ff7a33", "#c23a26", "#e05418"] },
  lemon: { name: "HONEY", pal: ["#ffd23f", "#ff9320", "#f2b705"] },
  lavender: { name: "GALAXY", pal: ["#7d63ff", "#39dcc6", "#5b41e0"] },
  bone: { name: "CANDY", pal: ["#ff8fc8", "#fff1bd", "#ee5ea6"] },
  // the rewards of the weekly event (config/weeklyEvent.js)
  neon: { name: "NEON", pal: ["#28305f", "#3dff8f", "#3a4590"] },
  melon: { name: "MELON", pal: ["#ff5d73", "#2fbf62", "#e23f58"] },
  silver: { name: "SILVER", pal: ["#dfe8f7", "#8aa0c8", "#b3c1dc"] },
});
const COLOUR_IDS = Object.keys(COLOURS);

// Designs of the ground (paint.js draws them). A champion of the level ladder opens each one but the first.
export const DESIGNS = Object.freeze([
  { name: "CLASSIC", champions: 0 }, { name: "STRIPES", champions: 1 }, { name: "SPOTS", champions: 2 }, { name: "SWIRL", champions: 3 },
  { name: "ZIGZAG", champions: 5 }, { name: "CHECKS", champions: 7 }, { name: "STARS", champions: 10 },
].map(Object.freeze));

const freeze = (w) => Object.freeze({ ...w, things: Object.freeze(w.things.map(Object.freeze)) });
export const EMPTY_WORLD = freeze({ colour: "default", design: 0, things: [] });
// Classic: Dot has a house and a tree from the start. In LIGHTS OUT! form 1 of every hero is bare (lightsout/index.js).
const FIRST = LIGHTS_OUT ? {} : { dot: freeze({ colour: "default", design: 0, things: [{ id: "house", size: 2, down: 4, round: 16 }, { id: "tree", size: 1, down: 13, round: 57 }] }) };
// The world a character has before the player changes it.
export const firstWorld = (heroId) => FIRST[heroId] ?? (LO_WORLDS[heroId] ? freeze(LO_WORLDS[heroId]) : EMPTY_WORLD);

// ---------- what a player has ----------
export const FREE_THINGS = Object.freeze(["tree", "house", "shroom"]);
export const CHAMPION_EVERY = 10; // levels
export const FIRST_GROWS = 2;
export const GROWS_MAX = THINGS.length * (SIZES.length - 1);
export const championsBeaten = (state) => Math.floor(state.levels.length / CHAMPION_EVERY);
// How many steps of growth the things of one world may use: two from the start, one per champion and per bot rank.
export const growsOf = (state) => Math.min(GROWS_MAX, FIRST_GROWS + championsBeaten(state) + state.bestRank);
export const growsUsed = (world) => world.things.reduce((sum, t) => sum + t.size - 1, 0);
export const designOpen = (state, design) => championsBeaten(state) >= DESIGNS[design].champions;

// ---------- repair ----------
const whole = (n, max) => Math.max(0, Math.min(max, Math.round(Number(n)) || 0));
// Anything in, a world out: unknown things, colours and designs are dropped, each thing stands once.
export function cleanWorld(raw, heroId) {
  if (!raw || typeof raw !== "object" || !Array.isArray(raw.things)) return firstWorld(heroId);
  const things = [];
  for (const t of raw.things) {
    if (!THINGS.some((k) => k.id === t?.id) || things.some((k) => k.id === t.id)) continue;
    things.push({ id: t.id, size: 1 + whole(t.size - 1, SIZES.length - 1), down: whole(t.down, DOWN_MAX), round: whole(t.round, 63) });
  }
  return freeze({ colour: COLOUR_IDS.includes(raw.colour) ? raw.colour : "default", design: whole(raw.design, DESIGNS.length - 1), things });
}

// ---------- the code ----------
const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
// "AA" is an empty world in its own colours; every thing adds three letters. 29 letters at most, safe in a link.
export function encodeWorld(w) {
  return ABC[COLOUR_IDS.indexOf(w.colour)] + ABC[w.design]
    + w.things.map((t) => ABC[THINGS.findIndex((k) => k.id === t.id) * SIZES.length + t.size - 1] + ABC[t.down] + ABC[t.round]).join("");
}
// The world of a code, or null when it is not one: a link is typed by people and read by chat apps.
export function decodeWorld(code) {
  if (typeof code !== "string" || !/^[\w-]{2,}$/.test(code) || (code.length - 2) % 3 || code.length > 2 + THINGS.length * 3) return null;
  const at = [...code].map((ch) => ABC.indexOf(ch));
  if (at[0] >= COLOUR_IDS.length || at[1] >= DESIGNS.length) return null;
  const things = [];
  for (let i = 2; i < at.length; i += 3) {
    const thing = THINGS[Math.floor(at[i] / SIZES.length)];
    if (!thing || at[i + 1] > DOWN_MAX || things.some((t) => t.id === thing.id)) return null;
    things.push({ id: thing.id, size: (at[i] % SIZES.length) + 1, down: at[i + 1], round: at[i + 2] });
  }
  return freeze({ colour: COLOUR_IDS[at[0]], design: at[1], things });
}

// ---------- places ----------
const RAD = Math.PI / 180;
// Place -> the way from the middle of the planet, in the character's own space (y up, z to its front).
export function wayOf({ down, round }) {
  const a = down * DOWN_STEP * RAD;
  const b = round * ROUND_STEP * RAD;
  return [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
}
export function placeOf([x, y, z]) {
  const l = Math.hypot(x, y, z) || 1;
  const down = whole(Math.acos(Math.max(-1, Math.min(1, y / l))) / RAD / DOWN_STEP, DOWN_MAX);
  return { down, round: Math.round(((Math.atan2(x, z) / RAD + 360) % 360) / ROUND_STEP) % 64 };
}
export function apart(a, b) {
  const [p, q] = [wayOf(a), wayOf(b)];
  return Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) / RAD;
}
const flies = (id) => THINGS.find((t) => t.id === id).flies;
// Where a new thing goes: the top first, then the places the player sees best (round 58 is the middle of what is seen).
const SPOTS = [[3, 4], [15, 42], [14, 9], [13, 57], [12, 26], [24, 45], [23, 5], [22, 17], [22, 33]].map(([down, round]) => ({ down, round }));
export function freeSpot(world) {
  const taken = world.things.filter((t) => !flies(t.id));
  return SPOTS.find((s) => taken.every((t) => apart(s, t) >= CROWD)) ?? SPOTS.at(-1);
}

// ---------- editing: each gives a new world, or the same one when nothing changes ----------
export function addThing(world, id) {
  if (world.things.some((t) => t.id === id)) return world;
  return freeze({ ...world, things: [...world.things, { id, size: 1, ...(flies(id) ? { down: 0, round: 0 } : freeSpot(world)) }] });
}
export const removeThing = (world, id) => freeze({ ...world, things: world.things.filter((t) => t.id !== id) });
const change = (world, id, to) => freeze({ ...world, things: world.things.map((t) => (t.id === id ? { ...t, ...to } : t)) });
export const moveThing = (world, id, { down, round }) => change(world, id, { down, round });
export const sizeThing = (world, id, size) => change(world, id, { size });

// ---------- the world of a bot ----------
// Its own colours, and more things the stronger it is (power 0 to 5), so a strong rival looks like one. champion: the
// number of a champion of the ladder; it wears the design a player gets for beating it, or the last one before.
export function rivalWorld(heroId, power, { seed = 0, champion = 0 } = {}) {
  const strength = Math.min(5, Math.max(0, Math.floor(power)));
  const random = seededRandom(hashString(`rival:${heroId}:${strength}:${seed}`));
  const pool = THINGS.map((t) => t.id);
  let world = freeze({ ...EMPTY_WORLD, design: DESIGNS.filter((d) => d.champions <= champion).length - 1 });
  for (let i = 0; i < (champion ? 4 : Math.min(4, strength)); i += 1) {
    const [id] = pool.splice(Math.floor(random() * pool.length), 1);
    world = sizeThing(addThing(world, id), id, i === 0 && strength >= 3 ? 3 : 1 + Math.floor(random() * 2));
  }
  return world;
}
