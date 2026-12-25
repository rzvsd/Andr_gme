// Display names of the things of the Star Road and of the hero page. "night": the night lights of a hero, by its id.
import { COLOURS, DESIGNS } from "../hero/dots/world.js";
import { THINGS } from "../hero/dots/things.js";
import { ROSTER, championEntry, creatureId } from "../hero/roster.js";
import { getMap } from "../tower/towerMaps.js";

export const KIND_NAMES = Object.freeze({ hero: "HERO", night: "LOOK", map: "DUEL MAP", thing: "TOY", palette: "COLOUR", design: "DESIGN" });

export function itemName(kind, id) {
  if (kind === "hero") return (ROSTER.find((c) => c.id === creatureId(id))?.name ?? championEntry(id)?.name ?? id).toUpperCase();
  if (kind === "night") return "NIGHT LIGHTS";
  if (kind === "map") return getMap(id).name;
  if (kind === "thing") return THINGS.find((t) => t.id === id)?.name ?? String(id).toUpperCase();
  if (kind === "palette") return COLOURS[id]?.name ?? String(id).toUpperCase();
  if (kind === "design") return DESIGNS[id]?.name ?? String(id).toUpperCase();
  return String(id).toUpperCase();
}
