// The level ladder: level 1, 2, 3, ... with no end. No level is written by hand: `levelFor(n)` makes level n from the
// rules below, and the same number gives the same level on every phone. So a challenge link needs only the number, and
// a save needs only the best result of each level beaten. Design: harness/design/level-ladder.md.
//
// Ten levels are one chapter. Each level changes one thing, and its `kind` says which one: a new map, better arms, a
// stronger rival, more arms, two rivals, an old map again with more arms or two rivals, and a champion at the end.
// Changing a rule here, a made map (tower/mapMaker.js), a weapon mark (tower/towerData.js) or a rival's skill
// (tower/botRanks.js) changes levels that people have shared: raise LEVEL_RULES then.

import { FIGHTER, MARK_MAX, weaponName } from "../tower/towerData.js";
import { POWER_MAX } from "../tower/botRanks.js";
import { MAP_IDS, getMap } from "../tower/towerMaps.js";
import { ROSTER, creatureId } from "../hero/roster.js";
import { createDice, hashString } from "../utils/seeded.js";
import { BOT_RANKS, levelEase, loadProgress, nextLevel, saveProgress } from "./progress.js";

export const LEVEL_RULES = 2;
export const LEVEL_MAX = 999999; // the largest number a link or a save may hold
export const CHAPTER = 10;

export const KINDS = Object.freeze({
  map: "NEW MAP",
  arms: "NEW BLASTERS",
  rival: "STRONGER ROBOT",
  more: "MORE BLASTERS",
  duo: "TWO ROBOTS",
  backArms: "MORE BLASTERS",
  backDuo: "TWO ROBOTS",
  champion: "CHAMPION",
});

// The first chapter shows every kind once, in a fixed order. The next ones shuffle the middle.
const FIRST_CHAPTER = ["map", "arms", "rival", "map", "more", "duo", "backArms", "map", "backDuo", "champion"];
const FIRST_MAPS = [0, 0, 0, 1, 1, 1, 0, 2, 1, 2];

// Arms come in this order, two with each NEW BLASTERS level; the first two are there from level 1. Later the same levels
// raise marks, two at a time, round and round this list up to mark V.
const ARMS_ORDER = ["quiet", "wide", "flare", "twin", "bouncer", "popper", "punch", "trap", "lance", "plumb", "firefly"];
const NOT_IN_HAND = ["flare", "trap", "plumb"]; // no weapon to start a round with: they do not shoot ahead
const POINTS_MAX = ARMS_ORDER.length * (MARK_MAX - 1);

// Every loss on the same level takes this much power and one extra heart from its rivals, up to EASE_MAX times, until the
// level is beaten. A loss that finds no power left takes one of the other hearts.
const EASE_STEP = 0.35;
export const EASE_MAX = 6;

const known = (better) => Math.min(ARMS_ORDER.length, 2 + 2 * better);
const points = (better) => Math.min(POINTS_MAX, Math.max(0, 2 + 2 * better - ARMS_ORDER.length)); // marks raised so far
function markOf(id, better) {
  const i = ARMS_ORDER.indexOf(id), p = points(better);
  return p > i ? 2 + Math.floor((p - 1 - i) / ARMS_ORDER.length) : 1;
}

const diceFor = (what, n) => createDice(hashString(`level:${LEVEL_RULES}:${what}:${n}`));

// The kinds of one chapter: a new map first, the champion last, and never the same name twice in a row.
function chapterKinds(chapter) {
  if (chapter === 0) return FIRST_CHAPTER;
  const d = diceFor("chapter", chapter);
  for (;;) {
    const kinds = ["map", ...d.shuffle(FIRST_CHAPTER.slice(1, -1)), "champion"];
    if (kinds.every((kind, i) => i === 0 || KINDS[kind] !== KINDS[kinds[i - 1]])) return kinds;
  }
}

// A map number: 0..2 the hand-made maps, from 3 the made ones.
export const mapIdOf = (index) => MAP_IDS[index] ?? `m${index}`;

// The map of a level. Each chapter brings three new maps; a level stays on the newest one, or goes back to an old one.
function mapIndex(chapter, at, kinds, d) {
  if (chapter === 0) return FIRST_MAPS[at];
  const newest = chapter * 3 + kinds.slice(0, at + 1).filter((kind) => kind === "map").length - 1;
  if (!kinds[at].startsWith("back")) return newest;
  // Half of the time one of the three first maps, else one of the last three chapters.
  return d.chance(0.5) ? d.int(0, 2) : d.int(Math.max(0, chapter * 3 - 9), chapter * 3 - 1);
}

// How strong the rivals are: fast at first, then slower and slower, and never past POWER_MAX. A new map is a
// breather: the player has to learn it. Two rivals are weaker, one by one, than a single one.
const KIND_POWER = { map: -0.4, rival: 0.8, duo: -1, backDuo: -1, champion: -0.3 };
const powerOf = (n, kind) => Math.min(POWER_MAX, Math.max(0, (POWER_MAX * n) / (n + 100) + (KIND_POWER[kind] ?? 0)));

// Hearts: a champion has more than everybody else, and two rivals have fewer. Hearts count more than power: automatic
// matches (harness/evidence/T-330/) ended 0 to 40 against two rivals with all their hearts, and one round in ten was won
// against a champion with 7 or 8.
const isTwo = (kind) => kind === "duo" || kind === "backDuo";
const usualHearts = (kind) => (isTwo(kind) ? 2 : FIGHTER.hp);
function heartsOf(kind, chapter) {
  if (kind === "champion") return FIGHTER.hp + (chapter >= 5 ? 2 : 1);
  return usualHearts(kind) + (isTwo(kind) && chapter >= 3 ? 1 : 0);
}

function makeLevel(n) {
  const chapter = Math.floor((n - 1) / CHAPTER);
  const at = (n - 1) % CHAPTER;
  const kinds = chapterKinds(chapter);
  const kind = kinds[at];
  const d = diceFor("level", n);
  const index = mapIndex(chapter, at, kinds, d);

  const before = chapter + (kinds.indexOf("arms") < at ? 1 : 0); // NEW BLASTERS levels before this one
  const better = before + (kind === "arms" ? 1 : 0);
  const fresh = ARMS_ORDER.slice(known(before), known(better)); // weapons never seen before
  const raised = ARMS_ORDER.filter((id) => markOf(id, better) > markOf(id, before));
  const news = [...fresh, ...raised];
  // When every weapon has its last mark, a BETTER ARMS level is about one of them.
  const only = kind === "arms" && !news.length ? d.pick(ARMS_ORDER) : null;

  const plenty = kind === "more" || kind === "backArms";
  const spots = Math.min(plenty ? 8 : 7, Math.min(6, 2 + chapter) + (plenty ? 2 : 0) + (kinds.indexOf("more") < at ? 1 : 0) + (kind === "arms" ? 1 : 0));
  const others = d.shuffle(ARMS_ORDER.slice(0, known(better)).filter((id) => !news.includes(id)));
  const arms = only ? [only] : [...news, ...others].slice(0, spots);
  const marks = Object.fromEntries(arms.map((id) => [id, markOf(id, better)]).filter(([, mark]) => mark > 1));

  const rival = { power: powerOf(n, kind), hp: heartsOf(kind, chapter) };
  return Object.freeze({
    n, ease: 0, chapter, kind, map: mapIdOf(index), arms, news: news.filter((id) => arms.includes(id)), only, marks, spots,
    // BETTER ARMS: everybody starts each round with a new weapon in hand.
    start: (kind === "arms" && [...news, only].find((id) => id && !NOT_IN_HAND.includes(id))) || null,
    rivals: isTwo(kind) ? [rival, rival] : [rival],
    creatures: d.shuffle(ROSTER.filter((c) => c.ready).map((c) => c.id)), // in the order they are asked for
  });
}

const cache = new Map();
const CACHE_MAX = 200;

export const isLevel = (n) => Number.isInteger(n) && n >= 1 && n <= LEVEL_MAX;

export function levelFor(n) {
  if (!cache.has(n)) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(n, makeLevel(n));
  }
  return cache.get(n);
}

// The level as a player who lost `losses` times on it gets it: the same, with rivals a little weaker.
export function easedLevel(n, ease = 0) {
  const level = levelFor(n);
  const steps = Math.min(EASE_MAX, Math.max(0, ease));
  if (!steps) return level;
  return Object.freeze({
    ...level, ease: steps,
    rivals: level.rivals.map((r) => {
      const spare = Math.max(0, steps - Math.ceil(r.power / EASE_STEP)); // losses after the power was gone
      const hp = Math.max(usualHearts(level.kind), r.hp - steps) - Math.min(spare, isTwo(level.kind) ? 1 : 2);
      return { power: Math.max(0, r.power - steps * EASE_STEP), hp };
    }),
  });
}

// The creatures of the rivals: never the player's own, never the same twice.
export const rivalCreatures = (level, playerHero) =>
  level.creatures.filter((id) => id !== creatureId(playerHero)).slice(0, level.rivals.length);

// The rank of a level's rivals in BOT_RANKS.
export const levelRank = (level) => Math.min(BOT_RANKS.length - 1, Math.floor(level.rivals[0].power));

// ---------- words ----------
const ROMAN = ["", " II", " III", " IV", " V"];
// The rank name of a power: ROOKIE .. LEGEND, then LEGEND II and on.
export function powerName(power) {
  const top = BOT_RANKS.length - 1;
  const p = Math.floor(power + 1e-9);
  return p <= top ? BOT_RANKS[p] : `${BOT_RANKS[top]}${ROMAN[Math.min(ROMAN.length - 1, p - top)]}`;
}

// What is new in a level, in a few words, to go with the name of its kind.
export function levelNews(level) {
  const { kind, news, only, marks, arms, rivals } = level;
  const map = getMap(level.map).name;
  if (kind === "arms") return only ? `ONLY ${weaponName(only, marks[only])}` : news.map((id) => weaponName(id, marks[id])).join(" · ");
  if (kind === "rival") return powerName(rivals[0].power);
  if (kind === "more") return `${arms.length} BLASTERS`;
  if (kind.startsWith("back")) return `BACK TO ${map}`;
  if (kind === "duo") return `2 X ${powerName(rivals[0].power)} · ${rivals[0].hp} ${rivals[0].hp === 1 ? "HEART" : "HEARTS"} EACH`;
  if (kind === "champion") return `${rivals[0].hp} HEARTS`; // no rank: it can be under that of a robot before it
  return map;
}

// The rest of the setup, in the same way: the map and who waits there, when the line above does not name them.
export function levelSetup(level) {
  const { kind, arms, rivals } = level;
  return [
    kind === "map" || kind.startsWith("back") ? "" : getMap(level.map).name,
    kind === "backArms" ? `${arms.length} BLASTERS` : "",
    ["rival", "duo", "champion"].includes(kind) ? "" : `VS ${rivals.length > 1 ? `${rivals.length} X ` : ""}${powerName(rivals[0].power)}`,
  ].filter(Boolean).join(" · ");
}

// ---------- what PLAY starts ----------
// The payload of the match scene: the next level, or a free duel. A replayed
// tutorial (Settings) is a free duel, but level 1 is as good a tutorial for a player who has not beaten it.
const playsLevel = (p) => p.playMode === "levels" && (p.tutorialDone || !p.levels);
export const playPayload = (p) => (playsLevel(p) ? { level: nextLevel(p) } : { daily: false, map: p.equipped.map, botRank: p.botRank });
// PLAY on the pages of the menu and on Result is always the next level, also after a free duel; after REPLAY TUTORIAL it is
// the tutorial. nextMatch saves that and gives its payload. playStarts says which match it is: the level, or null for the
// tutorial, and the word of the key.
const onLevels = (p) => ({ ...p, playMode: "levels" });
export const nextMatch = () => playPayload(saveProgress(onLevels(loadProgress())));
export function playStarts(p) {
  const level = playsLevel(onLevels(p)) ? nextLevel(p) : null;
  return { level, word: level ? `LEVEL ${level}` : "THE TUTORIAL AGAIN" };
}
// The level as this player gets it now.
export const levelForPlayer = (p, n) => easedLevel(n, levelEase(p, n));
