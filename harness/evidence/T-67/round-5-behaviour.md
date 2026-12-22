# T-67 round 5: behaviour review

Reviewer: behaviour (did not build this WP). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree changes of `src/tower/towerWorld.js`, `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`.
No project file was edited. New files: this review and `round-5-behaviour-shots.log`.

Score: 4.8 / 5. Pass: yes (0 blockers, 0 majors, 2 minors).

## Since round 4

- `src/tower/fighterView.js` (10:03) and `src/tower/towerWorld.js` (10:04) did not change.
- `tests/towerMaps.test.js` changed at 19:18, after the round 4 reviews. The ko and locker script now logs one object
  per fighter (`x`, `y`, `hp`, `ko`, `inLocker`, `visible`, `tilt` and more) and reads the replay rows with the named
  constants `REPLAY_KO = 6` and `REPLAY_TILT = 7`. This closes round 4 code m-3 (magic column indexes). The checks
  are the same as before, only the way they read the log changed. No fixer note describes this change (see m-2).

| Round 4 finding | Status |
|---|---|
| m-1 pre-existing replay ko tilt loss, no BUGS.md entry | Still deferred to T-69 (owns `project overview/BUGS.md`, row 516). Still open in the code. See m-1 |
| (code m-2) `f.view` and the camera box `view` share a name | Deferred to T-69 or later. Not a behaviour issue |
| (code m-3) magic index for the bot's tilt in the ko test | Closed by the 19:18 test change |

## What I checked

| Check | How | Result |
|---|---|---|
| `npm test` | `npx vitest run` | pass: 23 files, 242 tests (the count includes T-68's cases) |
| T-67 test file | `npx vitest run tests/towerMaps.test.js` | pass: 67 tests (16 are T-67 cases: 2 x 3 seeded, 3 x 3 ko and locker, 1 seed option) |
| `npm run build` | `npm run build` | pass, built in 5.34 s (chunk size warning only, as before) |
| No change of behaviour | Full read of `fighterView.js` and `git diff src/tower/towerWorld.js` | Same move as in round 4. `respawn` runs after the world sets x, y, facing. `driveKo` builds its rig state after `f.ko -= dt`, but the state has no `ko` field, so the values match. `applyReplayRow` keeps the old call order and the row's x, y, facing equal what the world just assigned. The visibility rule stays in the world (`towerWorld.js:701`). All 6 bot calls use `random()` in the old order |
| Test still proves the same things | Read the new test diff | Yes. Locker: `p1.inLocker && !p1.visible`. Ko: `p2.ko > 0` and live tilt above 1. Replay: a hidden rig frame and a ko row with tilt above 1 in the bot's rows. Two runs give the same log and replay |
| Default path (the game) | `towerWorld.js:48-53`, caller `TowerScene.js:119` | The game passes no `makeRenderer` and no `random`, so it gets the old `WebGLRenderer` on a new canvas and `Math.random` |
| Lit and dark per map, before vs after, 844x390 | Port 5187 was free. I started `npx vite --port 5187 --strictPort` (PID 6376), ran `node harness/evidence/T-67/shots.mjs http://localhost:5187/ <scratch> r5 before` against copies of the builder's `before-*.png`, then stopped PID 6376. Port 5187 has no listener after | 0 changed pixels on all 6 pairs. 5 point lights lit and dark on every map. Replay shot looked at: REPLAY, BOT SCORES, both fighters shown, SKIP present. Exit to the menu (dispose) worked. 0 page errors. Log: `round-5-behaviour-shots.log` |
| Audits in `harness/research/` | The folder does not exist in this checkout | Nothing to re-run |

## Findings

### m-1 (minor) Pre-existing: the replayed knocked-out fighter does not tip over (deferred to T-69)
- Where: `src/tower/fighterView.js:94` then `:98` (`applyReplayRow`); `src/hero/aliveLayer.js:108`.
- What: the row sets `rig.root.rotation.z = tilt`, then `alive.update` sets `rotation.z` to the lean on the same
  tick, so the replayed loser stays almost upright. HEAD had the same order, so this is not a T-67 regression, and
  T-67 must not change the look. The deferral and its reason are in `try-4-fixer-notes.md` and in the test comment.
  `project overview/BUGS.md` has no entry yet.
- Fix: the orchestrator puts this bug in the T-69 brief. T-69 logs it in BUGS.md. A later WP applies the tilt after
  `alive.update` for ko rows and asserts the rig's own rotation in the replay.

### m-2 (minor, new) The 19:18 test change has no fixer note
- Where: `tests/towerMaps.test.js` `runKoScript` (`row()` now returns one object per fighter; `REPLAY_KO`,
  `REPLAY_TILT`); `harness/evidence/T-67/` has no try-5 note.
- What: the test file changed after the round 4 reviews, but no evidence file says what changed or why. The change is
  safe (I re-ran it: 67 pass, same checks), but a reader of the evidence cannot trace it to round 4 code m-3.
- Fix: a one-line fixer note (for example `try-5-fixer-notes.md`): "Round 4 code m-3 fixed: the ko script logs one
  object per fighter and reads replay rows by named index. No code change." No code change is needed.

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
