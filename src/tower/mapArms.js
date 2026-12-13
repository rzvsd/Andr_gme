// Map weapons (DD 4, DD 5): BOUNCER, PUNCH, PLUMB. Stub of wave 0 (T-103): empty; T-105 fills this file.
// Imports nothing from towerWorld.js. An entry, keyed by weapon id (towerData.js WEAPONS):
// {
//   model(group, helpers),                      builds the weapon mesh into `group`
//   fire?(ctx, f, w, muzzle) -> true if handled, spawns its own bullets (ctx.spawnBullet)
//   step?(ctx, b, dt, x0, y0) -> "stop" | "keep" | undefined, after the bullet moved
//   hits?(b, g) -> bool,                         replaces the default fighter hit test
//   bot: { mode: "aim" | "vertical", maxRange, minRank },
// }

export const ARMS = {};
