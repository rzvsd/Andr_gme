// The champions (harness/PRD.md "Ladder, coins and champions", stream B): the boss at the end of every island, and a hero
// the player gets once it is beaten. Pure: no storage, no DOM.
// The champions are dealt out in the order below, one place for each champion of each island, so every island brings
// new ones; after all eight they come back one tier stronger, with a new look (dots/champions/tiers.js). The ladder
// (config/levels.js) says how many an island has; `countOf` below is the plan's default and the same rule.
import { CHAMPION_LOOKS } from "./dots/champions/index.js";

export const CHAMPION_IDS = Object.freeze(CHAMPION_LOOKS.map((d) => d.id));
export const CHAPTER = 10; // levels on an island; the tenth is the champion
const TITLES = ["", "MEGA ", "ULTRA ", "HYPER ", "TITAN "];

// The plan's default: one champion on odd islands (1, 3, 5 ...), two on even islands from island 2. island: from 0.
export const countOf = (island) => (island >= 1 && island % 2 === 1 ? 2 : 1);

export const isChampion = (id) => CHAMPION_IDS.includes(String(id ?? "").split("-")[0]);

// The name with the tier: KRAG, MEGA KRAG, ULTRA KRAG, HYPER KRAG, TITAN KRAG, TITAN KRAG 6 ...
export function titleOf(id, tier = 1) {
  const look = CHAMPION_LOOKS.find((d) => d.id === id);
  const name = (look?.name ?? id).toUpperCase();
  const t = Math.max(1, Math.floor(tier) || 1);
  return t <= TITLES.length ? `${TITLES[t - 1]}${name}` : `${TITLES.at(-1)}${name} ${t}`;
}

// The look id a rig is made of: "krag" for tier 1, "krag-2" from tier 2 (family/index.js reads it).
export const lookIdOf = (id, tier = 1) => (tier > 1 ? `${id}-${Math.floor(tier)}` : id);

function entry(k, island) {
  const n = CHAMPION_IDS.length;
  const id = CHAMPION_IDS[((k % n) + n) % n];
  const tier = 1 + Math.floor(k / n);
  return Object.freeze({ id, name: titleOf(id, tier), tier, look: lookIdOf(id, tier), island });
}

// The champions are dealt out in their order, one place for each champion of each island, so every island brings new
// ones: island 1 Krag, island 2 Bolt and Eclipse, island 3 Sir Crater, island 4 Frostbite and Viper ...
// slotOf(i): the places the islands before island i used. With the plan's counts that is i + floor(i / 2).
function slotOf(island, count) {
  if (count === countOf) return island + Math.floor(island / 2);
  let slot = 0;
  for (let j = 0; j < island; j += 1) slot += count(j) >= 2 ? 2 : 1;
  return slot;
}
const islandOf = (island) => Math.max(0, Math.floor(Number(island)) || 0);

// The (first) champion of an island: { id, name, tier, look, island }.
export function championOf(island, count = countOf) {
  const fn = typeof count === "function" ? count : countOf;
  return championsOf(island, fn(islandOf(island)), fn)[0];
}

// All champions of an island, 1 or 2. count: how many this island has (the ladder says); countFn: the rule for the
// islands before it, which decides where in the order this island starts.
export function championsOf(island, count, countFn = countOf) {
  const i = islandOf(island);
  const n = count ?? countFn(i);
  const slot = slotOf(i, countFn);
  return n >= 2 ? [entry(slot, i), entry(slot + 1, i)] : [entry(slot, i)];
}

// The level (from 1) whose win opens this champion for the player: the first champion level it guards.
const opens = new Map(); // id -> level, for the plan's counts (the hall asks every frame)
export function openLevelOf(id, count = countOf) {
  if (count === countOf && opens.has(id)) return opens.get(id);
  let level = Infinity;
  for (let island = 0; island < CHAMPION_IDS.length * 2 && level === Infinity; island += 1) {
    if (championsOf(island, count(island), count).some((c) => c.id === id)) level = (island + 1) * CHAPTER;
  }
  if (count === countOf) opens.set(id, level);
  return level;
}

// The champion ids the player has beaten, from the progress save: a champion level counts once it is won.
// `levels` is the save's string, one digit for each level beaten (config/progress.js).
export function beatenChampions(state, count = countOf) {
  const won = String(state?.levels ?? "").length;
  return CHAMPION_IDS.filter((id) => won >= openLevelOf(id, count) || (state?.unlocked ?? []).includes(`hero:${id}`));
}
