// The cast (DDC 7.1, 7.5, 7.6): who is in it and how each one is earned. Pure: no storage, no DOM.
// The heroes of today are the Dot family. Saves and challenge links hold the ids of the two casts before it (the first
// fighters and the Lantern Folk): they map to the Dot family here, in one place (DDC 8.4).
import { FAMILY } from "./dots/family/index.js";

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

export const STARTERS = Object.freeze(["dot", "clunk", "zip", "hoop"]);

// One row per def of dots/family. `ready`: the hero can be drawn. A row without it is never a bot and never shown as new.
export const ROSTER = Object.freeze(FAMILY.map(({ id, name, kin, earn }) => Object.freeze({ id, name, kin, earn, ready: true })));

// One rule per earn kind, over the progress state. `rounds` and `rank` (DDC 7.5) have no creature yet: the WP that
// adds the first one adds its rule here. Secret ids start with the map prefix ("depot.chicken").
const RULES = {
  free: () => true,
  firstWin: (s) => s.wins >= 1,
  road: (s, stars) => s.stars >= stars,
  variety: (s, n) => ROSTER.filter((c) => s.heroWins[c.id] > 0).length >= n,
  daily: (s, n) => s.dailyWins >= n,
  secret: (s, prefix) => s.eggs.some((id) => id.startsWith(`${prefix}.`)),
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
  const pool = roster.filter((c) => c.ready && c.id !== creatureId(playerId) && (rank >= 2 || STARTERS.includes(c.id)));
  return pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))].id;
}
