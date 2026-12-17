# T-67 round 4: behaviour review

Reviewer: behaviour (did not build this WP). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree changes of `src/tower/towerWorld.js`, `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`.
No project file was edited. New files: this review and `round-4-behaviour-shots.log`.

Score: 4.8 / 5. Pass: yes (0 blockers, 0 majors, 1 minor).

## Since round 3

- `src/tower/fighterView.js` (10:03), `src/tower/towerWorld.js` (10:04) and `tests/towerMaps.test.js` (10:29) did not
  change. The only new builder file is `try-4-fixer-notes.md` (19:13).
- The fixer notes now give the current test counts (16 new T-67 cases, 242 tests in all, 67 in `towerMaps.test.js`)
  and list each open minor as deferred, with a reason and an owner.

| Round 3 finding | Status |
|---|---|
| m-1 pre-existing replay ko tilt loss, no BUGS.md entry | Deferred to T-69 with a reason (T-69 owns BUGS.md and `fighterView.js` next). Still open in the code. See m-1 below |
| m-2 flicker and sparks on `Math.random`, not written down | Closed. `try-4-fixer-notes.md` lists it as deferred: visual only, files outside T-67 owns |
| (code m-3) stale counts in the builder notes | Closed by `try-4-fixer-notes.md` |
| (code m-4) `f.view` and the camera box `view` share a name | Deferred to T-69 or later with a reason. Not a behaviour issue |

## What I checked

| Check | How | Result |
|---|---|---|
| `npm test` | `npx vitest run` | pass: 23 files, 242 tests (the count includes T-68's cases) |
| T-67 test file | `npx vitest run tests/towerMaps.test.js` | pass: 67 tests |
| `npm run build` | `npm run build` | pass, built in 2.48 s (chunk size warning only, as before) |
| No change of behaviour | Full read of `fighterView.js` and `git diff src/tower/towerWorld.js` | Same move as in round 3. `respawn` runs after the world sets x, y, facing. `driveKo` builds its rig state after `f.ko -= dt`, but the state has no `ko` field, so the values match. `applyReplayRow` keeps the old call order. The visibility rule stays in the world. All 6 bot calls use `random()` in the old order |
| Removed fields read elsewhere | grep `.alive`, `f.model`, `replay.ko`, `createTowerWorld` in `src/` | No reader of the fighter's old fields. `gallery.js`, `heroLab.js`, `options/page.js`, `lightPool.js` use their own objects. The only caller of `createTowerWorld` is `TowerScene.js:119`, with no `makeRenderer` and no `random`, so the game takes the old path. `f.rig` is kept for `TowerScene.js:542` |
| Dispose order | `towerWorld.js:874-883`, `fighterView.js:103-111` | The view frees the rig, world parts and held weapon and takes them out of the scene first, so the scene traverse does not reach them a second time. The rest is freed as before |
| Lit and dark per map, before vs after, 844x390 | Port 5187 was free. I started `npx vite --port 5187 --strictPort` (PID 3796), ran `node harness/evidence/T-67/shots.mjs http://localhost:5187/ <scratch> r4 before` against copies of the builder's `before-*.png`, then stopped PID 3796 and its child | 0 changed pixels on all 6 pairs. 5 point lights lit and dark on every map. Replay shot looked at: REPLAY, BOT SCORES, both fighters shown, SKIP button present. Exit to the menu (dispose) worked. 0 page errors. Log: `round-4-behaviour-shots.log` |
| Audits in `harness/research/` | The folder does not exist in this checkout | Nothing to re-run |

## Findings

### m-1 (minor) Pre-existing: the replayed knocked-out fighter does not tip over (deferred to T-69)
- Where: `src/tower/fighterView.js:94` then `:98` (`applyReplayRow`); `src/hero/aliveLayer.js:108`.
- What: the row sets `rig.root.rotation.z = tilt`, then `alive.update` sets `rotation.z` to the lean on the same
  tick. The ko tilt (above 1 rad in the rows, proven by the test) does not show, so the replayed loser stays almost
  upright. HEAD had the same order, so this is not a T-67 regression, and T-67 must not change the look. The deferral
  is now written down with a reason in `try-4-fixer-notes.md`. `project overview/BUGS.md` has no entry yet.
- Fix: T-69 (owns BUGS.md and `fighterView.js` next) logs it. A later WP applies the tilt after `alive.update` for ko
  rows and then asserts the rig's own rotation in the replay.

## Failure paths

| Path | Result |
|---|---|
| Failed save, failed network call, empty data, data not loaded on entry | Not touched by this WP (no save, no fetch). `options.progress` handling is unchanged |
| Empty replay (`frames.length === 0`) | `replayStep` still returns false before any view call |
| Replay with a locker row and a ko row | Covered on 3 maps by the tests: hidden rig in the replay, ko tilt in the rows, same replay twice |
| Leaving the match (scene exit, dispose) | Browser: exit to the menu, 0 page errors. Tests: `world.dispose()` after each seeded run |
| `dispose()` called twice | Harmless: the view traverses detached nodes, `scene.remove` is a no-op |
| No `options.random` or `options.makeRenderer` (the game) | Defaults give the old behaviour; 0 changed pixels in the browser |
| Back stack | No scene or navigation code changed (`TowerScene.js` is not in the diff) |
