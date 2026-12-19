// The creature roster (DDC 7.1, 7.5, 7.6): who is in the cast and how each one is earned. Pure: no storage, no DOM.
// Old hero ids (saves before version 2) map to creatures here, in one place (DDC 8.4).
import { CREATURES } from "./lantern/creatures.js";

const OLD_IDS = new Map([
  ["pudd", "bonkle"],
  ["chonk", "lug"],
  ["ninja", "fizz"],
  ["vector", "taper"],
  ["original", "bonkle"],
]);

// Old id in, creature id out. Any other id passes unchanged, so it is safe to run again and again.
export const creatureId = (id) => OLD_IDS.get(id) ?? id;

export const STARTERS = Object.freeze(["taper", "bonkle", "lug", "fizz"]);

// Creatures with an earn rule but no def yet. T-210 moves each row into its def in creatures.js.
const PLANNED = [
  { id: "tuft", name: "Tuft", kin: "moss", earn: { kind: "secret", value: "depot" } }, // any secret of the DEPOT map
  { id: "dottle", name: "Dottle", kin: "glowbug", earn: { kind: "road", value: 80 } },
  { id: "poff", name: "Poff", kin: "spore", earn: { kind: "daily", value: 3 } },
  { id: "glint", name: "Glint", kin: "prism", earn: { kind: "variety", value: 3 } },
].filter((c) => !CREATURES.some((def) => def.id === c.id));

// `ready`: the creature has a def, so it can be drawn. Until then it is never a bot and never shown as new.
export const ROSTER = Object.freeze([
  ...CREATURES.map(({ id, name, kin, earn }) => ({ id, name, kin, earn, ready: true })),
  ...PLANNED.map((c) => ({ ...c, earn: Object.freeze(c.earn), ready: false })),
].map(Object.freeze));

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
