// The level ladder: level 1, 2, 3, ... with no end. No level is written by hand: `levelFor(n)` makes level n from the
// rules below, and the same number gives the same level on every phone. So a challenge link needs only the number, and
// a save needs only the best result of each level beaten. Design: harness/design/level-ladder.md.
//
// Ten levels are one chapter, and one chapter is one island with one map: TOWER first, then the painted worlds
// (src/worlds), DEPOT, SPIRE and a made map for every island after them. Each level changes one thing, and its `kind` says which one: the new map (level 1 of the island),
// better arms, a stronger rival, more arms, two rivals, and a champion at the end: one on odd islands, two on even ones.
// A champion is the strongest robot of its island; a hero beats it by coming back with the upgrades the island paid for.
// Changing a rule here, a made map (tower/mapMaker.js), a weapon mark (tower/towerData.js) or a rival's skill
// (tower/botRanks.js) changes levels that people have shared: raise LEVEL_RULES then.

import { FIGHTER, MARK_MAX, weaponName } from "../tower/towerData.js";
import { POWER_MAX, POWER_MIN } from "../tower/botRanks.js";
import { MAP_IDS, getMap } from "../tower/towerMaps.js";
import { storyMapId } from "../worlds/chapters.js";
import { ROSTER, creatureId } from "../hero/roster.js";
import { championsOf } from "../hero/champions.js";
import { baseOf } from "../hero/dots/lightsout/index.js";
import { memoryOf } from "../story/memories.js";
import { TOLD_LEVELS, foeName, foesOf } from "../story/foes.js";
import { LIGHTS_OUT } from "./edition.js";
import { createDice, hashString } from "../utils/seeded.js";
import { BOT_RANKS, levelEase, loadProgress, nextLevel, saveProgress } from "./progress.js";
import { kitOf } from "./powers.js";
import { armDamage } from "./armPower.js";
import { KEYS, LEVEL, LEVELS, RESULT } from "../ui/words.js";
import { championShort, gatedChampion, modelArm, modelSteps } from "./championGate.js";
import { rivals } from "./rivalWord.js";

export const LEVEL_RULES = 7; // it also seeds the dice of every level: another number deals another ladder
// What a level link says (config/challenge.js). The levels of LIGHTS OUT! are the same but for who waits there, so its
// links have a number of their own: a link of the game before it is another duel.
// 9: the ten chapters of the story put the maps of levels 21-100 in story order.
export const LINK_RULES = LIGHTS_OUT ? 14 : LEVEL_RULES;
// Links of the first LIGHTS OUT! (rules 8: the maps of levels 21-100 in file order, champion pairs at 40, 60, 80, 100) still
// open the duel they were sent with (Razvan, 2026-12-28: "preserve old challenge links"): levelFor(n, PILOT_RULES) makes
// the level as it was then. Every link a build has read stays readable.
export const PILOT_RULES = 8;
// 9: the story told up to level 40 (2026-12-28). Its links keep the duels of then on 41-60, before chapters 5 and 6.
export const FOUR_RULES = 9;
export const SIX_RULES = 10; // chapters 1 to 6 told
export const EIGHT_RULES = 11; // chapters 1 to 8 told
export const TEN_RULES = 12; // chapters 1 to 10 told, before Hush's memories
export const MEMORY_RULES = 13; // the whole story, with one map for a whole chapter; from 14 every level has a map of its own
export const READ_RULES = Object.freeze(LIGHTS_OUT ? [LINK_RULES, MEMORY_RULES, TEN_RULES, EIGHT_RULES, SIX_RULES, FOUR_RULES, PILOT_RULES] : [LINK_RULES]);
const TOLD_THEN = Object.freeze({ [PILOT_RULES]: 40, [FOUR_RULES]: 40, [SIX_RULES]: 60, [EIGHT_RULES]: 80, [TEN_RULES]: 100, [MEMORY_RULES]: 110 }); // the levels the story had told by those rules
export const LEVEL_MAX = 999999; // the largest number a link or a save may hold
export const CHAPTER = 10;

export const KINDS = Object.freeze({
  map: "NEW MAP",
  arms: "NEW BLASTERS",
  rival: rivals("STRONGER ROBOT"),
  more: "MORE BLASTERS",
  duo: rivals("TWO ROBOTS"),
  champion: "CHAMPION",
});

// T-470 (eleventh owner: "every level is the same duel"): every second level of an island is about something else
// (tower/matchGoals.js): STAR HUNT, LIGHT RACE, and where two robots wait, ROBOT RUSH. The new map (level 1 of an island),
// level 9 and the champion stay duels, so no two goals follow each other and a child learns a map before its goals.
export const GOALS = Object.freeze({
  stars: Object.freeze({ name: "STAR HUNT", line: "CATCH 3 STARS TO WIN" }),
  light: Object.freeze({ name: "LIGHT RACE", line: "HOLD THE LIGHT 8 SECONDS" }),
  rush: Object.freeze({ name: rivals("ROBOT RUSH"), line: "BEAT THEM ALL WITH ONE LIFE" }),
  // Hush's memories (tower/memoryGoals.js)
  build: Object.freeze({ name: "LAMP RACE", line: "LIGHT 4 LAMPS BEFORE THEY DO" }),
  last: Object.freeze({ name: "LAST LIGHT", line: "STAY UP FOR 30 SECONDS" }),
  climb: Object.freeze({ name: "WAY OUT", line: "CLIMB TO THE LIGHT AT THE TOP" }),
  six: Object.freeze({ name: "SIX LAMPS", line: "LIGHT ALL SIX LAMPS AT ONCE" }),
});
const RUSH_LEAST = 2;
const RUSH_FEWER = { w6: 1 }; // through the doors of the manor they come from all sides: level 64 with 4 was won 6 times in 16
const rushSize = (chapter) => Math.min(6, 4 + Math.floor(chapter / 8)); // how many robots come in a RUSH
const RUSH_HEARTS = 0.5; // the robots of a RUSH come in numbers, so each has half the hearts of one of two
function goalOf(chapter, at, kind) {
  if (at % 2 === 0 || at === CHAPTER - 1) return null;
  if (kind === "duo") return "rush";
  return ((at - 1) / 2 + chapter) % 2 === 0 ? "stars" : "light";
}

// The first island has a fixed order. The next ones shuffle the middle; the new map is always first, the champion last.
const FIRST_CHAPTER = ["map", "arms", "rival", "more", "duo", "rival", "more", "duo", "rival", "champion"];
// T-460 (owner verdict 2026-12-26: "levels 1 to 5 are the same map"): the first island is a tour. A new map comes every
// two or three levels, each with its own rule, and the champion waits back on TOWER. Its kinds say what is new.
// T-462 (third owner verdict: "level 2 is the same tower"): a new map on levels 2, 3, 5, 7 and 8; NEON left out (random
// tapping won there: its shots wrap round), MANOR, GEAR, LAVA, MOON and BOUNCY in (ICE and CAKE out: a hero who stands won there).
const TOUR_KINDS = ["map", "arms", "map", "rival", "map", "duo", "more", "map", "rival", "champion"];
// T-462 (fourth owner: "one enemy type"): robots of the tour come in styles. A SNIPER keeps far and shoots long, a
// RUSHER runs in and glows short, a HOPPER jumps all the time (towerWorld.js STYLES). null: the plain robot.
const TOUR_STYLES = [null, null, "sniper", "rusher", "hopper", ["sniper", "rusher"], "hopper", "sniper", "rusher", null];
const TOUR_MAPS = ["tower", "w6", "w5", "w5", "w7", "w7", "w2", "w3", "w3", "tower"];

// Arms come in this order, two with each NEW BLASTERS level; the first two are there from level 1. Later the same levels
// raise marks, two at a time, round and round this list up to mark V.
const ARMS_ORDER = ["quiet", "wide", "flare", "twin", "bouncer", "popper", "punch", "trap", "lance", "plumb", "firefly"];
const NOT_IN_HAND = ["flare", "trap", "plumb"]; // no weapon to start a round with: they do not shoot ahead
const POINTS_MAX = ARMS_ORDER.length * (MARK_MAX - 1);

// Every loss on the same level takes this much power and one extra heart from its rivals, up to EASE_MAX times, until the
// level is beaten. A loss that finds no power left takes one of the other hearts. A champion eases once (CHAMPION_EASE):
// it loses some power, never hearts, so upgrades stay the way past it; only the first champion of all gives a heart too.
const EASE_STEP = 0.5;
export const EASE_MAX = 6;
export const CHAMPION_EASE = 1; // two steps let two champions of island 2 be won 18 times in 30 without upgrades, one step 4 in 30

const known = (better) => Math.min(ARMS_ORDER.length, 2 + 2 * better);
const points = (better) => Math.min(POINTS_MAX, Math.max(0, 2 + 2 * better - ARMS_ORDER.length)); // marks raised so far
function markOf(id, better) {
  const i = ARMS_ORDER.indexOf(id), p = points(better);
  return p > i ? 2 + Math.floor((p - 1 - i) / ARMS_ORDER.length) : 1;
}

const diceFor = (what, n) => createDice(hashString(`level:${LEVEL_RULES}:${what}:${n}`));

// The kinds of one chapter: a new map first, the champion last, and never the same name twice in a row.
function chapterKinds(chapter) {
  if (chapter === 0) return TOUR_KINDS;
  const d = diceFor("chapter", chapter);
  for (;;) {
    const kinds = ["map", ...d.shuffle(FIRST_CHAPTER.slice(1, -1)), "champion"];
    if (kinds.every((kind, i) => i === 0 || KINDS[kind] !== KINDS[kinds[i - 1]])) return kinds;
  }
}

// Island k (chapter k, from 0) is fought on map k: 0 TOWER, then WORLDS_IN_LADDER painted worlds, then the maps of before
// (DEPOT, SPIRE and the made ones). A larger number gives more islands a world of their own.
export const WORLDS_IN_LADDER = 10;
export const mapIdOf = (index) => {
  if (index >= 1 && index <= WORLDS_IN_LADDER) return `w${index}`;
  const old = index > 0 ? index - WORLDS_IN_LADDER : 0;
  return MAP_IDS[old] ?? `m${old}`;
};
// LIGHTS OUT! (the ten-chapter story, 2026-12-27): chapters 1-10 are levels 1-100, each on the map of its world, in story
// order. Chapter 1 is the tour (TOUR_MAPS), chapter 8 a tour of the Fractured Worlds, two levels a map, and chapter 10 is
// fought in the lantern room. After level 100 the ladder goes on as before (mapIdOf).
export const STORY_CHAPTERS = 10;
const CHAPTER_MAPS = Object.freeze([
  "tower", // 1 The Blackout (the tour; the champion waits on TOWER)
  "w1", // 2 Pillow Kingdom: ICE PEAK
  "w8", // 3 Bottomless Kitchen: CAKE TOWN
  "w7", // 4 Mount Meltdown: LAVA TEMPLE
  "w10", // 5 Thunder Arcade: NEON ARCADE
  "w3", // 6 Upside-Down Garden: BOUNCY WOOD
  "w6", // 7 Golden Palace: SPOOKY MANOR
  "w4", // 8 Fractured Worlds: the tour below, SUNKEN SHIP first (MOON HOP as its first map was won by hopping and tapping)
  "spire", // 9 The Lost Lighthouse: SPIRE
  "lantern", // 10 The Last Light: the lantern room (links of before: TOWER)
]);
const FRACTURED_MAPS = Object.freeze(["w4", "w4", "w2", "w2", "w9", "w9", "w5", "w5", "warehouse", "warehouse"]);
const storyChapter = (chapter, rules = LINK_RULES) => LIGHTS_OUT && rules !== PILOT_RULES && chapter < STORY_CHAPTERS;
export const islandMap = (chapter) => (storyChapter(chapter) ? CHAPTER_MAPS[chapter] : mapIdOf(chapter));
// Two pieces of chapter 8 are maps known since the first ladder.
const OWN_MAPS = Object.freeze({ 71: "w4", 72: "w9" });
// The map of one level of a chapter (at: 0-9).
function levelMap(chapter, at, rules) {
  const own = LIGHTS_OUT && rules === LINK_RULES ? storyMapId(chapter * CHAPTER + at + 1) ?? OWN_MAPS[chapter * CHAPTER + at + 1] : null;
  if (own) return own;
  if (chapter === 0) return TOUR_MAPS[at];
  if (!storyChapter(chapter, rules)) return mapIdOf(chapter);
  if (chapter === 9 && rules < TEN_RULES) return "tower"; // before the lantern room was built
  return chapter === 7 ? FRACTURED_MAPS[at] : CHAPTER_MAPS[chapter];
}

// How many champions wait at the end of an island: one on odd islands (1, 3, 5 ...), two on even ones (2, 4, 6 ...).
// LIGHTS OUT! One boss with its own trick ends each chapter of the story; only Boo (level 20) comes with a copy of himself.
// Levels 101-110 (Hush's memories, later) keep one rival too; pairs of champions come back from level 111.
export const championCount = (chapter, rules) => (storyChapter(chapter, rules) || (chapter === STORY_CHAPTERS && storyChapter(0, rules)) ? (chapter === 1 ? 2 : 1) : chapter % 2 === 1 ? 2 : 1);

// How strong the rivals are (T-420). The owner found the robots too strong from the start: the old curve rose fastest
// on the first levels, and the automatic matches that tuned it had a player whose aim grew with the robots'. A child's
// aim does not, so now:
// - Each island climbs: its level 1 (the new map) is the dip, every level after it a little stronger (CLIMB), the
//   champion on top. So a new island never starts harder than the island before ended.
// - From island to island the start rises slowly (islandBase): TRAINEE on island 1, NOVICE about island 4, ROOKIE about
//   island 7, RANGER about island 12.
// - Reflexes stop at RANGER on levels (LEVEL_CAP) and at LEGEND for champions (CHAMPION_CAP). Past that the robots grow
//   in hearts (rivalHearts), always a little slower than the player the economy expects (modelSteps), so the hero gains.
// - A STRONGER ROBOT is a bit over its neighbours, NEW BLASTERS a bit under, and two rivals are weaker one by one.
const CLIMB = 0.11;
const KIND_POWER = { rival: 0.3, duo: -0.6, arms: -0.1 };
export const LEVEL_CAP = 3;
export const CHAMPION_CAP = 5;
// T-469: island 2 starts as softly as before, then the climb is steeper: ROOKIE at island 6, RANGER at island 11. (With the
// slow curve of T-420 a hero with the island's upgrades won everything from island 5 on by tapping anyhow.)
export const islandBase = (chapter) => (chapter ? POWER_MIN + ((26 * chapter) / (chapter + 38)) * (chapter / (chapter + 0.4)) : POWER_MIN);
const clampPower = (p, cap = POWER_MAX) => Math.min(cap, POWER_MAX, Math.max(POWER_MIN, p));
// T-460: on the tour every level has a new map or a new robot already, so its robots climb at TOUR_CLIMB of the step
// (its last robot is as strong as the first of island 2), and a STRONGER ROBOT is half as much stronger.
const TOUR_CLIMB = 0.38;
const powerOf = (chapter, at, kind) => clampPower(islandBase(chapter) + (chapter === 0 ? CLIMB * TOUR_CLIMB : CLIMB) * at + (KIND_POWER[kind] ?? 0) * (chapter === 0 ? 0.5 : 1), LEVEL_CAP);

// Champions: the strongest of their island. Power over the curve, and hearts that follow the hit points of the player
// the economy expects there (config/championGate.js modelSteps: levels 1-9 played, their coins spent): one champion has
// those, and one more every 5 islands, from island 13 one more every 13 (the first of all one more); two have 3 fewer
// each. With one more every 5 the champion of island 51 was won 0 times in 30 with the island's upgrades (round 1, M1). Hearts decide a champion match almost
// alone, within a heart or two, so they follow the player's kit and not the island number (T-399: on island 50 two
// champions with 6 hearts each were won 40 times in 40, with 8 once; harness/evidence/T-399/tuning.md). A hero that has
// not spent its island's coins meets more hearts still (championGate.js gatedChampion).
// The first champion of all fights at the robots' own power: with 0.5 more it was won 43 times in 100 with the island's
// upgrades, at the curve 69 times.
// T-420: a champion fights one step over the level 9 of its island (CHAMPION_POWER over the island's start).
const CHAMPION_POWER = 1.2;
// T-460: the robots now play the clip and jump far shots, so the first champion has the reflexes of the tour's first
// robots and is the top by hearts (6, one more than the hero). A loss takes one of them (easedLevel): a moving child won
// it about 3 times in 10 at the first try, about 6 in 10 after one loss (harness/evidence/T-460/report.md).
const TOUR_CHAMPION_POWER = 0;
const PAIR_POWER = 0.6; // each of two, over any other pair of the island but not over its single robots: level 20 was the wall of the ladder (T-421)
// T-421: a hit of the player takes more hearts as its weapon grows, so the robots have more, ARM_SHARE of what the model
// player's weapon gains: whoever upgrades still needs fewer hits.
const ARM_SHARE = 0.9; // T-469: 0.6 let random tapping win every level from 53 on
const tougher = (hp, chapter, after) => Math.floor(hp * (1 + ARM_SHARE * (armDamage(modelArm(chapter + 1, after)) - 1)));
function championHearts(chapter, count) {
  const island = chapter + 1;
  const hp = FIGHTER.hp + kitOf(null, "dot", { steps: modelSteps(island, true) }).hearts;
  if (count === 1) return [hp + (island === 1 ? 1 : Math.min(Math.floor(island / 5), 2 + Math.floor(island / 13)))];
  return [hp - 3, hp - 3];
}
const championRivals = (chapter, rules) =>
  championHearts(chapter, championCount(chapter, rules)).map((hp) => ({ power: clampPower(islandBase(chapter) + (chapter === 0 ? TOUR_CHAMPION_POWER : championCount(chapter, rules) > 1 ? PAIR_POWER : CHAMPION_POWER), CHAMPION_CAP), hp: tougher(hp, chapter, true) }));

// Hearts of the other rivals (T-420). Island 1 starts with 3, then 4; island 2 has 4; from island 3 the hearts of a hero
// with no upgrades (5) and three of every four hearts the expected player has bought by the island (modelSteps). Two
// rivals have fewer than one.
const isTwo = (kind) => kind === "duo";
const boughtHearts = (chapter) => kitOf(null, "dot", { steps: modelSteps(chapter + 1, false) }).hearts;
function heartsOf(kind, chapter, at) {
  if (isTwo(kind)) return (chapter === 0 ? 3 : 2) + (chapter >= 3 ? 1 : 0) + Math.floor(boughtHearts(chapter) * 0.375);
  if (chapter === 0) return at === 1 ? 3 : 4; // T-462: level 2 with 3 (the fourth owner lost it at 4; it brings a new map)
  if (chapter === 1) return 4;
  return FIGHTER.hp + Math.floor(boughtHearts(chapter) * 0.75) + (chapter >= 8 ? 1 : 0); // T-469: the hearts a hero gets for its looks grow too
}
// Some maps are kinder to the rivals than others: on the moon a rival floats out of the way, the isles have little cover,
// the arcade joins its sides. A few hearts more or less there keep the ladder as steep as it was with the maps before
// (harness/evidence/T-452/fair.md).
const MAP_HEARTS = {
  w1: { map: 1, more: 1, arms: 1, duo: 1, rival: 1 }, // T-469: +1 where a hero who stands and taps still won
  w2: { duo: 1, more: 1 },
  w3: { map: -1, rival: -1, more: -1 }, // T-469: the hard dip of the ladder
  w4: { champion: -2, duo: 1 }, // T-468: with the robots of T-460 level 50 could not be won (0 of 8 at +2, 7 of 16 now)
  w8: { champion: -2 }, // level 90: 2 of 8 before, 14 of 16 now
  w9: { duo: -1, champion: -1 },
  w10: { champion: -2 },
};
// The chapters of the story put the maps earlier or later than the ladder of before, where its rivals are weaker or
// stronger, so some need other hearts there (check-lessons, levels 21-100, 2026-12-28). They take the place of MAP_HEARTS.
const STORY_MAP_HEARTS = {
  // CAKE TOWN as chapter 3: a moving child won 21 1 time in 9, a hero who stood won 23 every time. Still open: a hero who
  // hops and taps wins 21 and 23 most times; neither hearts, power nor robot styles changed that (2026-12-28).
  w8: { map: -1, duo: 1 },
  w10: { rival: 1 }, // NEON ARCADE as chapter 5: tapping and hopping won 47
  spire: { champion: -1 }, // the Keeper's chapter: a moving child won 90 1 time in 3
};
// The end of the story (LIGHTS OUT!). On the first try, with nothing upgraded, a moving child won 19 about 1 time in 5:
// with a little less power it wins about every second time. At 20 Boo's copy has no hearts that count (it never shoots
// and a flash makes it go, tower/towerWorld.js TRICKS), so Boo himself has two more: lazy hopping won 10 of 12 without them.
// A map of a story chapter where a duel on the floor is won by lazy play, whatever the hearts and power: those levels get a
// round with a goal (tower/matchGoals.js), which only a hero who moves can win. By place in the chapter (from 0).
// CAKE TOWN (chapter 3): standing and hopping won the duels of 21 and 23 nearly always; with these, never (4 seeds each).
// NEON ARCADE (chapter 5): standing won 41 half the time, hopping and tapping 47 3 times in 5.
const STORY_MAP_GOALS = { w8: { 0: "light", 2: "stars" }, w10: { 0: "light", 6: "light" } };
const STORY_SOFT = LIGHTS_OUT ? { 19: { hearts: [-1], power: -0.25 }, 20: { hearts: [2, -1] }, 30: { hearts: [-1] }, 40: { hearts: [-2] }, 50: { hearts: [2], power: -0.3 }, 60: { hearts: [-2] }, 80: { hearts: [-5], power: -0.4 }, 93: { hearts: [-4], power: -0.5 }, 94: { hearts: [-2] } } : {};
// The same for the levels on a map of their own (worlds/chapters.js; harness/evidence/T-499/tuning.md).
const OWN_SOFT = { 17: { hearts: [1, 0] }, 27: { hearts: [1, 1] }, 93: { hearts: [-4], power: -0.5 } };
// Where hopping and tapping on one spot won every duel, the level gets a goal; its neighbours change, so no goal follows itself.
const OWN_GOALS = { 13: "stars", 14: "light", 15: "stars", 22: "light", 23: "stars", 79: "stars", 81: "light", 83: "light", 84: "stars" };
const STORY_LEAST = 2; // a champion of the story keeps two hearts after a loss
// On the tour the second of two robots has one heart less: two of three were won 20 times in 40, two of two 40 in 40.
// The fewest hearts an eased rival keeps.
const usualHearts = (kind) => (isTwo(kind) ? 2 : 3);

function makeLevel(n, rules = LINK_RULES) {
  const memory = LIGHTS_OUT && rules >= MEMORY_RULES ? memoryOf(n) : null;
  const level = makeLadderLevel(n, rules);
  return memory ? makeMemory(level, memory) : level;
}
// A level of Hush's memories (story/memories.js): the weapons and marks of the ladder, the rest its own.
function makeMemory(level, memory) {
  const { n, chapter } = level, at = (n - 1) % CHAPTER, two = memory.foes.length > 1;
  const rival = { power: powerOf(chapter, at, two ? "duo" : "map") + memory.power, hp: tougher(heartsOf(two ? "duo" : "map", chapter, at), chapter, false) + memory.hearts };
  if (memory.goal === "rush") rival.hp = Math.max(1, Math.ceil(rival.hp * RUSH_HEARTS));
  return Object.freeze({ ...level, kind: two ? "duo" : "map", map: (level.links ? null : storyMapId(n)) ?? memory.map, goal: memory.goal, rush: memory.rush, champion: null, memory, foes: memory.foes, rivals: memory.foes.map(() => ({ ...rival })) });
}

function makeLadderLevel(n, rules) {
  const chapter = Math.floor((n - 1) / CHAPTER);
  const at = (n - 1) % CHAPTER;
  const kinds = chapterKinds(chapter);
  const kind = kinds[at];
  const d = diceFor("level", n);

  const before = chapter + (kinds.indexOf("arms") < at ? 1 : 0); // NEW BLASTERS levels before this one
  const better = before + (kind === "arms" ? 1 : 0);
  const fresh = ARMS_ORDER.slice(known(before), known(better)); // weapons never seen before
  const raised = ARMS_ORDER.filter((id) => markOf(id, better) > markOf(id, before));
  const news = [...fresh, ...raised];
  // When every weapon has its last mark, a BETTER ARMS level is about one of them.
  const only = kind === "arms" && !news.length ? d.pick(ARMS_ORDER) : null;

  const plenty = kind === "more";
  const moreBefore = kinds.slice(0, at).filter((k) => k === "more").length;
  const spots = Math.min(plenty ? 8 : 7, Math.min(6, 2 + chapter) + (plenty ? 2 : 0) + Math.min(1, moreBefore) + (kind === "arms" ? 1 : 0));
  const others = d.shuffle(ARMS_ORDER.slice(0, known(better)).filter((id) => !news.includes(id)));
  const arms = only ? [only] : [...news, ...others].slice(0, spots);
  // Also the marks of the weapons the player may bring (config/armoury.js), at their best on this level.
  const marks = Object.fromEntries([...new Set([...arms, ...ARMS_ORDER.slice(0, known(better))])].map((id) => [id, markOf(id, better)]).filter(([, mark]) => mark > 1));

  const rival = { power: powerOf(chapter, at, kind), hp: tougher(heartsOf(kind, chapter, at), chapter, false) };
  const map = levelMap(chapter, at, rules);
  const told = n <= (TOLD_THEN[rules] ?? LEVEL_MAX); // what was tuned later never changes the level of an old link
  const extra = chapter === 0 ? 0 : ((storyChapter(chapter, rules) ? STORY_MAP_HEARTS[map]?.[kind] : null) ?? MAP_HEARTS[map]?.[kind] ?? 0); // the tour is tuned on its own maps
  const goal = (map === storyMapId(n) ? OWN_GOALS[n] : storyChapter(chapter, rules) && told ? STORY_MAP_GOALS[map]?.[at] : undefined) ?? goalOf(chapter, at, kind); // null: a duel
  const styles = chapter === 0 ? [TOUR_STYLES[at]].flat() : [];
  const soft = !told ? null : map === storyMapId(n) ? OWN_SOFT[n] : STORY_SOFT[n];
  const rivals = (kind === "champion" ? championRivals(chapter, rules) : isTwo(kind) ? [rival, chapter === 0 ? { ...rival, hp: rival.hp - 1 } : rival] : [rival])
    .map((r, i) => ({ ...r, hp: goal === "rush" ? Math.max(1, Math.ceil((r.hp + extra) * RUSH_HEARTS)) : r.hp + extra + (soft?.hearts[i] ?? 0), ...(soft?.power ? { power: r.power + soft.power } : {}), ...(styles[i] ? { style: styles[i] } : {}) }));
  const champion = kind === "champion" ? { island: chapter, count: rivals.length } : null;
  return Object.freeze({
    // links: the rules of an old link's level (PILOT_RULES), only there.
    n, ease: 0, chapter, kind, map, ...(rules !== LINK_RULES ? { links: rules } : {}), arms, news: news.filter((id) => arms.includes(id)), only, marks, spots,
    // BETTER ARMS: everybody starts each round with a new weapon in hand.
    start: (kind === "arms" && [...news, only].find((id) => id && !NOT_IN_HAND.includes(id))) || null,
    rivals,
    goal,
    rush: goal === "rush" ? rushSize(chapter) - (RUSH_FEWER[map] ?? 0) : 0,
    champion,
    ...(LIGHTS_OUT ? { foes: foesOf(n, { island: chapter, champion, count: rivals.length, story: storyChapter(chapter, rules), toldTo: TOLD_THEN[rules] }) } : {}), // who the story sets here, by look
    creatures: d.shuffle(ROSTER.filter((c) => c.ready && !c.secret).map((c) => c.id)), // in the order they are asked for
  });
}

// The weapons the levels before level n have given, that shoot ahead: the player keeps them (config/armoury.js). None on
// level 1, the tutorial.
export function armsKnown(n) {
  if (n <= 1) return [];
  const chapter = Math.floor((n - 1) / CHAPTER);
  const better = chapter + (chapterKinds(chapter).indexOf("arms") < (n - 1) % CHAPTER ? 1 : 0);
  return ARMS_ORDER.slice(0, known(better)).filter((id) => !NOT_IN_HAND.includes(id));
}

const cache = new Map();
const CACHE_MAX = 200;

export const isLevel = (n) => Number.isInteger(n) && n >= 1 && n <= LEVEL_MAX;

// rules: the LINK_RULES a link was sent with (READ_RULES); the level of today by default.
export function levelFor(n, rules = LINK_RULES) {
  if (!READ_RULES.includes(rules)) rules = LINK_RULES; // also when called by .map(levelFor), with an index
  const key = rules === LINK_RULES ? n : `${rules}:${n}`;
  if (!cache.has(key)) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
    cache.set(key, makeLevel(n, rules));
  }
  return cache.get(key);
}

// The level as a player who lost `losses` times on it gets it: the same, with rivals a little weaker. A champion loses
// power only, at most CHAMPION_EASE times.
export function easedLevel(n, ease = 0, rules = LINK_RULES) {
  const level = levelFor(n, rules);
  const champion = level.kind === "champion";
  const steps = Math.min(champion ? CHAMPION_EASE : EASE_MAX, Math.max(0, ease));
  if (!steps) return level;
  return Object.freeze({
    ...level, ease: steps,
    rush: level.rush && Math.max(RUSH_LEAST, level.rush - Math.ceil(steps / 2)), // a loss sends fewer of them
    rivals: level.rivals.map((r) => {
      const power = Math.max(POWER_MIN, r.power - steps * EASE_STEP); // down to TRAINEE, then hearts go
      const style = r.style ? { style: r.style } : {};
      // The first champion gives a heart too; in LIGHTS OUT! every champion of the story does (as far as it was told by the rules of the link).
      if (champion && LIGHTS_OUT && n <= (TOLD_THEN[rules] ?? TOLD_LEVELS)) return { power, hp: Math.max(STORY_LEAST, r.hp - steps), ...style };
      if (champion) return { power, hp: level.chapter === 0 ? r.hp - steps : r.hp, ...style };
      // The first island: one heart for each loss, never under two. (It took two at the first loss: then a hero who
      // only stood and tapped won level 1 in 23 of 24 matches, and the seventh owner did it 3-0. T-466.)
      // Level 1 has a robot of two shots already (towerWorld.js FIRST_CLIP), so there the hearts go later and stop at 3 (T-469).
      if (n === 1) return { power, hp: Math.max(3, r.hp - (steps - 1)), ...style };
      if (level.chapter === 0) return { power, hp: Math.min(r.hp, Math.max(2, r.hp - steps)), ...style };
      const spare = Math.max(0, steps - Math.ceil((r.power - POWER_MIN) / EASE_STEP)); // losses after the power was gone
      const hp = Math.max(usualHearts(level.kind), r.hp - steps) - Math.min(spare, isTwo(level.kind) ? 1 : 2);
      return { power, hp: Math.min(r.hp, hp), ...style }; // the robots of a RUSH may have fewer than the usual fewest
    }),
  });
}

// The creatures of the rivals: never the player's own, never the same twice. The story sets its own (story/foes.js): there
// Gulp may meet Gulp, when a level is played again.
export const rivalCreatures = (level, playerHero) =>
  level.foes?.map((f) => baseOf(f.look)) ?? level.creatures.filter((id) => id !== creatureId(playerHero)).slice(0, level.rivals.length);

// The champions of a level: { id, name, look } each, or null where none waits.
export function championsAt(level) {
  if (!level.champion) return null;
  if (level.foes) return level.foes.map((f) => ({ id: baseOf(f.look), name: foeName(f), look: f.look, shadow: Boolean(f.shadow) }));
  return championsOf(level.champion.island, level.champion.count);
}

// The rank of a level's rivals in BOT_RANKS.
export const levelRank = (level) => Math.max(0, Math.min(BOT_RANKS.length - 1, Math.floor(level.rivals[0].power)));

// ---------- words ----------
const ROMAN = ["", " II", " III", " IV", " V"];
// The rank name of a power: TRAINEE, NOVICE, ROOKIE .. LEGEND, then LEGEND II and on.
export function powerName(power) {
  const top = BOT_RANKS.length - 1;
  if (power < -1 - 1e-9) return "TRAINEE";
  if (power < -1e-9) return "NOVICE";
  const p = Math.max(0, Math.floor(power + 1e-9));
  return p <= top ? BOT_RANKS[p] : `${BOT_RANKS[top]}${ROMAN[Math.min(ROMAN.length - 1, p - top)]}`;
}

// The name of a level: its goal when it has one, else what is new in it.
export const levelTitle = (level) => level.memory?.name ?? (level.goal ? GOALS[level.goal].name : KINDS[level.kind]);

// What is new in a level, in a few words, to go with its name.
export function levelNews(level) {
  if (level.memory?.twist === "smile") return "CATCH HIS SMILE 3 TIMES";
  if (level.goal) return GOALS[level.goal].line;
  const { kind, news, only, marks, arms, rivals } = level;
  const map = getMap(level.map).name;
  if (kind === "arms") return only ? LEVELS.only(weaponName(only, marks[only])) : news.map((id) => weaponName(id, marks[id])).join(" · ");
  if (kind === "rival") return powerName(rivals[0].power);
  if (kind === "more") return LEVELS.blasters(arms.length);
  if (kind === "duo") return `${LEVELS.pair(powerName(rivals[0].power))} · ${LEVELS.each(LEVELS.hearts(rivals[0].hp))}`;
  if (kind === "champion") return rivals.length > 1 ? LEVELS.twoChampions(rivals.map((r) => r.hp).join(" + ")) : LEVELS.hearts(rivals[0].hp);
  return map;
}

// The rest of the setup, in the same way: the map and who waits there, when the line above does not name them.
export function levelSetup(level) {
  const { kind, rivals } = level;
  // A champion that waits for the island's upgrades (config/championGate.js) says so in place of its map; upgrades take its `extra` hearts away.
  if (level.extra) return KEYS.upgrade;
  return [
    kind === "map" ? "" : getMap(level.map).name,
    ["rival", "duo", "champion"].includes(kind) ? "" : RESULT.vs(rivals.length > 1 ? LEVELS.pair(powerName(rivals[0].power)) : powerName(rivals[0].power)),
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
  return { level, word: level ? LEVEL(level) : KEYS.tutorial };
}
// The level as this player gets it now: a champion waits while the player holds the island's coins (championGate.js).
export const levelForPlayer = (p, n) => gatedChampion(easedLevel(n, levelEase(p, n)), championShort(p, n));
