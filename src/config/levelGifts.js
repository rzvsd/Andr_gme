// The gifts of the level ladder: the heroes its levels open (hero/roster.js) and the designs its champions give
// (hero/dots/world.js). The ticket of a level shows them, and the end of the Star Road leads to the next one.

import { ROSTER } from "../hero/roster.js";
import { CHAMPION_EVERY, DESIGNS } from "../hero/dots/world.js";
import { isUnlocked } from "./progress.js";

// { level: the level to beat, kind, id }: the heroes first, each kind in the order it is won.
export const LEVEL_GIFTS = Object.freeze([
  ...ROSTER.filter((c) => c.ready && c.earn.kind === "level").map((c) => ({ level: c.earn.value, kind: "hero", id: c.id })).sort((a, b) => a.level - b.level),
  ...DESIGNS.map((d, id) => ({ level: d.champions * CHAMPION_EVERY, kind: "design", id })).filter((g) => g.level > 0),
].map(Object.freeze));

const waits = (progress) => (g) => !isUnlocked(progress, g.kind, g.id); // an older save may hold a hero before its level

// What level n still gives this player.
export const giftsOfLevel = (progress, n) => LEVEL_GIFTS.filter((g) => g.level === n).filter(waits(progress));
// The next gift of the ladder, or null when all are won.
export const nextLevelGift = (progress) => LEVEL_GIFTS.find(waits(progress)) ?? null;
