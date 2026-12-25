// Medals: awards for deeds, each won once, each paying coins once (A-382). They come from play only, never from money, and
// nothing here punishes a day off: no streak a child can lose. The rules read a plain save (config/progress.js), so a save
// from before the medals gets the ones it has earned already. The Result names a new medal; the hall shows them all
// (ui/medalShelf.js). Owner, 2026-12-25: "Fighters as they fight ... get coins ... Get awards. Make them stronger".

import { championsBeaten } from "../hero/dots/world.js";

const stepsBought = (s) => Object.values(s.upgrades ?? {}).reduce((sum, steps) => sum + Object.values(steps ?? {}).reduce((n, x) => n + (Number(x) || 0), 0), 0);
const heroesWon = (s) => Object.keys(s.heroWins ?? {}).filter((id) => s.heroWins[id] > 0).length;
const losses = (s) => Math.max(0, (s.matches ?? 0) - (s.wins ?? 0));

// In the order the hall shows them, the easy ones first. tint: the colour of the medal's ribbon (theme colours by name).
// count(s) says how far the save is; goal is where the medal is won.
export const MEDALS = Object.freeze([
  { id: "firstWin", name: "FIRST WIN", line: "WIN A MATCH", goal: 1, count: (s) => Math.max(s.wins ?? 0, (s.levels ?? "").length), coins: 20, tint: "mint" },
  { id: "neverGiveUp", name: "NEVER GIVE UP", line: "LOSE 10 MATCHES AND KEEP GOING", goal: 10, count: losses, coins: 50, tint: "sky" },
  { id: "perfect", name: "PERFECT", line: "WIN 3-0", goal: 1, count: (s) => s.flawless ?? 0, coins: 40, tint: "lemon" },
  { id: "champion", name: "CHAMPION DOWN", line: "BEAT A CHAMPION", goal: 1, count: (s) => championsBeaten({ levels: s.levels ?? "" }), coins: 100, tint: "coral" },
  { id: "stronger", name: "STRONGER", line: "BUY 10 UPGRADES", goal: 10, count: stepsBought, coins: 80, tint: "lavender" },
  { id: "team", name: "BEST FRIENDS", line: "WIN WITH 3 HEROES", goal: 3, count: heroesWon, coins: 60, tint: "mint" },
  { id: "daily", name: "DAILY HERO", line: "PLAY 5 DAILY DUELS", goal: 5, count: (s) => s.dailyPlays ?? 0, coins: 80, tint: "sky" },
  { id: "goals", name: "GOAL GETTER", line: "FINISH 10 DAILY GOALS", goal: 10, count: (s) => s.goalsDone ?? 0, coins: 80, tint: "lemon" },
  { id: "secrets", name: "SECRET FINDER", line: "FIND 3 MAP SECRETS", goal: 3, count: (s) => (s.eggs ?? []).length, coins: 60, tint: "lavender" },
  { id: "fiveChampions", name: "ISLAND HERO", line: "BEAT 5 CHAMPIONS", goal: 5, count: (s) => championsBeaten({ levels: s.levels ?? "" }), coins: 300, tint: "coral" },
  { id: "level50", name: "LEVEL 50", line: "BEAT LEVEL 50", goal: 50, count: (s) => (s.levels ?? "").length, coins: 250, tint: "lemon" },
  { id: "hundred", name: "100 MATCHES", line: "PLAY 100 MATCHES", goal: 100, count: (s) => s.matches ?? 0, coins: 200, tint: "sky" },
].map(Object.freeze));

export const MEDAL_IDS = Object.freeze(MEDALS.map((m) => m.id));
export const medalOf = (id) => MEDALS.find((m) => m.id === id) ?? null;

// How far a save is with a medal: { count, goal, fraction, won }. count never passes goal.
export function medalProgress(state, id) {
  const m = medalOf(id);
  const count = Math.min(m.goal, Math.max(0, Math.floor(Number(m.count(state)) || 0)));
  return { count, goal: m.goal, fraction: count / m.goal, won: (state.medals ?? []).includes(id) };
}

// The medals a save has earned by its deeds but does not hold yet, in the order of MEDALS.
export const medalsDue = (state) => MEDALS.filter((m) => !(state.medals ?? []).includes(m.id) && m.count(state) >= m.goal).map((m) => m.id);

// Gives the medals due and their coins, once. It replaces the list and the count and never changes them in place: the
// caller may hold a shallow copy. Returns the new medals, [{ id, name, coins }].
export function grantMedals(state) {
  const fresh = medalsDue(state).map(medalOf);
  if (!fresh.length) return [];
  state.medals = [...(state.medals ?? []), ...fresh.map((m) => m.id)];
  state.coins = (state.coins ?? 0) + fresh.reduce((sum, m) => sum + m.coins, 0);
  return fresh.map(({ id, name, coins }) => ({ id, name, coins }));
}
