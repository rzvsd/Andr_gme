// The cast (DDC 7.1, 7.5, 7.6): who is in it and how each one is earned. Pure: no storage, no DOM.
// The heroes of today are the Dot family. Saves and challenge links hold the ids of the two casts before it (the first
// fighters and the Lantern Folk): they map to the Dot family here, in one place (DDC 8.4).
import { FAMILY } from "./dots/family/index.js";
import { getChampionLook } from "./dots/champions/index.js";
import { formLook, loLook } from "./dots/lightsout/index.js";
import { CHAMPION_IDS, CHAPTER, beatenChampions, openLevelOf } from "./champions.js";
import { LIGHTS_OUT } from "../config/edition.js";

const OLD_IDS = new Map(Object.entries({
  dot: ["pudd", "original", "bonkle"],
  clunk: ["chonk", "lug"],
  zip: ["ninja", "fizz"],
  hoop: ["vector", "taper"],
  nova: ["dottle"],
  nap: ["tuft"],
  ray: ["glint"],
  gulp: ["poff"],
}).flatMap(([id, old]) => old.map((from) => [from, id])));

// Old id in, hero id out. Any other id passes unchanged, so it is safe to run again and again.
export const creatureId = (id) => OLD_IDS.get(id) ?? id;

// The cast of LIGHTS OUT! (config/edition.js): Dot from the start, Gulp joins when level 10 is won, Nap when level 20 is,
// Bite (new, the rival of chapter 3) when level 30 is, Clunk (an Ember now, the rival of chapter 4) when level 40 is,
// Zip (the rival of chapter 5) when level 50 is, Mochi (new, the rival of chapter 6) when level 60 is, Ray (a Royal, the
// rival of chapter 7) when level 70 is, Nova (a Royal too) when level 80 is, Hoop (the Keeper's helper) when level 90 is.
// The other heroes and all the champions come back later, each with a sign in the dark, weapons and a story of its own
// (Razvan, 2026-12-27): until then they stand dark in the hall, are never played and are never a rival (LATER).
const JOINS = Object.freeze({ dot: { kind: "free" }, gulp: { kind: "level", value: 10 }, nap: { kind: "level", value: 20 }, bite: { kind: "level", value: 30 }, clunk: { kind: "level", value: 40 }, zip: { kind: "level", value: 50 }, mochi: { kind: "level", value: 60 }, ray: { kind: "level", value: 70 }, nova: { kind: "level", value: 80 }, hoop: { kind: "level", value: 90 }, hush: { kind: "level", value: 110, secret: true } }); // secret: named and shown nowhere before it joins
// A hero that is new in LIGHTS OUT! (Bite, Mochi) is not in FAMILY, the cast of Classic: its name and kin come from its first form.
const NEW_HEROES = LIGHTS_OUT ? Object.keys(JOINS).filter((id) => !FAMILY.some((d) => d.id === id)).map((id) => ({ ...loLook(formLook(id, 1)), id })) : [];
const FAMILY_ROWS = [...FAMILY, ...NEW_HEROES].map(({ id, name, kin, earn }) => ({ id, name, kin, earn: LIGHTS_OUT ? JOINS[id] : earn, ready: true, ...(LIGHTS_OUT && JOINS[id]?.secret ? { secret: true } : {}) }));

export const STARTERS = Object.freeze(LIGHTS_OUT ? Object.keys(JOINS) : ["dot", "clunk", "zip", "hoop"]);

// One row per def of dots/family. `ready`: the hero can be drawn. A row without it is never a bot and never shown as new.
export const ROSTER = Object.freeze(FAMILY_ROWS.filter((c) => c.earn).map(Object.freeze));
// The heroes that come later: dark in the hall. None in Classic.
export const LATER = Object.freeze(FAMILY_ROWS.filter((c) => !c.earn).map((c) => c.id));

// The ids of the heroes in the order they open: those from the start, then by the level that opens each. The hall, the
// marks and RECORDS show them so.
// state: a save. A secret hero (Hush) is in the list only for a player who has him.
export const heroOrder = (roster = ROSTER, state = null) => roster.filter((c) => c.ready && (!c.secret || (state && kindled(state).includes(c.id)))).sort((a, b) => (a.earn.value ?? 0) - (b.earn.value ?? 0)).map((c) => c.id);

// One rule per earn kind, over the progress state. A hero opens when its level of the ladder is beaten.
const RULES = {
  free: () => true,
  level: (s, n) => s.levels.length >= n,
};

// The ids of every creature the player has: its rule is met, or it is already owned (a save never loses one).
export function kindled(state) {
  return ROSTER
    .filter((c) => RULES[c.earn.kind](state, c.earn.value) || state.unlocked.includes(`hero:${c.id}`))
    .map((c) => c.id);
}

// The bot's creature (DDC 7.6): starters for the first two ranks (index 0 and 1), then the whole roster.
// Never the player's own creature. `random` gives 0 to 1.
export function pickBotCreature(rank, playerId, random = Math.random, roster = ROSTER) {
  const pool = roster.filter((c) => c.ready && !c.secret && c.id !== creatureId(playerId) && (rank >= 2 || STARTERS.includes(c.id)));
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))].id;
}

// ---------- the champions (T-396) ----------
// The bosses of the islands (champions.js) join the hall once beaten. They stand apart from ROSTER on purpose: ROSTER,
// kindled() and heroOrder() stay the eight of the Dot family, so the bots, the cards, the star book, the marks and
// RECORDS see no change. `earn.value`: the level whose win opens it; `island`: from 1, as the map counts them.
export const CHAMPION_ROSTER = Object.freeze(CHAMPION_IDS.map((id) => {
  const look = getChampionLook(id);
  const level = openLevelOf(id);
  return Object.freeze({ id, name: look.name, kind: look.kind, kin: "champion", earn: Object.freeze({ kind: "champion", value: level }), island: Math.ceil(level / CHAPTER), ready: true });
}));

// The champion ids in the order the islands open them (a stable sort: two of one island keep the order of CHAMPION_IDS).
export const championOrder = (roster = CHAMPION_ROSTER) => roster.filter((c) => c.ready).sort((a, b) => a.earn.value - b.earn.value).map((c) => c.id);

export const championEntry = (id) => CHAMPION_ROSTER.find((c) => c.id === id) ?? null;

// The champions the player owns: the ones beaten (or held in `unlocked` as "hero:<id>"), in championOrder(). Never
// throws on an old or broken save. None in LIGHTS OUT!: they come later, whatever the level.
export function ownedChampions(state) {
  if (LIGHTS_OUT) return [];
  const beaten = new Set(beatenChampions(state ?? {}));
  return championOrder().filter((id) => beaten.has(id));
}

export const ownsChampion = (state, id) => ownedChampions(state).includes(id);
