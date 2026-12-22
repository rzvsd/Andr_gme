# T-67 round 1: code review

Reviewer: fresh code reviewer (did not build it). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the
working tree. Scope: `src/tower/fighterView.js` (new), `src/tower/towerWorld.js` (diff), `tests/towerMaps.test.js` (diff).

Result: **pass**. 0 blockers, 0 majors, 1 minor.

## What I checked

| Check | Result |
|---|---|
| Owned files only | Pass. T-67 changed only `towerWorld.js`, `fighterView.js`, `tests/towerMaps.test.js` and its evidence folder. The other changed files (`tokens.js`, `src/hero/lantern/`, `tokens.test.js`, `versusHeroLayer.test.js`) belong to T-68. `PROGRESS.md` holds only the orchestrator's run id. |
| Hot spots untouched | Pass. `TowerScene.js` is not changed. `f.rig` stays on the fighter because `TowerScene.js:542` reads `f.rig.root.visible`. |
| New parameters have defaults | Pass. `options.random` defaults to `() => Math.random()`, called at each use as before. `options.makeRenderer` defaults to the same `WebGLRenderer` call as before. `canvas = renderer.domElement` is the same canvas object as before for a real renderer. |
| Lint zero for owned files | Not applicable. The repo has no linter (no eslint config, no lint script). Mid-file imports in the test file follow the existing style of that file (lines 82, 97 to 100). |
| No change of behaviour (line by line) | Pass. Each moved block keeps its order and values. `createFighter`: build, AliveLayer, `scene.add` in the same order. `respawn`: assign state, tilt 0, position, `resetArms` with the new x, y, facing, face deadpan, then `equip("base")`. `driveKo`: the old `rigState` was read before `f.ko -= dt`, the new one after; it does not read `ko`, so the values are the same. `drive`, `setVisible`, `replayRow` (same 9 fields), `startReplay` (ko flag reset, face deadpan) and `applyReplayRow` (world assigns x, y, facing first, then the rig) match the old code. The visibility rule stays in the world and the view applies it. |
| Bot random calls | Pass. All 6 `Math.random` calls in `randomGoal` and `botInput` use `random()` in the same order. The 2 that stay (`lightPool.js:43` flicker, `mapEvents.js:274` spark position) are visual only, so the seeded state log stays stable. |
| Dispose | Pass. `view.dispose()` frees the rig, the held weapon and the world parts, then takes them out of the scene. The scene traverse then frees the rest. The set of freed resources is the same as before; cached weapon geometry was freed twice before and still is (harmless in three.js). |
| Tests added and green | Pass. `npx vitest run tests/towerMaps.test.js`: 58 passed. `npm test`: 23 files, 227 tests passed (run by this reviewer). New cases: same log twice per map with a stub renderer and seed 7, 5 point lights every tick and after the replay, another seed gives another log. |
| Evidence lists the changed line ranges of the shared file | Pass. `try-1-builder-notes.md` lists them. |

## Findings

### 1. minor: the seeded world test never reaches a knockout or a locker
- where: `tests/towerMaps.test.js:604-631` (`runSeeded`, `scriptedInput`).
- what: I ran the same seeded worlds (seed 7, bot rank 3, the same scripted input) in a scratch probe. On all three maps
  no fighter is knocked out (`ko` ticks: 0) and no fighter enters a locker. Events seen: tower `hit` 1, warehouse and
  spire no `hit`. So the log never covers `view.driveKo`, `view.setFace("ko")`, the replay ko face, a non-zero replay
  `tilt`, or the replay `hidden` flag. These are the paths the knockout replay depends on, and the task names replay
  as the main risk. The code review shows they match the old code, and the test meets the literal check, so this is
  not a major.
- fix: add one case (or extend `runSeeded`) that forces a knockout, for example set `world.p2.hp = 1` and place the
  player in range facing the bot before a shot, then assert at least one tick with `ko > 0`, a non-zero
  `rig.root.rotation.z`, and a replay that ends with the same log twice. A locker case would cover the `hidden` row
  field the same way. T-69 owns the same test file and may take it.
