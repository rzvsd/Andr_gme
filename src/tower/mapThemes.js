import { COLORS } from "../theme/tokens.js";
import { ARENA_COLORS } from "./towerData.js";

// Map themes (DD 4): the wall, edge, floor, trim and background set of each map. Stub of wave 0 (T-103):
// every map gets today's colours and no background set; T-104 fills this file. Imports nothing from towerWorld.js.
// trim(level, x): the trim colour under an edge line at x, or null; read by build(ctx).
// build(ctx): adds the background meshes; returns { update(dt, lit) }.

export function getTheme(mapId) {
  return {
    id: mapId,
    bg: COLORS.bg,
    wall: ARENA_COLORS.wall,
    edge: COLORS.structure,
    floorColor: () => ARENA_COLORS.floor,
    trim: () => null,
    crate: ARENA_COLORS.crate,
    locker: ARENA_COLORS.locker,
    build: () => ({ update() {} }),
  };
}
