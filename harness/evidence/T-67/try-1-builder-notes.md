# T-67 builder notes, try 1 (2026-12-17)

Fighter code moved to `src/tower/fighterView.js`. Branch claude/festive-wiles-c20464. `origin/main_2` is already an
ancestor of HEAD, so no merge was needed.

## What changed
- `src/tower/fighterView.js` (new): `createFighterView(scene, def, buildWeapon)`. It builds the rig (buildCharacter
  and AliveLayer) and drives it (`drive`, `driveKo`). It forwards the rig events (`onShoot`, `onHit`, `onJump`,
  `onLand`, `setFace`, `muzzle`) and holds the weapon model (`setWeapon`). It resets the rig (`respawn`), shows or
  hides it (`setVisible`), writes and applies replay rows (`replayRow`, `startReplay`, `applyReplayRow`) and frees it
  (`dispose`).
- `src/tower/towerWorld.js` (shared file, small edit): it calls the view in place of the inline rig code. There are
  two new options. `makeRenderer` defaults to the same WebGLRenderer as before. `random` defaults to `Math.random()`
  at each call, as before; the bot uses it. The rule of who is visible stays in the world; the view only applies it.
- `tests/towerMaps.test.js`: 7 new cases. Per map, a seeded world gives the same log twice and keeps 5 point lights
  every tick. Another seed gives another log.

Changed line ranges in `towerWorld.js` (new numbering): 1, 13, 20-22, 48-53, 214-221, 288-289, 316, 323, 335,
383-388, 412, 433, 450, 497-500, 556, 571, 587, 701, 711, 725, 735-737, 744-747, 875.

## Checks
| Check | Result | Proof |
|---|---|---|
| Baseline (code as it was) | red: no seeded world case, no `makeRenderer` or `random`, no `fighterView.js` | try-0-baseline.log |
| `npm test` | pass: 23 files, 213 tests (206 before, 7 new) | try-1-checks.log |
| Seeded world: 10 s scripted input twice gives the same state log | pass on tower, warehouse and spire. The log holds both fighters' state, rig position, tilt and visibility per tick, then every replay frame | towerMaps.test.js "seeded world on ..." |
| Scene light count unchanged | pass: 5 point lights every tick. The browser measured the same 5 before the change | test, before-shots.log `pointLights: 5` |
| Bot uses `options.random` | pass. Mutation check: with the bot back on `Math.random`, the seed case and the tower log case fail | run by hand, not saved |
| `npm run build` | pass | try-1-checks.log |
| Lit and dark per map at 844x390, before and after | pass: 0 changed pixels on all 6 pairs. Math.random has a fixed seed, each view runs 90 fixed steps, the game loop is stopped | before-*.png, after-*.png, after-shots.log |
| The screenshot method is stable | pass: two runs on the old code, 0 changed pixels | before-rerun-shots.log |
| Replay and scene exit in the browser | pass: the replay draws both fighters; leaving to the menu disposes the world; 0 page errors | after-spire-replay.png, after-shots.log |
| Lint | this repo has no linter (no eslint config or script) | package.json |

Screenshot command (with `npx vite --port 5187 --strictPort` running):
`node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 after before`

## Notes
- `f.model` (the held weapon model) now lives in the view. Nothing outside the world read it.
- `f.alive` is gone from the fighter object. `f.rig` stays, because `TowerScene.js:542` reads `f.rig.root.visible`.
- `world.dispose()` calls each view's `dispose()` first. It frees the rig and takes it out of the scene. The scene
  traverse then frees the rest, as before.
- This worktree had no `node_modules`, so the builder ran `npm ci` (the install command in AGENTS.md).
