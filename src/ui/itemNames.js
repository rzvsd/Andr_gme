// Display names of the things on the Star Road and in the Locker.
import { HATS, PALETTES } from "../hero/cosmetics.js";
import { getHeroDef } from "../scenes/versus/versusHeroLayer.js";
import { getMap } from "../tower/towerMaps.js";

export const KIND_NAMES = Object.freeze({ hero: "HERO", map: "MAP", hat: "HAT", palette: "COLOUR" });

export function itemName(kind, id) {
  if (kind === "hero") return getHeroDef(id).name.toUpperCase();
  if (kind === "map") return getMap(id).name;
  if (kind === "hat") return id === "default" ? "OWN HAT" : (HATS[id]?.name ?? id).toUpperCase();
  if (kind === "palette") return id === "default" ? "OWN COLOUR" : (PALETTES[id]?.name ?? id).toUpperCase();
  return String(id).toUpperCase();
}
