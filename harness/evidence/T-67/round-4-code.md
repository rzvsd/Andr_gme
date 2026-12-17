# T-67 round 4: code review

Reviewer: fresh code reviewer (did not build it). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree. Scope: `src/tower/fighterView.js` (new), `src/tower/towerWorld.js` (diff), `tests/towerMaps.test.js`
(diff), `harness/evidence/T-67/try-4-fixer-notes.md`. No project file was edited. The only file I wrote is this one.

Result: **pass**. 0 blockers, 0 majors, 3 minors (all deferred with a reason, or new and optional).

## Since round 3

- `src/tower/fighterView.js` (10:03), `src/tower/towerWorld.js` (10:04) and `tests/towerMaps.test.js` (10:29) did not
  change. The only new builder file is `try-4-fixer-notes.md` (19:13).
- Round 3 m-2 (Math.random in flicker and sparks not listed as deferred): closed. The fixer notes list it with a reason.
- Round 3 m-3 (stale counts in the builder notes): closed. The fixer notes give 16 new cases, 242 tests, 67 in the file.
- Round 3 m-1 and m-4: deferred to T-69 or later with a reason. I accept both reasons (see below).

## What I checked

| Check | How | Result |
|---|---|---|
| Owned files only | `git status`, `git diff --stat` | Pass. T-67 changed `towerWorld.js`, `fighterView.js` (new), `tests/towerMaps.test.js` and its evidence folder. `tokens.js`, `src/hero/lantern/`, `tokens.test.js`, `versusHeroLayer.test.js` are T-68's. `PROGRESS.md` is the orchestrator's |
| Hot spots untouched | diff | Pass. `TowerScene.js` is not changed. `f.rig` stays on the fighter (`towerWorld.js:217`) for the scene |
| New parameters have defaults | `towerWorld.js:48-53` | Pass. `random` defaults to `() => Math.random()`. `makeRenderer` defaults to the old `WebGLRenderer` on a new canvas, and `canvas = renderer.domElement` is that same canvas. The only caller (`TowerScene.js:119`) passes neither |
| Lint zero for owned files | repo root, `package.json` | Not applicable: no eslint, biome or prettier config and no lint script |
| No change of behaviour | line by line against the removed code | Pass. `respawn` runs after the world assigns x, y, facing (same order: rotation, position, arms, face). `drive` sets position then `alive.update` with the same state. `driveKo` builds its state after `f.ko -= dt`, but the state has no `ko` field, so the values match. `setWeapon` is the old `equip` body. The visibility rule stays in the world (`towerWorld.js:701`). `replayRow` has the same 9 fields. `startReplay` resets `replayKo` as the old `replay.ko` did. `applyReplayRow` keeps the call order and uses the row's x, y, facing, which the world has just assigned |
| Leftover readers | grep `.alive`, `f.model`, `replay.ko`, `resetArms` in `src/` | Pass. Other hits are in `gallery.js`, `heroLab.js`, `options/page.js` on their own objects |
| Bot random | grep `Math.random` in `src/tower/` and `src/hero/aliveLayer.js` | Pass. All 6 bot calls use `random()` in the old order. `aliveLayer.js:47` uses Math.random only for blink timing (face), not for the arms or the muzzle, so the bot's PLUMB check stays seeded. `lightPool.js:43` and `mapEvents.js:274` are visual and listed as deferred |
| Dispose | `towerWorld.js:874-883`, `fighterView.js:103-111` | Pass. The view frees the rig, worldParts and held weapon and removes them from the scene before the scene traverse, so nothing is freed twice by the world. A cached weapon geometry freed twice is a no-op in three.js |
| Tests added and green | `npx vitest run`; `npx vitest run tests/towerMaps.test.js`; `npm run build` | Pass: 23 files, 242 tests (includes T-68 cases). `towerMaps.test.js`: 67 passed. Build passed in 3.15 s (chunk size warning only, as before) |
| Test quality | read the diff | Good. A stub renderer and seed 7 run 600 ticks plus the replay twice per map; the log holds fighter state, rig position, tilt and visibility. Light count is 5 on every tick. Another seed gives another log, which proves the bot reads `options.random`. The ko and locker script checks the hidden rig, the live ko tilt, and the replay rows the bot's view gets |

## Findings

### m-1 (minor, deferred, accepted) Pre-existing replay tilt loss is not yet in BUGS.md
- Where: `src/tower/fighterView.js:94` then `:98`; `src/hero/aliveLayer.js:108`; test note at `tests/towerMaps.test.js:702-703`.
- What: `applyReplayRow` sets `rotation.z = tilt`, then `alive.update` overwrites it with the lean, so the replayed
  knocked-out fighter does not tip over. Same before T-67, so not a regression. T-67 does not own BUGS.md.
- Fix: as the fixer notes say: T-69 (owns BUGS.md and `fighterView.js` next) logs it; a later WP applies the tilt after
  `alive.update` for ko rows and asserts the rig rotation in the replay. The orchestrator should carry this into the
  T-69 brief so it is not lost.

### m-2 (minor, deferred, accepted) `f.view` shares its name with the world's camera `view`
- Where: `src/tower/towerWorld.js:56` (`const view = { w, h, px, ... }`) and `:216` (`f.view = createFighterView(...)`).
- What: no bug, but it slows reading and grep in the file T-69 edits next.
- Fix: optional rename in T-69 or later (`f.look`, or `viewBox` for the camera box). The deferral reason (avoid churn
  on lines T-69 edits) is sound.

### m-3 (minor, new, optional) Magic index for the bot's tilt in the ko test
- Where: `tests/towerMaps.test.js` `runKoScript` return: `p2Tilt: log.map((r) => r[12 + 11])`, and `r[12 + 6]` in the
  first ko case.
- What: the indexes depend on the row having exactly 12 fields per fighter. If T-69 or T-203 adds a field to `row()`,
  the test reads the wrong column and may still pass or fail for the wrong reason.
- Fix: when a later WP edits this test, build the row as an object per fighter (or name the column offsets as
  constants next to `row()`). No change needed for T-67.

## Verdict

0 blockers, 0 majors. Exit rule met for the code review. Owned files only, no hot spot touched, new options have
defaults, no linter to run, tests added and green, build green.
