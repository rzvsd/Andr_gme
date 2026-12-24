// The gifts: what the level ladder gives, the heroes its levels open (hero/roster.js) and the designs its champions give
// (hero/dots/world.js), and how a gift is put to use. The ticket of a level, the end of the Star Road, Result and the
// bubble of Home all read it here.

import { ROSTER } from "../hero/roster.js";
import { CHAMPION_EVERY, DESIGNS, addThing } from "../hero/dots/world.js";
import { dressWorld, equip, isUnlocked, worldOf } from "./progress.js";

// { level: the level to beat, kind, id }: the heroes first, each kind in the order it is won.
export const LEVEL_GIFTS = Object.freeze([
  ...ROSTER.filter((c) => c.ready && c.earn.kind === "level").map((c) => ({ level: c.earn.value, kind: "hero", id: c.id })).sort((a, b) => a.level - b.level),
  ...DESIGNS.map((d, id) => ({ level: d.champions * CHAMPION_EVERY, kind: "design", id })).filter((g) => g.level > 0),
].map(Object.freeze));

// Still to win. An older save may hold a hero before its level, and a level that is beaten gives nothing any more.
const waits = (progress) => (g) => g.level > progress.levels.length && !isUnlocked(progress, g.kind, g.id);

// What level n still gives this player.
export const giftsOfLevel = (progress, n) => LEVEL_GIFTS.filter((g) => g.level === n).filter(waits(progress));
// The next gift of the ladder, or null when all are won.
export const nextLevelGift = (progress) => LEVEL_GIFTS.find(waits(progress)) ?? null;

// PUT IT ON and PLAY ON IT do what they say: the gift is on the hero in use, or the next match is a free duel on its map
// (playPayload in levels.js). A hero is only looked at.
export function useGift(progress, { kind, id }) {
  if (kind === "map") return { ...equip(progress, "map", id), playMode: "duel" };
  if (kind === "hero") return progress;
  const { hero } = progress.equipped;
  const world = worldOf(progress, hero);
  return dressWorld(progress, hero, kind === "thing" ? addThing(world, id) : { ...world, [kind === "palette" ? "colour" : "design"]: id });
}
