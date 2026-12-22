# T-67 round 2: behaviour review

Reviewer: behaviour (did not build this WP). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree changes of `src/tower/towerWorld.js`, `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`.
No project file was edited.

Score: 4.8 / 5. Pass: yes (0 blockers, 0 majors, 3 minors).

## Round 1 findings, now

| Round 1 | Status |
|---|---|
| m-1 the seeded test never reaches a knockout or a locker | Fixed. `runKoScript` (`tests/towerMaps.test.js:646-708`) hides the player in `lockers[0]`, steps out, and shoots the bot at 1 hp to a knockout, on all 3 maps. It asserts the locker and ko events, a hidden rig, ko ticks, a tilt above 1, a hidden replay row, and the same log and replay twice |
| m-2 flicker and spark still use `Math.random` (not written down) | Open, see m-3 below |
| m-3 imports in the middle of the test file | Fixed. The 3 imports are at the top (`tests/towerMaps.test.js:6-8`) |

## What I checked

| Check | How | Result |
|---|---|---|
| `npm test` | `npx vitest run` | pass: 23 files, 236 tests |
| `npm run build` | `npm run build` | pass (chunk size warning only, as before) |
| Source unchanged since round 1 | `git diff src/tower/towerWorld.js`, full read of `fighterView.js` | Same move as round 1. Each path keeps its calls and order (build, drive, ko drive, weapon, respawn, visibility, muzzle, replay row, replay apply, dispose). The 6 bot `random()` calls keep their order |
| Removed fields still read elsewhere | grep `.alive`, `.model`, `resetArms`, `replay.ko`, `.rig.` in `src/` | No reader left. `TowerScene.js:542` reads `f.rig.root.visible`; `f.rig` is kept (`towerWorld.js:217`) |
| Lit and dark per map, before vs after, 844x390 | I started `npx vite --port 5187 --strictPort` (PID 6052), ran `node harness/evidence/T-67/shots.mjs` into my scratch folder against copies of the builder's `before-*.png`, then stopped PID 6052 | 0 changed pixels on all 6 pairs. 5 point lights lit and dark on every map. Replay shot taken. Exit to the menu (dispose). 0 page errors. Log: `round-2-behaviour-shots.log` |
| Audits in `harness/research/` | The folder does not exist in this checkout | Nothing to re-run |

## Findings

### m-1 (minor) Pre-existing: the replayed knocked-out fighter does not tip over, and no bug entry records it
- Where: `src/tower/fighterView.js:94-98` (`applyReplayRow`), `src/hero/aliveLayer.js:108`.
- What: the row sets `rig.root.rotation.z = tilt`, then `alive.update` sets `rotation.z = this.lean`. So the recorded
  ko tilt (above 1 rad, the test proves it) is lost, and the replay shows the loser almost upright. HEAD had the same
  order (`git show HEAD:src/tower/towerWorld.js`, line 773 then the `alive.update` call), so this is not a regression
  of T-67. The builder found it and wrote it in a test comment (`tests/towerMaps.test.js:696-697`), but
  `project overview/BUGS.md` has no entry for it. A player sees it in every knockout replay.
- Fix: log it in `project overview/BUGS.md` (T-69 owns that file), then fix it in a later WP: apply `tilt` after
  `alive.update` (or pass the tilt into the update) for ko rows. That is a change of look, so it does not belong in
  T-67.

### m-2 (minor) The replay tilt assertion would pass with no ko tilt at all
- Where: `tests/towerMaps.test.js:698-701` ("replays the locker and the knockout").
- What: it asserts `max |rotation.z| > 0` in the replay. Any running lean gives a non-zero value, so this check
  passes with or without the ko tilt. It pins today's behaviour (see m-1) but does not guard the ko path. The
  "same log and replay twice" case does guard the move itself, so this is minor.
- Fix: when m-1 is fixed, change the check to the recorded tilt (for example `> 1` on the bot's ko frames). Until
  then, the comment is honest; leave it.

### m-3 (minor) Light flicker and crate sparks still use `Math.random`, and the report does not say so
- Where: `src/tower/lightPool.js:43`, `src/tower/mapEvents.js:274`; `harness/evidence/T-67/report.md`.
- What: same as round 1 m-2. Both are visual only, so the state log and the tests are not affected, and the task
  scope says "the bot uses it". A later pixel or light-intensity check through the seeded world would not repeat.
- Fix: one line in the T-67 report or notes, or a later WP passes `random` to the pool and the map events when it
  needs it.

## Failure paths

| Path | Result |
|---|---|
| Failed save / network / empty data / data not loaded on entry | Not touched by this WP (no save, no fetch). `options.progress` handling is unchanged |
| Empty replay (`frames.length === 0`) | `replayStep` still returns false before any view call |
| Replay with a locker row and a ko row | Covered now by the new test on 3 maps: hidden rig in replay, same replay twice |
| Leaving the match (scene exit, dispose) | Browser: exit to the menu, 0 page errors. Tests: `world.dispose()` after each seeded run |
| `dispose()` called twice | Harmless: view traverse on detached nodes, `scene.remove` is a no-op |
| No `options.random` or `options.makeRenderer` (the game) | Defaults give the old `Math.random()` per call and the same `WebGLRenderer`; 0 changed pixels in the browser |
