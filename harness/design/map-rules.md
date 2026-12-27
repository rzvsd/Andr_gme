# Rules for every map and level (T-469, T-470)

Razvan, 2026-12-27: "all requests from all the Fable owners up to no. 10: the rules must be applied to all the maps =
lessons learned, or we work for nothing." These rules hold for the 110 levels of the ladder, the levels after them and
every map the map maker will make. A map that fails a check does not go into the ladder (`WORLDS_IN_LADDER`).

| # | Rule | Asked by owner | Where it lives | Check |
|---|---|---|---|---|
| 1 | Lazy play loses: who stands and taps wins at most half of a level's matches, who also hops on the spot at most 7 in 10 | 1, 2, 5, 7, 8, 10 | towerWorld.js `stays`, `dodges`, `shootsStanding`, `camped`; levelArms.js LANCE, FIREFLY | `check-lessons.mjs` |
| 2 | A child who moves, aims and dodges a little can win every level | 2, 3, 9 | levels.js hearts, `MAP_HEARTS`, easing after a loss | `check-lessons.mjs` (at least 1 in 3 at the first try) |
| 3 | The climb goes up: a gentle first match, sharper robots on each island | 1, 3, 9, 10 | levels.js `islandBase`; towerWorld.js `FIRST_CLIP`, `CALM`, `FIRST_BURST_GAP` | `tests/lessons.test.js` |
| 4 | Every round ends, no robot hangs on a map | 2, 8 | towerWorld.js `unstick`, `OVERTIME`; nav.js | `check-lessons.mjs` |
| 5 | The hero is never behind the score, minimap or clock, nor under the stick at a side | 6, 10 | towerWorld.js `underHud`, `EDGE_ROOM` | `tests/lessons.test.js` |
| 6 | Rooms are dark and spooky (Razvan's own wish), but floor edges, ladders and shots shine | 3, 6, 9, 10 | stage.js `NIGHT_DIM`, `glowLips`; bullet size in `spawnBullet` | stills, by eye |
| 7 | The dark matters: light shows who can be hit | 2, 8 | FIREFLY flies only to who is lit; the robot's glow | `tests/lessons.test.js` |
| 8 | Fights at a distance, no scrum | 2, 3, 4, 5, 6, 7 | `KEEP`, `MIN_GAP`, `BODY_GAP`, `STAND_OFF` | `tests/robotGlow.test.js` |
| 9 | A robot shows its shot before it fires (glow and "!"; in LIGHTS OUT! its eyes and its grin), on the ground and in water | 2, 3 | `charge` | `tests/robotGlow.test.js` |
| 10 | Skill pays: an aimed hit breaks the glow and shortens the reload | 6, 7, 10 | `hit`, `QUICK` | `tests/lessons.test.js` |
| 11 | Two maps in a row are very different | 1, 3 | worlds/check.js `distance` | `scripts/check-worlds.mjs` |
| 12 | No weapon wins by itself | 2, 10 | levelArms.js | `tests/lessons.test.js`, `check-lessons.mjs` |
| 13 | Not every level is the same duel: every second level has a goal of its own (STAR HUNT, LIGHT RACE, ROBOT RUSH), on every island and every map to come. A robot plays for the goal too, so who ignores it loses | 10, 11 | levels.js `goalOf`; tower/matchGoals.js | `tests/matchGoals.test.js`, `check-lessons.mjs` |
| 14 | Darkness stays (Razvan, 2026-12-27): owners are told so and judge the play and what brings players back | - | - | - |

## Before a new map or level goes in
    node scripts/check-worlds.mjs
    npx vite-node scripts/check-lessons.mjs -- maps 11 60      (new worlds, not in the ladder yet)
    npx vite-node scripts/check-lessons.mjs -- levels 1 110    (the ladder)
    npx vitest run tests/lessons.test.js

Split the long ones into four ranges and run them at the same time.

## Not done for all maps
- Asked and not built: human opponents (10), more kinds of robot after island 1 (4, 10).
- The automatic players are not children. A child must still play this (A-409).
