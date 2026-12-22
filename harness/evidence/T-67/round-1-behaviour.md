# T-67 round 1: behaviour review

Reviewer: behaviour (did not build this WP). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus
the working tree changes of `src/tower/towerWorld.js`, `src/tower/fighterView.js` (new), `tests/towerMaps.test.js`.
No project file was edited.

Score: 4.7 / 5. Pass: yes (0 blockers, 0 majors, 3 minors).

## What I checked

| Check | How | Result |
|---|---|---|
| `npm test` | `npx vitest run` | pass: 23 files, 227 tests |
| `npm run build` | `npm run build` | pass (chunk size warning only, as before) |
| Line by line move | Read the full `git diff src/tower/towerWorld.js` against `fighterView.js` | Same calls in the same order on every path (see below) |
| Lit and dark per map, before vs after, 844x390 | `node harness/evidence/T-67/shots.mjs` against the vite server already on port 5187 (this checkout, started by another agent; I did not stop it), output to my scratch folder, compared with the builder's `before-*.png` | 0 changed pixels on all 6 pairs; replay shot draws both fighters; 0 page errors |
| Scene exit (back stack) | Same script: replay, then `switchScene("menu")`, which disposes the world | 0 page errors |
| Removed fields still read elsewhere | grep for `.alive`, `.model`, `resetArms`, `replay.ko`, `buildCharacter`, `AliveLayer` in `src/` and `tests/` | No reader left. `TowerScene.js:542` reads `f.rig.root.visible`; `f.rig` is kept |
| Which paths the seeded test reaches | Scratch Node script, same seed 7, same scripted input, per map | Shots, hits, jumps, pickups and weapon swaps (trap, punch, wide), lamps, surprises, eggs. No knockout, no locker (see m-1) |
| Audits in `harness/research/` | The folder does not exist in this checkout | Nothing to re-run |

### Path by path
- Build: `buildCharacter`, `AliveLayer`, `scene.add(root, ...worldParts)` moved as is (`fighterView.js:11-13`).
- Drive: position then `alive.update` with the same 0.45 scale state (`fighterView.js:63-66`). The KO step computes
  the state after `f.ko -= dt`; the state has no `ko` field, so the values are the same as before (`fighterView.js:69-74`).
- Weapon: `setWeapon` is the old `equip` body with `f.model` renamed `held` (`fighterView.js:41-52`).
- Respawn: tilt 0, position, arms reset, deadpan face, then `equip(f, "base")`, same order (`towerWorld.js:335-336`).
- Visibility: the rule stays in the world (`towerWorld.js:701`); the view only applies it to root and world parts.
- Bot muzzle: `f.view.muzzle` is the same `alive.muzzleWorld` call (`towerWorld.js:412`).
- Replay: row layout unchanged; `replay.ko[i]` became one `replayKo` per view, reset in `startReplay` as before.
- Dispose: the view frees its rig and takes it out of the scene first, then the scene traverse frees the rest. Every
  resource freed before is still freed; shared weapon cache entries were already freed twice before (scene traverse
  and `cache.values()`), so nothing new. A second `world.dispose()` call stays harmless.
- `random`: the default `() => Math.random()` keeps the old per-call behaviour. All 6 bot calls use it.
- `makeRenderer`: the default makes the same `WebGLRenderer` on a new canvas; `canvas = renderer.domElement` is that
  canvas, so `TowerScene.js:468` draws the same element.

## Findings

### m-1 (minor) The seeded determinism test never reaches a knockout or a locker
- Where: `tests/towerMaps.test.js:589-631` (`scriptedInput`, `runSeeded`).
- What: with seed 7 and the scripted input, no fighter is knocked out and no fighter enters a locker on any map
  (scratch run: `koTicks 0`, `lockerTicks 0` on tower, warehouse and spire). So `driveKo`, `setFace("ko")`, the KO
  face in `applyReplayRow`, the tilt column of the replay row, and the hidden (locker) replay row are not in the state
  log. The pixel check (90 steps from the round start) does not reach them either. Today they are correct by code
  reading, but T-69 and later WPs edit `fighterView.js` and will lean on this test as the safety net.
- Fix: in the same test file, add one scripted run that forces these paths, for example set `world.p2.hp = 1` and
  aim a shot at the bot, or put the player in a locker (`world.lockers[0]`), and assert the log has `f.ko > 0` ticks
  and a non zero `rotation.z`, then the same twice-equal check.

### m-2 (minor) Light flicker and crate sparks still use `Math.random`, so the "seeded world" is seeded for rules only
- Where: `src/tower/lightPool.js:43`, `src/tower/mapEvents.js:274`.
- What: the task scope is "the bot uses it", and both calls are visual only (light intensity, spark x), so the state
  log is not affected and this WP is correct. But a later pixel or light-intensity check through the seeded world
  would not repeat. This is not written down anywhere.
- Fix: no code change in this WP. Note it in the T-67 report (or let a later WP pass `random` into the pool and map
  events when a check needs it).

### m-3 (minor) Imports in the middle of the test file
- Where: `tests/towerMaps.test.js:575-577`.
- What: three `import` lines sit after the existing `describe` blocks. ES modules hoist them, so it runs, but the rest
  of the file keeps imports at the top.
- Fix: move the three imports to the top of the file with the others.

## Failure paths

| Path | Result |
|---|---|
| Failed save / network / empty data / data not loaded on entry | Not touched by this WP (no save, no fetch). `options.progress` handling is unchanged |
| Empty replay (`frames.length === 0`) | `replayStep` still returns false before any view call |
| Leaving the match (scene exit, dispose) | Works, 0 page errors; view dispose then scene traverse, no new double free |
| `dispose()` called twice | Harmless: view traverse on detached nodes, `scene.remove` is a no-op |
| Test stub renderer | Has every call the world makes (`compile`, `render`, `setSize`, `setPixelRatio`, `info`, `dispose`, `forceContextLoss`) |
