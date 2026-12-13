// Map surprises (DD 4, DD 5): SPRINKLERS, FIREWORK CRATE, THE BELL. Stub of wave 0 (T-103): does nothing;
// T-106 fills this file. Imports nothing from towerWorld.js. A surprise changes information, never health.

export function createMapEvents(mapId, ctx) {
  return {
    update(dt, active) {},
    onBullet(b, x0, y0) {}, // -> "stop" | "keep" | undefined
    filterSound: (e) => e, // -> the event, or null to drop it
    // line: text or null; wetLevel: a level index (the scene multiplies it by floorGap) or null; bellT: seconds left of 3.
    hud: () => ({ line: null, wetLevel: null, bellT: 0 }),
    resetRound() {},
    resetMatch() {},
    replayState: () => null,
    applyReplay(s) {},
  };
}
