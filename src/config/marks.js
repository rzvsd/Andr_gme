// Marks: the mint dots that say "something new is in here" (harness/design/lobby.md 2). Pure functions of the save.
// A leaf is a thing the player owns: a hero, its night lights, a toy, a colour, a design, a map or a star card, as a key
// ("hero:zip", "night:zip", "thing:moon", "palette:mint", "design:1", "map:spire", "card:road.depot"). It is new until its
// key is in `seen`.
// A parent (a tab, a disc of the rail) shows one dot while a leaf below it is new.
// Only new things that are owned make a mark. A thing to do (the Daily Duel, an upgrade the coins can pay, a goal
// nearly done) never does: it goes to the bubble (config/nextThing.js) and the TODAY card.

import { CARDS, cardDef } from "../hero/lantern/cards.js";
import { THINGS } from "../hero/dots/things.js";
import { COLOURS, DESIGNS } from "../hero/dots/world.js";
import { ROSTER, heroOrder } from "../hero/roster.js";
import { MAP_IDS } from "../tower/towerMaps.js";
import { FREE, FREE_CARDS, addSeen, isUnlocked, itemKey } from "./progress.js";

const HEROES = [...heroOrder(), ...ROSTER.filter((c) => c.secret).map((c) => c.id)];
// Every item of each kind, in the order it is shown: the heroes as they open, the rest as their page lists them.
const ITEMS = Object.freeze({
  hero: HEROES,
  night: HEROES,
  thing: THINGS.map((t) => t.id),
  palette: Object.keys(COLOURS),
  design: DESIGNS.map((_, id) => id),
  map: [...MAP_IDS],
});
export const LEAF_KINDS = Object.freeze([...Object.keys(ITEMS), "card"]);

// What a player has from the start is never new.
const FROM_START = new Set([
  ...Object.keys(ITEMS).flatMap((kind) => (FREE[kind] ?? []).map((id) => itemKey(kind, id))),
  ...FREE_CARDS.map((id) => `card:${id}`),
]);

export const kindOf = (key) => key.slice(0, key.indexOf(":"));
export const idOf = (key) => key.slice(key.indexOf(":") + 1);
// The tab of the book a card lies on, as the book sorts its shelves: a card of a hero under HEROES, the rest under TROPHIES.
export const bookTabOf = (cardId) => (cardDef(cardId)?.creature ? "creatures" : "moments");

// Where a leaf lies: the section of the rail and the tab under it (the tabs of core/nav.js; for a toy, a colour, a design
// and the switch of the night lights the tab of the hero page). A hero stands in the hall, which has no tabs.
const PLACES = Object.freeze({
  hero: { section: "heroes", tab: null },
  night: { section: "heroes", tab: "palette" },
  thing: { section: "heroes", tab: "thing" },
  palette: { section: "heroes", tab: "palette" },
  design: { section: "heroes", tab: "design" },
  map: { section: "map", tab: "duel" },
});
export const placeOf = (key) => (kindOf(key) === "card" ? { section: "book", tab: bookTabOf(idOf(key)) } : PLACES[kindOf(key)] ?? null);

// Every leaf the player owns. A card that cannot be drawn yet (no def, or its hero is not ready) is none.
export function leaves(progress) {
  const items = Object.entries(ITEMS).flatMap(([kind, ids]) => ids.filter((id) => isUnlocked(progress, kind, id)).map((id) => itemKey(kind, id)));
  const held = new Set(progress.cards);
  return [...items, ...CARDS.filter((c) => c.ready && held.has(c.id)).map((c) => `card:${c.id}`)];
}

// The leaves that still show as new.
export function newLeaves(progress) {
  const seen = new Set(progress.seen);
  return leaves(progress).filter((key) => !seen.has(key) && !FROM_START.has(key));
}

// The new leaves that the save `before` did not have.
export function cameSince(before, progress) {
  const had = new Set(leaves(before));
  return newLeaves(progress).filter((key) => !had.has(key));
}

// What shows a dot: { sections: { map, heroes, road, book }, tabs: { section: { tab: bool } }, leaves: the new keys }.
// Nothing new lies under ROAD: a gift of the road is marked where it is used.
export function marks(progress) {
  const fresh = newLeaves(progress);
  const sections = { map: false, heroes: false, road: false, book: false };
  const tabs = {
    map: { islands: false, event: false, duel: false }, // its door on Home says NEW
    heroes: { upgrades: false, thing: false, palette: false, design: false },
    road: { road: false, today: false },
    book: { creatures: false, moments: false, records: false },
  };
  // The hero page has the switch of its own hero only: the lights of another one light no tab there. (Its save has the hero
  // it shows in use.)
  const elsewhere = (key) => kindOf(key) === "night" && idOf(key) !== progress.equipped.hero;
  for (const key of fresh) {
    const { section, tab } = placeOf(key);
    sections[section] = true;
    if (tab && !elsewhere(key)) tabs[section][tab] = true;
  }
  return { sections, tabs, leaves: fresh };
}

// The player has looked at these leaves: the save with their keys in `seen`. A key that is no new leaf of this save (not
// owned yet, seen before, no leaf at all) is left out, so a locked tile on the screen never uses up its mark.
// The same object when nothing changes.
// The page that shows the tile of a leaf has to call this with its key and save. A kind that no page sees keeps its dot
// and its line in the bubble for good, and a page that sees a kind it does not show takes the mark from an unseen thing.
export function seeLeaves(progress, keys) {
  const fresh = new Set(newLeaves(progress));
  return addSeen(progress, [...keys].filter((key) => fresh.has(key)));
}
