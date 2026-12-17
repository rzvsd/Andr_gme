# T-67 round 3: behaviour review

Reviewer: behaviour (did not build this WP). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree changes of `src/tower/towerWorld.js`, `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`.
No project file was edited.

Score: 4.8 / 5. Pass: yes (0 blockers, 0 majors, 2 minors).

## Since round 2

- `src/tower/fighterView.js` (10:03) and `src/tower/towerWorld.js` (10:04) did not change after round 1.
- `tests/towerMaps.test.js` changed at 10:29, after the round 2 reviews. The replay case now wraps
  `p2.view.applyReplayRow`, keeps the rows the bot's view gets, and asserts the ko rows carry a tilt above 1 rad
  (`tests/towerMaps.test.js:677-683`, `:704-710`).

| Round 2 finding | Status |
|---|---|
| m-1 pre-existing replay tilt loss, no BUGS.md entry | Open, deferred to T-69 (it owns BUGS.md). See m-1 below |
| m-2 the replay tilt assertion passes with no ko tilt | Fixed. The check reads the ko rows, not the rig, and needs a tilt above 1. A row with no tilt now fails it |
| m-3 flicker and sparks on `Math.random`, not written down | Open. See m-2 below |

## What I checked

| Check | How | Result |
|---|---|---|
| `npm test` | `npx vitest run` | pass: 23 files, 242 tests (the count includes T-68's new cases) |
| `npm run build` | `npm run build` | pass, built in 4.23 s (chunk size warning only, as before) |
| No change of behaviour, line by line | `git diff src/tower/towerWorld.js`, full read of `fighterView.js` | Same move as rounds 1 and 2. `resetArms` gets the fighter's x, y, facing after the world sets them (respawn, first replay frame), so the values match the old `resetArms(f)`. `driveKo` reads no `ko` field, so the order against `f.ko -= dt` does not matter. `replayKo` per view replaces `replay.ko[i]`, reset in `startReplay`. The 6 bot calls use `random()` in the old order; no other `Math.random` is left in `towerWorld.js` |
| Removed fields read elsewhere | grep `.alive`, `.model`, `replay.ko`, `resetArms` in `src/` | No reader of the fighter's old fields. `gallery.js`, `heroLab.js`, `options/page.js`, `lightPool.js` use their own objects. `towerWorld.js:672` `p.model` is a pickup. `TowerScene.js:542` reads `f.rig.root.visible`; `f.rig` is kept |
| Default options (the game path) | `TowerScene.js:119` passes no `makeRenderer` and no `random` | Old `WebGLRenderer` on a new canvas, `canvas = renderer.domElement` is that canvas; `random` calls `Math.random()` at call time, so a stubbed `Math.random` still applies |
| Lit and dark per map, before vs after, 844x390 | Port 5187 was already in use by another agent's vite (PID 25396, same checkout), so I did not touch it. I ran my own `npx vite --port 5197 --strictPort` (PID 20440), ran `node harness/evidence/T-67/shots.mjs http://localhost:5197/ <scratch> r3 before` against copies of the builder's `before-*.png`, then stopped PID 20440 | 0 changed pixels on all 6 pairs. 5 point lights lit and dark on every map. Replay shot taken and looked at (REPLAY, BOT SCORES, both fighters shown). Exit to the menu (dispose). 0 page errors. Log: `round-3-behaviour-shots.log` |
| Audits in `harness/research/` | The folder does not exist in this checkout | Nothing to re-run |

## Findings

### m-1 (minor) Pre-existing: the replayed knocked-out fighter does not tip over, and BUGS.md does not record it
- Where: `src/tower/fighterView.js:94` then `:98` (`applyReplayRow`); `src/hero/aliveLayer.js:108`.
- What: the row sets `rig.root.rotation.z = tilt`, then `alive.update` sets `rotation.z` to the lean on the same tick.
  The ko tilt (above 1 rad, now proven in the rows) never shows; the replayed loser stays almost upright. HEAD had the
  same order, so it is not a T-67 regression, and T-67 must not change the look. The test comment
  (`tests/towerMaps.test.js:702-703`) names it, but `project overview/BUGS.md` has no entry yet.
- Fix: T-69 (owns BUGS.md and `fighterView.js` next) logs it. A later WP applies the tilt after `alive.update` for ko
  rows and then asserts the rig's own rotation in the replay.

### m-2 (minor) Light flicker and crate sparks still use `Math.random`, and no T-67 note says so
- Where: `src/tower/lightPool.js:43`, `src/tower/mapEvents.js:274`; `harness/evidence/T-67/try-1-builder-notes.md`,
  `harness/evidence/T-67/report.md`.
- What: both are visual only, so the state log and the tests are not affected, and the task scope says "the bot uses
  it". But swarm minors must be fixed or listed as deferred with a reason, and this one has been open since round 1.
  A later pixel or light-intensity check through the seeded world would not repeat.
- Fix: one line in the T-67 notes: "Deferred: flicker and spark randomness stay on Math.random (visual only, outside
  T-67 owns); pass `random` to the pool and map events when a check needs it."

## Failure paths

| Path | Result |
|---|---|
| Failed save / network / empty data / data not loaded on entry | Not touched by this WP (no save, no fetch). `options.progress` handling is unchanged |
| Empty replay (`frames.length === 0`) | `replayStep` still returns false before any view call |
| Replay with a locker row and a ko row | Covered on 3 maps: hidden rig in the replay, ko tilt in the rows, same replay twice |
| Leaving the match (scene exit, dispose) | Browser: exit to the menu, 0 page errors. Tests: `world.dispose()` after each seeded run |
| `dispose()` called twice | Harmless: view traverse on detached nodes, `scene.remove` is a no-op |
| No `options.random` or `options.makeRenderer` (the game) | Defaults give the old behaviour; 0 changed pixels in the browser |
| Back stack | No scene or navigation code changed (`TowerScene.js` is not in the diff) |
