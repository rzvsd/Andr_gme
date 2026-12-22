// Progress: everything a player keeps between matches. Stars fill the Star Road, the bot rank follows the
// player's results, and each day brings three small goals and one Daily Duel. Saved on the device only.
// The rules are pure functions over a plain state object, so they are tested without a browser.
// Design: harness/design/come-back-loop.md. Nothing here is sold, and nothing punishes a missed day.

import { load, remove, save } from "../utils/storage.js";
import { PLAYER2_CHARACTER_STORAGE_KEY, PLAYER_CHARACTER_STORAGE_KEY } from "../theme/playerRoster.js";
import { VERSUS_MATCH_MODE_STORAGE_KEY } from "./versusMatchMode.js";
import { getMap } from "../tower/towerMaps.js";

export const PROGRESS_STORAGE_KEY = "progress_v1";

export const STARS = Object.freeze({ win: 3, loss: 1, flawless: 1, goal: 2, dailyPlay: 2, dailyWin: 3 });

export const BOT_RANKS = Object.freeze(["ROOKIE", "SCOUT", "HUNTER", "STALKER", "SHADOW", "LEGEND"]);
export const RANK_DOWN_AFTER_LOSSES = 2;

export const FREE = Object.freeze({
  hero: Object.freeze(["pudd", "chonk"]),
  map: Object.freeze(["tower"]),
  hat: Object.freeze(["default", "none"]),
  palette: Object.freeze(["default"]),
});

// The Star Road: each step unlocks one thing at a total star count.
export const ROAD = Object.freeze([
  { stars: 4, kind: "hat", id: "beanie" },
  { stars: 9, kind: "palette", id: "mint" },
  { stars: 15, kind: "map", id: "warehouse" },
  { stars: 22, kind: "hero", id: "ninja" },
  { stars: 30, kind: "hat", id: "headband" },
  { stars: 40, kind: "palette", id: "coral" },
  { stars: 52, kind: "map", id: "spire" },
  { stars: 65, kind: "hero", id: "vector" },
  { stars: 80, kind: "hat", id: "tophat" },
  { stars: 96, kind: "palette", id: "sky" },
  { stars: 114, kind: "hat", id: "fez" },
  { stars: 134, kind: "palette", id: "lemon" },
  { stars: 156, kind: "hat", id: "bucket" },
  { stars: 180, kind: "palette", id: "lavender" },
  { stars: 210, kind: "palette", id: "bone" },
].map(Object.freeze));

// Daily goals. `stat` names the match stat that moves the goal.
export const GOALS = Object.freeze({
  play3: { label: "PLAY 3 DUELS", target: 3, stat: "played" },
  win2: { label: "WIN 2 DUELS", target: 2, stat: "won" },
  rounds5: { label: "WIN 5 ROUNDS", target: 5, stat: "roundsWon" },
  pickupKo: { label: "SCORE WITH A PICKUP", target: 1, stat: "pickupKos" },
  locker: { label: "HIDE IN A LOCKER", target: 1, stat: "lockers" },
  clean: { label: "WIN A ROUND, NO HITS", target: 1, stat: "cleanRounds" },
  flare: { label: "FIRE A FLARE", target: 1, stat: "flares" },
  daily: { label: "PLAY THE DAILY DUEL", target: 1, stat: "daily" },
});
const GOAL_IDS = Object.keys(GOALS);
// Before the first duel (tutorialDone false) the day gets only these: words the player already knows.
export const BASIC_GOALS = Object.freeze(["play3", "win2", "rounds5"]);

export const DAILY_TWISTS = Object.freeze({
  flares: { label: "FLARE NIGHT", pickup: "flare" },
  whisper: { label: "WHISPER ONLY", pickup: "quiet" },
  boomer: { label: "BOOMER BRAWL", pickup: "wide" },
  fuse: { label: "SHORT FUSE", lightsOnAfter: 25 },
  blackout: { label: "NO LAMPS", lampsOff: true },
});
const TWIST_IDS = Object.keys(DAILY_TWISTS);
const DAILY_MAPS = Object.freeze(["tower", "warehouse", "spire"]);
const DAILY_HEROES = Object.freeze(["pudd", "chonk", "ninja", "vector"]);
const DAILY_EPOCH = Date.UTC(2026, 11, 1); // Daily #1 is 2026-12-01

// ---------- dates and seeds ----------
export function dayKey(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// Small seeded generator (mulberry32): the same day gives the same numbers on every phone.
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
    version: 1,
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
    equipped: { hero: "pudd", hat: "default", palette: "default", map: "tower" },
    goals: { day: null, ids: [], counts: {}, done: [] },
    daily: { day: null, played: false, won: false, score: null, rounds: [] },
    tutorialDone: false,
    seen: [], // unlocked items the player has looked at in the Locker
  };
}

export function normalizeProgress(raw) {
  const base = createProgress();
  if (!raw || typeof raw !== "object") return base;
  return {
    ...base,
    ...raw,
    days: Array.isArray(raw.days) ? raw.days.slice(-400) : [],
    dayCount: Math.max(Number(raw.dayCount) || 0, Array.isArray(raw.days) ? raw.days.length : 0),
    unlocked: Array.isArray(raw.unlocked) ? raw.unlocked : [],
    seen: Array.isArray(raw.seen) ? raw.seen : [],
    equipped: { ...base.equipped, ...(raw.equipped ?? {}) },
    goals: { ...base.goals, ...(raw.goals ?? {}) },
    daily: { ...base.daily, ...(raw.daily ?? {}) },
  };
}

export function loadProgress() {
  return normalizeProgress(load(PROGRESS_STORAGE_KEY, null));
}

// Returns the state (callers keep using it); progressSaved() then says whether storage took it.
let lastSaveOk = true;
export function saveProgress(state) {
  lastSaveOk = save(PROGRESS_STORAGE_KEY, state);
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
export function resetProgress() {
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
export const itemKey = (kind, id) => `${kind}:${id}`;

export function isUnlocked(state, kind, id) {
  return (FREE[kind] ?? []).includes(id) || state.unlocked.includes(itemKey(kind, id));
}

export function roadStep(item) {
  return ROAD.find((s) => s.kind === item.kind && s.id === item.id) ?? null;
}

// The next road step after `stars`, and how far the bar is from the previous step.
export function roadProgress(stars) {
  const next = ROAD.find((s) => s.stars > stars) ?? null;
  const index = next ? ROAD.indexOf(next) : ROAD.length;
  const from = index > 0 ? ROAD[index - 1].stars : 0;
  const to = next ? next.stars : from;
  return { next, from, to, fraction: next ? (stars - from) / (to - from) : 1, done: !next };
}

function applyUnlocks(state) {
  const fresh = [];
  for (const step of ROAD) {
    const key = itemKey(step.kind, step.id);
    if (state.stars >= step.stars && !state.unlocked.includes(key)) {
      state.unlocked.push(key);
      fresh.push(step);
    }
  }
  return fresh;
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

// ---------- the match result ----------
// result: { won, playerScore, botScore, rounds: [true, false, ...] (true = player won the round),
//           daily: bool, dailyDay: the date the Daily Duel was started, pickupKos, lockers, cleanRounds, flares }
// A Daily Duel finished after midnight counts as a normal match: it must not use up the new day's try.
// Returns a new state and a summary for the result screen.
export function recordMatch(prev, result, key = dayKey()) {
  const state = normalizeProgress(JSON.parse(JSON.stringify(prev)));
  openDay(state, key);
  markDayPlayed(state, key);
  const won = Boolean(result.won);
  const breakdown = [];
  const add = (label, n, goal = false) => {
    if (n > 0) breakdown.push(goal ? { label, stars: n, goal: true } : { label, stars: n });
  };
  // REPLAY TUTORIAL (Settings): the tutorial always plays ROOKIE, so, like the Daily, it never moves the bot rank.
  const replay = !state.tutorialDone && state.matches > 0;
  const ranked = !result.daily && !replay;

  add(won ? "WIN" : "PLAYED", won ? STARS.win : STARS.loss);
  if (won && Number(result.botScore) === 0) add("FLAWLESS", STARS.flawless);

  state.matches += 1;
  const rankFrom = state.botRank;
  if (won) {
    state.wins += 1;
    state.streak += 1;
    state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.lossRun = 0;
    if (ranked) state.botRank = Math.min(BOT_RANKS.length - 1, state.botRank + 1);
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

  let dailyCounted = false;
  if (result.daily && (result.dailyDay ?? key) === key && !state.daily.played) {
    dailyCounted = true;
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

  const earned = breakdown.reduce((sum, b) => sum + b.stars, 0);
  const starsFrom = state.stars;
  state.stars += earned;
  const unlocked = applyUnlocks(state);
  // A Daily is never the tutorial (TowerScene), so it does not use up a pending REPLAY TUTORIAL.
  if (!state.tutorialDone && !result.daily) state.tutorialDone = true;

  return {
    state,
    summary: { won, earned, breakdown, starsFrom, starsTo: state.stars, unlocked, goalsDone, rankFrom, rankTo: state.botRank, dailyCounted, dailyDay: dailyCounted ? key : null, dailyResult: dailyCounted ? { ...state.daily } : null },
  };
}

// ---------- equipping ----------
export function equip(prev, kind, id) {
  if (!isUnlocked(prev, kind, id)) return prev;
  return { ...prev, equipped: { ...prev.equipped, [kind]: id } };
}

// ---------- share card ----------
export function shareText(state, daily = dailyFor(state.daily.day ?? dayKey()), twistLabel = DAILY_TWISTS[daily.twist]?.label) {
  const d = state.daily;
  if (!d.played) return "";
  const grid = d.rounds.map((r) => (r ? "🟥" : "🟦")).join("");
  return [
    `BLIND DUEL · Daily #${daily.number}`,
    `${d.won ? "WON" : "LOST"} ${d.score[0]}-${d.score[1]} · ${getMap(daily.map).name} · ${twistLabel ?? ""}`.trim(),
    grid,
  ].join("\n");
}
