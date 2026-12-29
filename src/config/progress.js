// Progress: everything a player keeps between matches. Stars fill the Star Road, the bot rank follows the
// player's results, and each day brings three small goals and one Daily Duel. Saved on the device only.
// The rules are pure functions over a plain state object, so they are tested without a browser.
// Design: harness/design/come-back-loop.md. Nothing here is sold, and nothing punishes a missed day.

import { CARDS, cardDef, cardsEarned } from "../hero/lantern/cards.js";
import { glowUpOpen } from "../hero/lantern/glowups.js";
import { CHAMPION_ROSTER, ROSTER, creatureId, kindled, ownsChampion } from "../hero/roster.js";
import { CHAMPION_EVERY, DESIGNS, FREE_THINGS, addThing, championsBeaten, cleanWorld, decodeWorld, encodeWorld, firstWorld, growsOf, growsUsed } from "../hero/dots/world.js";
import { hashString, seededRandom } from "../utils/seeded.js";
import { load, remove, save } from "../utils/storage.js";
import { PLAYER2_CHARACTER_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY } from "../theme/playerRoster.js";
import { VERSUS_MATCH_MODE_STORAGE_KEY } from "./versusMatchMode.js";
import { MAP_IDS, getMap } from "../tower/towerMaps.js";
import { KEPT_ARMS, armPrice, cleanArms } from "./armPower.js";
import { UPGRADES, heroLevel, ownSteps, priceAt, priceOf, stepsOf } from "./powers.js";
import { MEDAL_IDS, grantMedals } from "./awards.js";
import { EVENT_COINS, cleanEvent, recordEvent } from "./weeklyEvent.js";
import { cleanStory, freshStory, recordStory } from "../story/storyRules.js";
import { LIGHTS_OUT } from "./edition.js";
import { OWNER_BUILD, OWNER_COINS, OWNER_SAVE, allLevelsOpen, withAllLevels } from "./owner.js";

export { hashString, seededRandom };

// LIGHTS OUT! (config/edition.js) has a save of its own, made once from the one of before (carryOver). That one is only
// read, never written and never removed: with the edition switched back a player finds everything as it was.
export const CLASSIC_STORAGE_KEY = "progress_v1";
export const PROGRESS_STORAGE_KEY = LIGHTS_OUT ? "progress_lights_out" : CLASSIC_STORAGE_KEY;
export const PROGRESS_BACKUP_KEY = "progress_v1_backup"; // the last version 1 save, written once
export const PROGRESS_VERSION = 2;

export const STARS = Object.freeze({ win: 3, loss: 1, flawless: 1, goal: 2, dailyPlay: 2, dailyWin: 3 });

// Coins pay for the upgrades of the workshop (powers.js). They come from play only and are never sold. Every match pays,
// a lost one too, and a win always pays at least twice the loss of the same match: a stuck child still gets stronger, a
// winner faster. On the ladder: `level` the first win of a level, `flame` each new flame of it, `champion` more for the
// first win over a champion, `win` a level beaten before won again, `loss` a lost level, `championLoss` a lost champion.
// The ladder pays more on every island (islandPay), as the upgrades cost more. `duelWin`, `duelLoss`: a free duel or a
// friend's challenge. The Daily pays its own.
export const COINS = Object.freeze({ level: 30, flame: 10, champion: 60, win: 20, loss: 10, championLoss: 20, duelWin: 15, duelLoss: 5, dailyWin: 40, dailyLoss: 15 });
// What the ladder pays more on each island after the first: a quarter of the first island's pay.
export const ISLAND_PAY_STEP = 0.25;

export const BOT_RANKS = Object.freeze(["ROOKIE", "SCOUT", "HUNTER", "RANGER", "SHADOW", "LEGEND"]);
export const RANK_DOWN_AFTER_LOSSES = 2;

export const FREE = Object.freeze({
  hero: Object.freeze(ROSTER.filter((c) => c.earn.kind === "free").map((c) => c.id)),
  map: Object.freeze(["tower"]),
  thing: FREE_THINGS,
  palette: Object.freeze(["default"]),
  design: Object.freeze([0]),
});

// The Star Road: each step unlocks one thing at a total star count. A thing (a "toy" on the screen) and a palette dress
// the world of a hero (hero/dots/world.js); its designs come from the champions of the level ladder, and the heroes from
// its levels (roster.js).
export const ROAD = Object.freeze([
  { stars: 4, kind: "thing", id: "moon" },
  { stars: 9, kind: "palette", id: "mint" },
  { stars: 15, kind: "map", id: "warehouse" },
  { stars: 22, kind: "thing", id: "light" },
  { stars: 30, kind: "thing", id: "mill" },
  { stars: 52, kind: "map", id: "spire" },
  { stars: 65, kind: "palette", id: "sky" },
  { stars: 96, kind: "palette", id: "coral" },
  { stars: 114, kind: "thing", id: "rocket" },
  { stars: 134, kind: "palette", id: "lemon" },
  { stars: 156, kind: "thing", id: "volcano" },
  { stars: 180, kind: "palette", id: "lavender" },
  { stars: 210, kind: "palette", id: "bone" },
  { stars: 240, kind: "thing", id: "ufo" },
].map(Object.freeze));

// Daily goals. `stat` names the match stat that moves the goal.
export const GOALS = Object.freeze({
  play3: { label: "PLAY 3 MATCHES", target: 3, stat: "played" },
  win2: { label: "WIN 2 MATCHES", target: 2, stat: "won" },
  rounds5: { label: "WIN 5 ROUNDS", target: 5, stat: "roundsWon" },
  pickupKo: { label: "SCORE WITH A PICKUP", target: 1, stat: "pickupKos" },
  locker: { label: "HIDE IN A LOCKER", target: 1, stat: "lockers" },
  clean: { label: "WIN A ROUND, NO HITS", target: 1, stat: "cleanRounds" },
  flare: { label: "FIRE A FLARE", target: 1, stat: "flares" },
  daily: { label: "PLAY THE DAILY DUEL", target: 1, stat: "daily" },
});
const GOAL_IDS = Object.keys(GOALS);
// Before the first duel (tutorialDone false) the day gets only these: two come from just playing, the third leads to
// the DAILY tile. Not a third easy one: that gives 14 stars in the first 10 minutes and breaks the pace of DDC 7.4.
export const BASIC_GOALS = Object.freeze(["play3", "win2", "daily"]);

export const DAILY_TWISTS = Object.freeze({
  flares: { label: "FLARE NIGHT", pickup: "flare" },
  whisper: { label: "QUIET SHOTS", pickup: "quiet" },
  boomer: { label: "BIG SHOTS", pickup: "wide" },
  fuse: { label: "SHORT NIGHT", lightsOnAfter: 25 },
  blackout: { label: "LAMPS GO OUT", lampsOff: true },
});
const TWIST_IDS = Object.keys(DAILY_TWISTS);
const DAILY_MAPS = Object.freeze(["tower", "warehouse", "spire"]);
// The order is part of the daily seed: never reorder. A longer list also changes the pick of past dates.
export const DAILY_HEROES = Object.freeze(LIGHTS_OUT ? ["gulp", "nap"] : ["dot", "clunk", "zip", "hoop"]);
// A new player has the cards of the free creatures from the start: they are never shown as new.
export const FREE_CARDS = Object.freeze(CARDS.filter((c) => c.kind === "creature" && FREE.hero.includes(c.creature)).map((c) => c.id));
// The marks (config/marks.js) read `seen`. Maps ("map:") and cards ("card:") are in it from version 1 of the list, the
// night lights ("night:") from version 2: a save from before gets what it holds of them added once (normalizeProgress), so
// nothing old lights up as new.
export const SEEN_VERSION = 2;
const DAILY_EPOCH = Date.UTC(2026, 11, 1); // Daily #1 is 2026-12-01

// ---------- dates and seeds ----------
export function dayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function dailyNumber(key) {
  const [y, m, d] = key.split("-").map(Number);
  return Math.max(1, Math.round((Date.UTC(y, m - 1, d) - DAILY_EPOCH) / 86400000) + 1);
}

// The Daily Duel of a date: the same for every player.
export function dailyFor(key) {
  const rand = seededRandom(hashString(`daily:${key}`));
  const pick = (list) => list[Math.floor(rand() * list.length)];
  return Object.freeze({
    day: key,
    number: dailyNumber(key),
    map: pick(DAILY_MAPS),
    botHero: pick(DAILY_HEROES),
    rank: 1 + Math.floor(rand() * 4), // SCOUT .. SHADOW
    twist: pick(TWIST_IDS),
  });
}

export function goalsFor(key, { basic = false } = {}) {
  if (basic) return [...BASIC_GOALS];
  const rand = seededRandom(hashString(`goals:${key}`));
  const pool = [...GOAL_IDS];
  const ids = [];
  while (ids.length < 3) ids.push(pool.splice(Math.floor(rand() * pool.length), 1)[0]);
  return ids;
}

// ---------- state ----------
export function createProgress() {
  return {
    version: PROGRESS_VERSION,
    stars: 0,
    matches: 0,
    wins: 0,
    streak: 0,
    bestStreak: 0,
    botRank: 0,
    lossRun: 0,
    days: [], // recent day keys the game was played (the last 400)
    dayCount: 0, // days played, ever; only resetProgress() clears it
    unlocked: [],
    equipped: { hero: "dot", map: "tower" },
    worlds: {}, // hero id -> the code of its world (hero/dots/world.js); no entry: the world it starts with
    goals: { day: null, ids: [], counts: {}, done: [] },
    daily: { day: null, played: false, won: false, score: null, rounds: [] },
    event: { week: null, wins: 0, losses: 0 }, // the last weekly event played: its Monday, the duels won, the losses on the next one (config/weeklyEvent.js)
    gift: { day: null, taken: 0 }, // the daily gift: the day of the last one and how many were taken, ever (config/dailyGift.js)
    tutorialDone: false,
    seen: [], // keys of the heroes, night lights, toys, colours, designs, maps and cards the player has looked at (config/marks.js)
    seenVersion: SEEN_VERSION, // which kinds `seen` holds
    eggs: [], // map secrets found, by id ("tower.mug"); no power, no stars
    seenTips: [], // first-match tips and first-pickup lines already shown, by id
    // Creatures and cards (version 2)
    heroWins: {}, // match wins per creature id
    met: [], // creatures the bot has played as against this player
    bestRank: 0, // the highest botRank ever (index into BOT_RANKS)
    flawless: 0, // 3-0 wins
    dailyPlays: 0, // counted Daily Duels
    dailyWins: 0,
    goalsDone: 0, // daily goals finished, ever
    cards: [...FREE_CARDS], // lantern cards earned, by id (src/hero/lantern/cards.js)
    newCards: [], // cards earned since the last match result; the next result shows them and empties this
    cardDates: {}, // card id -> day key; no entry for a card from the start or from a version 1 save
    mapMatches: {}, // matches per map id, for the hint lines of the map secrets
    // The level ladder (config/levels.js)
    playMode: "levels", // what PLAY starts: "levels" (the next level) or "duel" (a free duel on the equipped map)
    levels: "", // the best result of each level beaten, one digit a level: 1 (won 3-2), 2 (3-1) or 3 (3-0)
    levelLosses: 0, // losses on the next level since it is the next one: they make its rivals weaker
    glowUps: [], // heroes with their night lights on
    coins: 0, // what is left to spend
    upgrades: {}, // hero id -> its steps { power, charge, hearts, speed } (powers.js); no entry: none
    arms: {}, // the bought levels of the weapons the player keeps, by id (config/armoury.js); no entry: level 1
    arm: null, // the weapon in use; null: the newest
    medals: [], // the medals won, by id (config/awards.js); each paid its coins once
    ...(LIGHTS_OUT ? { story: freshStory() } : {}), // the intro, the memory cards, the forms (story/storyRules.js)
  };
}

// A list of unique string ids; anything else in a save is dropped.
const idList = (list) => (Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === "string"))] : []);
const creatureList = (list) => [...new Set(idList(list).map(creatureId))];
// The caps of the Lantern Folk are toys now: each step of the Star Road gives a toy where it gave a cap.
const OLD_CAPS = new Map(Object.entries({ beanie: "moon", tophat: "light", headband: "mill", fez: "rocket", bucket: "volcano", crown: "ufo" }));
const newKey = (key) => {
  const [kind, id] = key.split(":");
  if (kind === "hero") return itemKey("hero", id);
  if (kind === "hat") return OLD_CAPS.has(id) ? itemKey("thing", OLD_CAPS.get(id)) : null;
  return key;
};
const keyList = (list) => [...new Set(idList(list).map(newKey).filter(Boolean))];
// A card of an old creature is the card of the hero in its place.
const cardId = (id) => id.replace(/^(creature|moment\.glowup)\.(\w+)$/, (_, kind, hero) => `${kind}.${creatureId(hero)}`);
const cardList = (list) => [...new Set(idList(list).map(cardId))];
const plain = (o) => (o && typeof o === "object" && !Array.isArray(o) ? o : {});
const count = (n) => Math.max(0, Math.floor(Number(n)) || 0);
const isDay = (key) => typeof key === "string" && /^\d{4}-\d\d-\d\d$/.test(key);
const COUNTS = ["stars", "matches", "wins", "streak", "bestStreak", "lossRun", "flawless", "dailyPlays", "dailyWins", "goalsDone", "levelLosses"];

// Counts per id, without zeros and garbage. `toId` maps an old id to its new one; their counts add up.
function countsById(raw, toId = (id) => id) {
  const counts = {};
  for (const [id, n] of Object.entries(plain(raw))) {
    if (count(n) > 0) counts[toId(id)] = (counts[toId(id)] ?? 0) + count(n);
  }
  return counts;
}

// The saved worlds, by hero. A code that cannot be read is dropped: that hero has its first world again. A save from the
// time of the Lantern Folk has a cap and a colour instead: the hero in use wears them on its world.
function worldsOf(raw, hero) {
  const worlds = {};
  for (const [id, code] of Object.entries(plain(raw.worlds))) {
    if (ROSTER.some((c) => c.id === creatureId(id)) && decodeWorld(code)) worlds[creatureId(id)] = code;
  }
  const { hat, palette } = plain(raw.equipped);
  const toy = OLD_CAPS.get(hat);
  const paint = idList(raw.unlocked).includes(`palette:${palette}`) ? palette : "default";
  if (worlds[hero] || (!toy && paint === "default")) return worlds;
  const world = cleanWorld({ ...firstWorld(hero), colour: paint }, hero);
  return { ...worlds, [hero]: encodeWorld(toy ? addThing(world, toy) : world) };
}

// The bought steps, by hero: the heroes of the family and any other hero id (a champion, also one of a later build), so no
// step is ever lost. An old hero id (from before the steps) and an entry that is no list of steps are dropped.
const HERO_ID = /^[a-z][a-z0-9_]{0,31}$/;
function upgradesOf(raw) {
  const saved = plain(raw);
  const ids = [...new Set([...ROSTER.map((c) => c.id), ...Object.keys(saved).filter((id) => HERO_ID.test(id) && creatureId(id) === id)])];
  return Object.fromEntries(ids.filter((id) => plain(saved[id]) === saved[id]).map((id) => [id, ownSteps({ upgrades: saved }, id)]).filter(([, steps]) => heroLevel(steps) > 1));
}

// Up to 2026-12-23 the heroes came from these, not from levels. A save from then keeps every hero it had.
const OLD_HERO_RULES = {
  zip: (s) => s.wins >= 1,
  hoop: (s) => s.stars >= 40,
  nova: (s) => s.stars >= 80,
  nap: (s) => s.eggs.some((id) => id.startsWith("depot.")),
  ray: (s) => Object.keys(s.heroWins).filter((id) => ROSTER.some((c) => c.id === id)).length >= 3,
  gulp: (s) => s.dailyWins >= 3,
};

// Repairs a save and brings it to version 2. Old hero ids are mapped on every load, not once: an older build can
// write them into a version 2 save again. Running it twice gives the same save.
export function normalizeProgress(raw) {
  const base = createProgress();
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return base;
  const equipped = { ...base.equipped, ...plain(raw.equipped) };
  const worn = creatureId(equipped.hero);
  const hero = ROSTER.some((c) => c.id === worn) || CHAMPION_ROSTER.some((c) => c.id === worn) ? worn : base.equipped.hero; // kept only while owned (below)
  const botRank = Math.min(BOT_RANKS.length - 1, count(raw.botRank));
  const state = {
    ...base,
    ...raw,
    version: PROGRESS_VERSION,
    ...Object.fromEntries(COUNTS.map((key) => [key, count(raw[key])])),
    botRank,
    bestRank: Math.max(botRank, Math.min(BOT_RANKS.length - 1, count(raw.bestRank))),
    days: Array.isArray(raw.days) ? raw.days.slice(-400) : [],
    dayCount: Math.max(Number(raw.dayCount) || 0, Array.isArray(raw.days) ? raw.days.length : 0),
    unlocked: keyList(raw.unlocked),
    seen: keyList(raw.seen),
    eggs: idList(raw.eggs),
    seenTips: idList(raw.seenTips),
    equipped: { hero, map: equipped.map }, // checked below
    worlds: worldsOf(raw, hero),
    goals: { ...base.goals, ...plain(raw.goals) },
    daily: { ...base.daily, ...plain(raw.daily) },
    event: cleanEvent(raw.event, isDay),
    gift: { day: isDay(raw.gift?.day) ? raw.gift.day : null, taken: count(raw.gift?.taken) },
    heroWins: countsById(raw.heroWins, creatureId),
    met: creatureList(raw.met),
    cards: cardList([...base.cards, ...idList(raw.cards)]),
    newCards: cardList(raw.newCards),
    cardDates: Object.fromEntries(Object.entries(plain(raw.cardDates)).filter(([, day]) => isDay(day)).map(([id, day]) => [cardId(id), day])),
    mapMatches: countsById(raw.mapMatches),
    glowUps: creatureList(raw.glowUps),
    playMode: raw.playMode === "duel" ? "duel" : base.playMode,
    levels: levelsIn(raw),
    upgrades: upgradesOf(raw.upgrades),
    arms: cleanArms(raw.arms),
    arm: KEPT_ARMS.includes(raw.arm) ? raw.arm : null,
    medals: idList(raw.medals).filter((id) => MEDAL_IDS.includes(id)),
    ...(LIGHTS_OUT ? { story: cleanStory(raw.story, levelsIn(raw).length) } : {}),
  };
  state.coins = count(raw.coins);
  if (raw.coins === undefined) { // from before there were coins: it gets what its beaten levels give today
    state.coins = coinsOfLevels(state.levels);
    const kept = Object.keys(OLD_HERO_RULES).filter((id) => OLD_HERO_RULES[id](state)).map((id) => itemKey("hero", id));
    state.unlocked = [...new Set([...state.unlocked, ...kept])];
  }
  // A save from before the medals gets the ones its deeds have earned, and their coins, once, without a word: the Result
  // names only the medals of its own match.
  if (raw.medals === undefined) grantMedals(state); // a list that is there but broken is cleaned above, not paid here
  // What a save has earned by the rules of today is given without a word: the Result names only what its own match gave.
  // Such things are a road step of a later build, all of a version 1 save, and the heroes of a save from before they came
  // from levels. The marks still show them as new: those read `seen`.
  applyUnlocks(state);
  // A save from before the coins gets its missing cards the same way, with no date.
  if (raw.coins === undefined) state.cards = [...state.cards, ...missingCards(state)];
  if (!isUnlocked(state, "hero", state.equipped.hero)) state.equipped.hero = base.equipped.hero; // a worn hero must be earned
  // Maps and cards were not in `seen` before version 1, the night lights not before version 2. Once per save, the ones it
  // holds count as seen: an old save lights no mark for them. Heroes, toys, colours and designs were always in it and keep
  // the marks they have.
  const seenVersion = count(raw.seenVersion);
  const held = [
    ...(seenVersion < 1 ? [...state.unlocked.filter((key) => key.startsWith("map:")), ...state.cards.filter((id) => !FREE_CARDS.includes(id)).map((id) => `card:${id}`)] : []),
    ...(seenVersion < 2 ? ROSTER.filter((c) => isUnlocked(state, "night", c.id)).map((c) => itemKey("night", c.id)) : []),
  ];
  state.seen = [...new Set([...state.seen, ...held])];
  state.seenVersion = Math.max(SEEN_VERSION, seenVersion); // a save of a later build keeps its own
  return state;
}

const levelsIn = (raw) => (typeof raw.levels === "string" ? raw.levels.match(/^[1-3]*/)[0] : "");
const coinsOfLevels = (levels) => [...levels].reduce((sum, flames, i) => sum + levelCoins(i + 1, Number(flames)), 0);

// The first save of LIGHTS OUT! from the save of the game before it (raw: as it lies in storage, or null). What a player
// has stays: coins, stars and the gifts of the road, medals, star cards, the days, the look of Dot, Gulp and Nap. The
// ladder starts at level 1 with Dot, because it tells the story, and Gulp and Nap join on it. So that its first levels are
// as hard as they are for everybody, the upgrades of the heroes and the levels of the weapons start anew too, and every
// coin spent on them comes back.
export function carryOver(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return createProgress();
  const plays = (id) => ROSTER.some((c) => c.id === creatureId(id));
  const mine = (o) => Object.fromEntries(Object.entries(plain(o)).filter(([id]) => plays(id)));
  const list = (ids) => creatureList(ids).filter(plays);
  const saved = plain(raw.upgrades);
  let spent = 0;
  for (const id of Object.keys(saved)) {
    const steps = ownSteps({ upgrades: saved }, id);
    for (const u of UPGRADES) for (let i = 0; i < steps[u.id]; i += 1) spent += priceAt(u.id, i) ?? 0;
  }
  for (const level of Object.values(cleanArms(raw.arms))) for (let l = 1; l < level; l += 1) spent += armPrice(l) ?? 0;
  const cards = cardList(raw.cards).filter((id) => cardDef(id) && !/^(creature|moment\.shelf)\./.test(id)); // these follow the heroes, who join again
  return normalizeProgress({
    ...raw,
    coins: (raw.coins === undefined ? coinsOfLevels(levelsIn(raw)) : count(raw.coins)) + spent,
    levels: "", levelLosses: 0, playMode: "levels",
    equipped: { ...plain(raw.equipped), hero: "dot" },
    unlocked: keyList(raw.unlocked).filter((key) => !key.startsWith("hero:")),
    seen: keyList(raw.seen).filter((key) => !/^(hero|night|card:creature)[:.]/.test(key)),
    upgrades: {}, arms: {}, arm: undefined, worlds: mine(raw.worlds), heroWins: mine(raw.heroWins), met: list(raw.met), glowUps: list(raw.glowUps),
    cards, newCards: [],
    story: undefined,
  });
}

// The save in use: the player's, or in the owner's build with ALL LEVELS on a copy of it (config/owner.js).
const saveKey = () => (OWNER_BUILD && allLevelsOpen() ? OWNER_SAVE : PROGRESS_STORAGE_KEY);

export function loadProgress() {
  if (OWNER_BUILD && allLevelsOpen()) {
    const own = load(OWNER_SAVE, null);
    if (own) return normalizeProgress(withAllLevels(normalizeProgress(own)));
    const mine = loadPlayer();
    return normalizeProgress(withAllLevels({ ...mine, coins: Math.max(mine.coins, OWNER_COINS) }));
  }
  return loadPlayer();
}

function loadPlayer() {
  const saved = load(PROGRESS_STORAGE_KEY, null);
  return LIGHTS_OUT && saved === null ? carryOver(load(CLASSIC_STORAGE_KEY, null)) : normalizeProgress(saved);
}

// Returns the state (callers keep using it); progressSaved() then says whether storage took it.
let lastSaveOk = true;
export function saveProgress(state) {
  // Before the first version 2 write, keep the version 1 save as it was. Once: a later one never replaces it.
  // No backup, no write: the version 1 save stays, and the next save tries both again.
  // The cost is accepted: while the device refuses the backup, new progress is not kept.
  const key = saveKey();
  const old = load(key, null);
  const needsBackup = old && !(old.version >= PROGRESS_VERSION) && load(PROGRESS_BACKUP_KEY, null) === null;
  if (needsBackup && !save(PROGRESS_BACKUP_KEY, old)) {
    lastSaveOk = false;
    return state;
  }
  lastSaveOk = save(key, state);
  return state;
}

// False when storage refused the last saveProgress. Result reads it on enter: TowerScene saves the match just
// before it opens Result, so a refused match save shows NOT SAVED there.
export function progressSaved() {
  return lastSaveOk;
}

// A save with nothing to lose: RESET PROGRESS is disabled while this is true (DESIGN-DIRECTION.md 5.3).
export function isFreshProgress(p) {
  return p.stars === 0 && p.matches === 0 && p.unlocked.length === 0 && !p.tutorialDone;
}

// Start over: removes exactly the four keys of a player's game. Never localStorage.clear(), never `settings`.
export const RESET_STORAGE_KEYS = Object.freeze([
  PROGRESS_STORAGE_KEY,
  PLAYER_CHARACTER_STORAGE_KEY,
  PLAYER2_CHARACTER_STORAGE_KEY,
  VERSUS_MATCH_MODE_STORAGE_KEY,
]);

// True when every key went; false when storage refused one (Settings then stays and says so). The progress key goes
// last and only when the others went, so a false always means the stars are still there.
// LIGHTS OUT! writes a new save in place of its own: an empty place would take over the save of before once more.
// ALL LEVELS of the owner: only its copy goes, and the next load makes a new one from the player's save.
export function resetProgress() {
  if (OWNER_BUILD && allLevelsOpen()) return remove(OWNER_SAVE);
  if (LIGHTS_OUT) return save(PROGRESS_STORAGE_KEY, createProgress());
  const [progress, ...rest] = RESET_STORAGE_KEYS;
  return rest.map((key) => remove(key)).every(Boolean) && remove(progress);
}

// REPLAY TUTORIAL: the next match is the tutorial (TowerScene reads tutorialDone); recordMatch sets it back.
// True when the save went; false when storage refused it (Settings then stays and says so).
export function replayTutorial() {
  saveProgress({ ...loadProgress(), tutorialDone: false });
  return progressSaved();
}

// ---------- unlocks ----------
// Old hero ids are accepted too.
export const itemKey = (kind, id) => `${kind}:${kind === "hero" ? creatureId(id) : id}`;

// A creature that is earned but has no def yet cannot be worn: it cannot be drawn.
// "night": the night lights of an open hero. They follow from its wins (glowups.js), so `unlocked` never holds them.
export function isUnlocked(state, kind, id) {
  if (kind === "hero") return (kindled(state).includes(creatureId(id)) && ROSTER.some((c) => c.id === creatureId(id) && c.ready)) || ownsChampion(state, id); // a beaten champion is a hero
  if (kind === "night") return isUnlocked(state, "hero", id) && glowUpOpen(state, id);
  return (FREE[kind] ?? []).includes(id) || state.unlocked.includes(itemKey(kind, id));
}

export function roadStep(item) {
  const key = itemKey(item.kind, item.id);
  return ROAD.find((s) => itemKey(s.kind, s.id) === key) ?? null;
}

// The next road step after `stars`, and how far the bar is from the step before. save: with it a gift that stands
// further on and is the player's already (an older save may hold one) is no next step: the road leads past it. `stars`
// may be fewer than the save has, while a page counts them up.
export function roadProgress(stars, save = null) {
  const early = (s) => Boolean(save) && s.stars > save.stars && isUnlocked(save, s.kind, s.id);
  const next = ROAD.find((s) => s.stars > stars && !early(s)) ?? null;
  const from = ROAD.reduce((at, s) => (s.stars <= stars ? s.stars : at), 0);
  const to = next ? next.stars : from;
  return { next, from, to, fraction: next ? (stars - from) / (to - from) : 1, done: !next };
}

// What the stars and the beaten champions give, but the heroes. Everybody has design 0.
const itemsDue = (state) => [
  ...ROAD.filter((s) => state.stars >= s.stars),
  ...DESIGNS.map((d, id) => ({ kind: "design", id, champions: d.champions })).filter((d) => d.id && championsBeaten(state) >= d.champions),
];

function applyUnlocks(state) {
  const fresh = [];
  const unlock = (item) => {
    const key = itemKey(item.kind, item.id);
    if (state.unlocked.includes(key)) return;
    state.unlocked.push(key);
    fresh.push(item);
  };
  itemsDue(state).forEach(unlock);
  // Creatures last: the result screen shows the last new item. One without a def waits until it can be drawn.
  const won = kindled(state);
  for (const c of ROSTER) if (c.ready && c.earn.kind !== "free" && won.includes(c.id)) unlock({ kind: "hero", id: c.id });
  return fresh;
}

// ---------- lantern cards ----------
// Cards the state has earned but does not hold yet. A card of a creature without a def waits, like its unlock.
const missingCards = (state) => cardsEarned(state).filter((id) => !state.cards.includes(id) && cardDef(id).ready);

// Gives the missing cards. It replaces the lists and never changes them in place: the caller may hold a shallow copy.
function grantCards(state, key) {
  const fresh = missingCards(state);
  state.cards = [...state.cards, ...fresh];
  state.newCards = [...state.newCards, ...fresh];
  state.cardDates = { ...state.cardDates, ...Object.fromEntries(fresh.map((id) => [id, key])) };
}

// ---------- days and goals ----------
// Opens the day: counts a day played and sets today's goals. Yesterday's unfinished goals simply go away.
export function openDay(state, key) {
  if (state.goals.day !== key) state.goals = { day: key, ids: goalsFor(key, { basic: !state.tutorialDone }), counts: {}, done: [] };
  if (state.daily.day !== key) state.daily = { day: key, played: false, won: false, score: null, rounds: [] };
  return state;
}

function markDayPlayed(state, key) {
  if (state.days.includes(key)) return;
  state.days.push(key);
  if (state.days.length > 400) state.days.shift();
  state.dayCount += 1;
}

function advanceGoals(state, stats) {
  const done = [];
  for (const id of state.goals.ids) {
    if (state.goals.done.includes(id)) continue;
    const goal = GOALS[id];
    const count = (state.goals.counts[id] ?? 0) + (Number(stats[goal.stat]) || 0);
    state.goals.counts[id] = Math.min(goal.target, count);
    if (count >= goal.target) {
      state.goals.done.push(id);
      done.push(id);
    }
  }
  return done;
}

// ---------- the level ladder ----------
// The next level is the first one that is not beaten. A win adds its digit; a better win on an old level raises it.
export const nextLevel = (state) => state.levels.length + 1;
export const levelResult = (state, n) => Number(state.levels[n - 1] ?? 0);
// How often the rivals of level n get weaker for this player: once for each loss on the next level.
export const levelEase = (state, n) => (n === nextLevel(state) ? state.levelLosses : 0);

function recordLevel(state, n, won, botScore) {
  const next = nextLevel(state);
  const before = levelResult(state, n);
  const best = won ? Math.max(before, 3 - Math.min(2, Number(botScore) || 0)) : before;
  if (n === next) {
    state.levelLosses = won ? 0 : state.levelLosses + 1;
    if (won) state.levels += best;
  } else if (n < next) state.levels = state.levels.slice(0, n - 1) + best + state.levels.slice(n);
  return { n, before, best, first: won && n === next };
}

// The island of level n, from 0, and how much more its coins are than the first island's (1, 1.25, 1.5 ...).
export const islandOf = (n) => Math.floor((Math.max(1, n) - 1) / CHAMPION_EVERY);
export const islandPay = (n) => 1 + ISLAND_PAY_STEP * islandOf(n);
export const isChampionLevel = (n) => n % CHAMPION_EVERY === 0;
// Coins of level n: a whole number, in fives.
export const pay = (n, coins) => Math.round((coins * islandPay(n)) / 5) * 5;
// What a lost match on level n pays; a win there always pays at least twice that.
export const lossCoins = (n) => pay(n, isChampionLevel(n) ? COINS.championLoss : COINS.loss);

// The coins of one match, line by line. A lost match gives some too: a player who is stuck still gets stronger.
function coinsOf({ won, ladder, daily, event, next }) {
  if (event) return [{ label: "EVENT", coins: pay(next, EVENT_COINS[!won ? "loss" : event.first ? "duel" : "again"]) }, ...(event.big ? [{ label: "EVENT WON", coins: pay(next, EVENT_COINS.big) }] : [])];
  if (daily) return [{ label: "DAILY DUEL", coins: won ? COINS.dailyWin : COINS.dailyLoss }];
  if (!ladder) return [{ label: won ? "WIN" : "PLAYED", coins: won ? COINS.duelWin : COINS.duelLoss }];
  const { n } = ladder;
  if (!won) return [{ label: "PLAYED", coins: lossCoins(n) }];
  const flames = ladder.best - ladder.before;
  return [
    ladder.first ? { label: `LEVEL ${n}`, coins: pay(n, COINS.level) } : { label: "WIN", coins: 2 * lossCoins(n) }, // an old level again
    { label: flames === 1 ? "1 FLAME" : `${flames} FLAMES`, coins: pay(n, flames * COINS.flame) },
    { label: "CHAMPION", coins: ladder.first && isChampionLevel(n) ? pay(n, COINS.champion) : 0 },
  ].filter((line) => line.coins > 0);
}

const sumOf = (lines) => lines.reduce((sum, line) => sum + line.coins, 0);
// The coins of level n won for the first time, with so many flames; and the most it can give, for PLAY and for its ticket.
export const levelCoins = (n, flames) => sumOf(coinsOf({ won: true, ladder: { n, first: true, before: 0, best: flames } }));
export const mostCoins = (n) => levelCoins(n, 3);
// What one new flame of level n pays (the LEVELS page says it).
export const flameCoins = (n) => pay(n, COINS.flame);

// What an island pays on the way to its champion: levels 1 to 9 of it, each won once with `flames` and lost `losses` times
// before. Stream L's champion check (A-372) and the price curve of the upgrades (powers.js) are set against it.
export function islandCoins(island, { flames = 2, losses = 1 } = {}) {
  let sum = 0;
  for (let i = 1; i < CHAMPION_EVERY; i += 1) {
    const n = island * CHAMPION_EVERY + i;
    sum += levelCoins(n, flames) + losses * lossCoins(n);
  }
  return sum;
}

// ---------- the match result ----------
// result: { won, playerScore, botScore, rounds: [true, false, ...] (true = player won the round),
//           daily: bool, dailyDay: the date the Daily Duel was started, pickupKos, lockers, cleanRounds, flares,
//           botHero: the bot's creature id, challenge: bool (a friend's challenge link), map: the map played,
//           botHeroes: every bot's creature id, when there are two,
//           event: { week, duel } of a duel of the weekly event (config/weeklyEvent.js),
//           level: { n, rank } of a match on the ladder, rank: the rank of its strongest rival }
// The win counts for the equipped creature: it cannot change during a match.
// A Daily Duel finished after midnight counts as a normal match: it must not use up the new day's try.
// Returns a new state and a summary for the result screen. summary.cards: the ids of the cards earned in this match,
// from its result, its road steps and the secrets found in it (foundEgg). summary.unlocked: its gifts, { kind, id }, the
// night lights of the hero in use last. summary.story: { card, formReady, relic } of a level of LIGHTS OUT! (story/storyRules.js).
export function recordMatch(prev, result, key = dayKey()) {
  const state = normalizeProgress(JSON.parse(JSON.stringify(prev)));
  openDay(state, key);
  markDayPlayed(state, key);
  const before = { levels: state.levels, story: state.story }; // for the forms of the heroes
  const won = Boolean(result.won);
  const growsFrom = growsOf(state);
  const breakdown = [];
  const add = (label, n, goal = false) => {
    if (n > 0) breakdown.push(goal ? { label, stars: n, goal: true } : { label, stars: n });
  };
  // REPLAY TUTORIAL (Settings): the tutorial always plays ROOKIE, so, like the Daily, it never moves the bot rank.
  const replay = !state.tutorialDone && state.matches > 0;
  // A friend's challenge sets its own bot, so it never moves the bot rank either, nor the player's own ladder.
  const level = result.challenge ? null : result.level ?? null;
  const played = result.event ?? null; // nor does the weekly event: its robot goes by the ladder, and its map is its own
  const ranked = !result.daily && !result.challenge && !level && !played && !replay;

  add(won ? "WIN" : "PLAYED", won ? STARS.win : STARS.loss);
  if (won && Number(result.botScore) === 0) {
    add("WON 3-0", STARS.flawless);
    state.flawless += 1;
  }

  state.matches += 1;
  // The map is the Daily Duel's or the equipped one: Home and REMATCH start no other.
  // A challenge plays the map of its link.
  const map = result.daily ? dailyFor(result.dailyDay ?? key).map : (result.challenge || level || played) && result.map ? result.map : state.equipped.map;
  if (MAP_IDS.includes(map)) state.mapMatches[map] = (state.mapMatches[map] ?? 0) + 1; // a made map has no secrets
  if (result.botHero) state.met = creatureList([...state.met, ...(result.botHeroes ?? [result.botHero])]);
  const rankFrom = state.botRank;
  const { hero } = state.equipped;
  const lit = isUnlocked(state, "night", hero);
  if (won) {
    state.wins += 1;
    state.heroWins[hero] = (state.heroWins[hero] ?? 0) + 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.lossRun = 0;
    if (ranked) state.botRank = Math.min(BOT_RANKS.length - 1, state.botRank + 1);
    // A rival beaten on the ladder is not too strong for a free duel: the bot there is at least as good.
    if (level) state.botRank = Math.max(state.botRank, Math.min(BOT_RANKS.length - 1, count(level.rank)));
    state.bestRank = Math.max(state.bestRank, state.botRank);
  } else {
    state.streak = 0;
    if (ranked) {
      state.lossRun += 1;
      if (state.lossRun >= RANK_DOWN_AFTER_LOSSES) {
        state.botRank = Math.max(0, state.botRank - 1);
        state.lossRun = 0;
      }
    }
  }

  const ladder = level ? recordLevel(state, level.n, won, result.botScore) : null;
  const event = played ? recordEvent(state, played, won) : null;
  // LIGHTS OUT!: a memory card, a Cosmic form that can be opened, a relic (story/storyRules.js).
  const story = LIGHTS_OUT && ladder ? recordStory(state, before, { n: ladder.n, won, first: ladder.first, hero }) : null;

  let dailyCounted = false;
  if (result.daily && (result.dailyDay ?? key) === key && !state.daily.played) {
    dailyCounted = true;
    state.dailyPlays += 1;
    if (won) state.dailyWins += 1;
    state.daily = {
      day: key,
      played: true,
      won,
      score: [Number(result.playerScore) || 0, Number(result.botScore) || 0],
      rounds: (result.rounds ?? []).map(Boolean),
    };
    add("DAILY DUEL", STARS.dailyPlay + (won ? STARS.dailyWin : 0));
  }

  const roundsWon = (result.rounds ?? []).filter(Boolean).length;
  const goalsDone = advanceGoals(state, {
    played: 1,
    won: won ? 1 : 0,
    roundsWon,
    pickupKos: result.pickupKos,
    lockers: result.lockers,
    cleanRounds: result.cleanRounds,
    flares: result.flares,
    daily: dailyCounted ? 1 : 0,
  });
  for (const id of goalsDone) add(GOALS[id].label, STARS.goal, true);
  state.goalsDone += goalsDone.length;

  const coinLines = coinsOf({ won, ladder, daily: dailyCounted, event, next: nextLevel(state) });
  const coinsFrom = state.coins;
  state.coins += sumOf(coinLines);

  // After the counts of this match: its own medals and those earned since the last one (a secret found, steps bought).
  // Their coins come on top of the match's, and the Result names them.
  const medals = grantMedals(state);

  const earned = breakdown.reduce((sum, b) => sum + b.stars, 0);
  const starsFrom = state.stars;
  state.stars += earned;
  const unlocked = applyUnlocks(state);
  if (event?.gift) {
    state.unlocked.push(itemKey("palette", event.gift));
    unlocked.push({ kind: "palette", id: event.gift });
  }
  if (!lit && isUnlocked(state, "night", hero)) unlocked.push({ kind: "night", id: hero });
  grantCards(state, key);
  const cards = state.newCards.filter(cardDef); // a newer build may have saved ids this one does not know
  state.newCards = [];
  // A Daily, a challenge or a duel of the event is never the tutorial (TowerScene), so it does not use up a pending REPLAY TUTORIAL.
  if (!state.tutorialDone && !result.daily && !result.challenge && !played) state.tutorialDone = true;

  return {
    state,
    summary: { won, earned, breakdown, starsFrom, starsTo: state.stars, unlocked, cards, goalsDone, rankFrom, rankTo: state.botRank, dailyCounted, dailyDay: dailyCounted ? key : null, dailyResult: dailyCounted ? { ...state.daily } : null, level: ladder, event, story, grows: growsOf(state) - growsFrom, coins: { from: coinsFrom, to: state.coins, lines: coinLines }, medals },
  };
}

// ---------- secrets and tips ----------
// Both return the same state when the id is already saved, else a new state with the id added.
// A secret gives its cards at once, so they are kept when the player leaves the match: their ids are in `newCards`.
export function foundEgg(state, id, key = dayKey()) {
  if (state.eggs.includes(id)) return state;
  const next = { ...state, eggs: [...state.eggs, id] };
  grantCards(next, key);
  return next;
}

export function seenTip(state, id) {
  if (state.seenTips.includes(id)) return state;
  return { ...state, seenTips: [...state.seenTips, id] };
}

// Keys of things the player has looked at ("hero:zip", "card:moment.firstWin"). The same state when all are in `seen`.
export function addSeen(state, keys) {
  const fresh = [...new Set(keys)].filter((key) => typeof key === "string" && !state.seen.includes(key));
  return fresh.length ? { ...state, seen: [...state.seen, ...fresh] } : state;
}

// ---------- equipping ----------
export function equip(prev, kind, id) {
  if (!isUnlocked(prev, kind, id)) return prev;
  return { ...prev, equipped: { ...prev.equipped, [kind]: kind === "hero" ? creatureId(id) : id } };
}

// The world of a hero: the player's own, or the one it starts with.
export const worldOf = (state, id) => decodeWorld(state.worlds[creatureId(id)]) ?? firstWorld(creatureId(id));

// Keeps the world of one hero. Everything on it must be earned, and it may grow only as far as the player's growth goes.
export function dressWorld(prev, id, world) {
  const mine = (kind, x) => isUnlocked(prev, kind, x);
  if (!mine("palette", world.colour) || !mine("design", world.design) || !world.things.every((t) => mine("thing", t.id)) || growsUsed(world) > growsOf(prev)) return prev;
  return { ...prev, worlds: { ...prev.worlds, [creatureId(id)]: encodeWorld(world) } };
}

// Buys the next step of an upgrade for a hero the player has. The same state when it is full or the coins are too few.
export function buyUpgrade(prev, id, track) {
  const hero = creatureId(id);
  const steps = stepsOf(prev, hero);
  const price = priceOf(steps, track, hero);
  if (price === null || price > prev.coins || !isUnlocked(prev, "hero", hero)) return prev;
  return { ...prev, coins: prev.coins - price, upgrades: { ...prev.upgrades, [hero]: { ...steps, [track]: steps[track] + 1 } } };
}

// The switch of the night lights of one hero (DDC 7.9). They open at 10 wins with that hero; before that it changes nothing.
export function switchGlowUp(prev, id, on) {
  const hero = creatureId(id);
  if (!glowUpOpen(prev, hero)) return prev;
  const rest = prev.glowUps.filter((x) => x !== hero);
  return { ...prev, glowUps: on ? [...rest, hero] : rest };
}

// ---------- share card ----------
export function shareText(state, daily = dailyFor(state.daily.day ?? dayKey()), twistLabel = DAILY_TWISTS[daily.twist]?.label) {
  const d = state.daily;
  if (!d.played) return "";
  const grid = d.rounds.map((r) => (r ? "🟥" : "🟦")).join("");
  return [
    `LIGHTS OUT! · Daily #${daily.number}`,
    `${d.won ? "WON" : "LOST"} ${d.score[0]}-${d.score[1]} · ${getMap(daily.map).name} · ${twistLabel ?? ""}`.trim(),
    grid,
  ].join("\n");
}
