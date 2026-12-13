// Map secrets (DD 4, DD 5): two per map, found by player shots only. Stub of wave 0 (T-103): does nothing;
// T-107 fills this file. Imports nothing from towerWorld.js. A find reports ctx.onEvent("egg", { id, total: 2 })
// once per match; the scene saves it.

export function createEggs(mapId, ctx) {
  return {
    update(dt, active) {},
    onBullet(b, x0, y0) {}, // -> "stop" | undefined
    resetRound() {},
    resetMatch() {},
  };
}
