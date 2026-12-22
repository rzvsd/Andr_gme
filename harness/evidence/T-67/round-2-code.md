# T-67 round 2: code review

Reviewer: fresh code reviewer (did not build it). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree. Scope: `src/tower/fighterView.js` (new), `src/tower/towerWorld.js` (diff), `tests/towerMaps.test.js`
(diff). No project file was edited.

Result: **pass**. 0 blockers, 0 majors, 2 minors.

## What I checked

| Check | Result |
|---|---|
| Owned files only | Pass. T-67 changed `towerWorld.js`, `fighterView.js`, `tests/towerMaps.test.js` and its evidence folder. `tokens.js`, `src/hero/lantern/`, `tokens.test.js` and `versusHeroLayer.test.js` belong to T-68. |
| Hot spots untouched | Pass. `TowerScene.js` is not changed. `f.rig` stays on the fighter (`towerWorld.js:217`) because `TowerScene.js:542` reads `f.rig.root.visible`. grep finds no reader left of `f.alive`, `f.model` or `replay.ko`. |
| New parameters have defaults | Pass. `options.random` defaults to `() => Math.random()` (`towerWorld.js:48`). `options.makeRenderer` defaults to the old `WebGLRenderer` call on a new canvas; `canvas = renderer.domElement` is that same canvas. The only caller (`TowerScene.js:119`) passes neither. |
| Lint zero for owned files | Not applicable. The repo has no linter (no eslint, no lint script). Round 1 m-3 is fixed: the three new imports are now at the top of the test file (lines 6-8). |
| No change of behaviour | Pass, line by line. Build, drive, `driveKo` (the state it reads has no `ko` field, so computing it after `f.ko -= dt` gives the same values), `setWeapon` (old `equip` body, `f.model` renamed `held`), respawn order, visibility rule kept in the world, replay row (same 9 fields), `startReplay`, `applyReplayRow` (world assigns x, y, facing first, then the rig, same call order) and the muzzle call all match the old code. `buildWeapon` is a hoisted function declaration (`towerWorld.js:156`), so passing it at fighter build time is safe. |
| Bot random calls | Pass. All 6 bot calls use `random()` in the old order. The two left on `Math.random` (`lightPool.js:43`, `mapEvents.js:274`) are visual only and do not reach the state log. |
| Dispose | Pass. `view.dispose()` frees the rig, the held weapon and the world parts and takes them out of the scene; the scene traverse then frees the rest. Same set of freed resources as before. |
| Tests added and green | Pass. Run by this reviewer: `npx vitest run`: 23 files, 236 tests passed. `npx vitest run tests/towerMaps.test.js`: 67 passed. New cases: same state log twice per map (seed 7, stub renderer, 600 ticks plus replay), 5 point lights every tick, another seed gives another log, and (new in round 2, round 1 m-1 fix) a scripted locker and knockout per map with a replay, checked twice. Index math in `runKoScript` is correct (12 values per fighter; `r[12 + 6]` is p2 `ko`, `r[12 + 11]` is p2 tilt; replay `r[3]` is p2 tilt). |

## Findings

### 1. minor: the replay tilt check proves little, and the pre-existing tilt loss is not recorded
- where: `tests/towerMaps.test.js:696-701`; root cause `src/hero/aliveLayer.js:108` with `src/tower/fighterView.js:94-98`.
- what: `applyReplayRow` sets `rig.root.rotation.z = tilt`, then `alive.update` sets `rotation.z = this.lean` on the same
  tick. So the recorded knockout tilt (above 1 rad in the live log) never shows in the replay; the replayed fighter does
  not tip over. This was the same before T-67, so it is not this WP's bug. But the test only asserts the replayed
  tilt is above 0, which any body lean passes, so the tilt column of the replay row is not really covered. The test
  comment names the cause, but no bug entry exists in `project overview/BUGS.md`.
- fix: no code change in T-67 (behaviour must not change). Record the bug in BUGS.md in T-69, which owns BUGS.md and
  `fighterView.js` next. When a later WP fixes it (apply the tilt after `alive.update`), tighten this assertion to the
  recorded tilt.

### 2. minor: round 1 minor m-2 is neither fixed nor listed as deferred
- where: `harness/evidence/T-67/try-1-builder-notes.md`; code at `src/tower/lightPool.js:43`, `src/tower/mapEvents.js:274`.
- what: swarm.md section 5 says minors are fixed or listed as deferred with a reason. The builder notes do not mention
  that light flicker and crate sparks still use `Math.random`, so the seeded world repeats the rules but not the light
  intensities or spark positions. A later pixel or light-intensity check through the seeded world would not repeat.
- fix: add one line to the T-67 notes or report: "Deferred: flicker and spark randomness stay on Math.random (visual
  only, outside T-67 owns); pass `random` into the pool and map events when a check needs it."
