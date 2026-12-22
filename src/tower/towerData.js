// Tower data: the weapons and arena colours of the match (direction B "Tower", harness Phase 5).
// World units are the hero rig's units (a fighter is about 1.9 tall).

// The maps (floors, ladders, lockers, crates, lamps, pickups, spawns) live in towerMaps.js.

// The base rules of a fighter (owner, 2026-12-22). One shot takes one hit point, whatever the weapon. Every weapon spends
// the same clip; the clip is full again reloadSeconds after the last shot. A fighter copies them to maxHp, maxShots and
// reloadSeconds, so a level can change one fighter.
export const FIGHTER = Object.freeze({ hp: 5, shots: 3, reloadSeconds: 3 });

// revealMs: how long a shot shows the shooter. uses: shots per pickup.
export const WEAPONS = Object.freeze({
  base: { name: "BLASTER", uses: Infinity, revealMs: 300, speed: 22, range: 26, pellets: 1, spread: 0, color: "#c9d3e6" },
  wide: { name: "BOOMER", uses: 2, revealMs: 600, speed: 20, range: 9, pellets: 3, spread: 2.4, color: "#ff9d42" },
  quiet: { name: "WHISPER", uses: 3, revealMs: 90, speed: 36, range: 44, pellets: 1, spread: 0, color: "#6fd3c7" },
  flare: { name: "FLARE", uses: 1, revealMs: 200, speed: 13, range: 60, pellets: 1, spread: 0, color: "#ffd24a", lightSeconds: 4, lightRadius: 9 },
  trap: { name: "SNARE", uses: 1, revealMs: 0, color: "#b08cff", revealSeconds: 1.5 },
  // Map weapons (one per map, shared lime). Their models and special rules live in mapArms.js.
  bouncer: { name: "BOUNCER", uses: 2, revealMs: 300, speed: 24, range: 34, pellets: 1, spread: 0, color: "#a6e05a", bounces: 1 },
  punch: { name: "PUNCH", uses: 2, revealMs: 450, speed: 18, range: 20, pellets: 1, spread: 0, color: "#a6e05a", pierce: 1 },
  plumb: { name: "PLUMB", uses: 2, revealMs: 350, speed: 26, range: 12.5, pellets: 2, spread: 0, color: "#a6e05a", vertical: true },
});

export const ARENA_COLORS = Object.freeze({
  wall: "#171d2a",
  floor: "#3b475e",
  crate: "#6b5636",
  locker: "#3d5560",
  gunMetal: "#262b36",
  lampGlow: "#fff2cf",
});
