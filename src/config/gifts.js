// The gifts: what the level ladder gives, the heroes its levels open (hero/roster.js) and the designs its champions give
// (hero/dots/world.js), how a gift looks and how it is put to use. The ticket of a level, the end of the Star Road, Result
// and the bubble of Home all read it here.

import { ROSTER, championEntry } from "../hero/roster.js";
import { baseOf } from "../hero/dots/lightsout/index.js";
import { CHAMPION_EVERY, DESIGNS, addThing } from "../hero/dots/world.js";
import { dressWorld, equip, isUnlocked, switchGlowUp, worldOf } from "./progress.js";

// { level: the level to beat, kind, id }: in the order they are won, a hero before the design of the same level.
export const LEVEL_GIFTS = Object.freeze([
  ...ROSTER.filter((c) => c.ready && !c.secret && c.earn.kind === "level").map((c) => ({ level: c.earn.value, kind: "hero", id: c.id })),
  ...DESIGNS.map((d, id) => ({ level: d.champions * CHAMPION_EVERY, kind: "design", id })).filter((g) => g.level > 0),
].sort((a, b) => a.level - b.level).map(Object.freeze));

// Still to win. An older save may hold a hero before its level, and a level that is beaten gives nothing any more.
const waits = (progress) => (g) => g.level > progress.levels.length && !isUnlocked(progress, g.kind, g.id);

// What level n still gives this player.
export const giftsOfLevel = (progress, n) => LEVEL_GIFTS.filter((g) => g.level === n).filter(waits(progress));
// The next gift of the ladder, or null when all are won.
export const nextLevelGift = (progress) => LEVEL_GIFTS.find(waits(progress)) ?? null;

// What the picture of a gift shows: night lights are seen on their hero, any other gift is its own picture.
export const pictureOf = (gift) => (gift.kind === "night" ? { kind: "hero", id: gift.id, glowUp: true } : gift);

// WEAR IT, TURN ON and PLAY HERE do what they say: the gift is on the hero in use, its night lights are on, or the next
// match is a free duel on its map (playPayload in levels.js). A hero is only looked at.
export function useGift(progress, { kind, id }) {
  if (kind === "map") return { ...equip(progress, "map", id), playMode: "duel" };
  if (kind === "night") return switchGlowUp(progress, id, true);
  if (["hero", "form", "relic"].includes(kind)) return progress; // a form is put on by its hero, on its page
  // A champion's look is its own (T-399): a toy, colour or design goes on Dot, who is put in use to wear it.
  const worn = progress.equipped.hero;
  const hero = championEntry(worn) ? "dot" : worn;
  const world = worldOf(progress, hero);
  const after = dressWorld(progress, hero, kind === "thing" ? addThing(world, id) : { ...world, [kind === "palette" ? "colour" : "design"]: id });
  return after === progress || hero === worn ? after : equip(after, "hero", hero); // Dot is put in use only to wear it
}

// Where a gift is used: a hero stands in the hall, a map on the page of the free duel, which has it chosen, the night lights
// have their switch under COLOURS on the page of their hero, the rest is on its tab of the hero page.
export function wayTo({ kind, id }) {
  if (kind === "hero") return { scene: "hall", payload: { hero: id } };
  if (kind === "form") return { scene: "story_form", payload: { hero: baseOf(id) } };
  if (kind === "relic") return { scene: "workshop", payload: { tab: "relics" } }; // it is on already when a slot was free
  if (kind === "map") return { scene: "duel", payload: { map: id } };
  return { scene: "workshop", payload: kind === "night" ? { hero: id, tab: "palette" } : { tab: kind, item: id } };
}
