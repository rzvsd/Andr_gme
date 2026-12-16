# T-108 Integration, sounds, tips, measures, panel: report

## Try 1
2026-12-17 · branch claude/project-thread-rmr32w · commit 51e2756 (on wave 1 e3b88a4)
Changed: `src/tower/towerWorld.js`, `src/scenes/TowerScene.js`, `src/audio/synthAudio.js`, `src/audio/AudioManager.js`,
`tests/towerMaps.test.js`, plus two small edits outside the owned list: `src/tower/mapEvents.js` (reduceFlashing paths)
and `src/config/progress.js` (twist label NO LAMPS -> SHORT LAMPS, the menu handoff).

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (A-106) | `npx vitest run` | pass | try-1-test.log: 23 files, 205 tests (12 new: 6 surprise, 6 secret cases from the T-106 and T-107 handoffs) |
| `npm run build` (A-106) | `npm run build` | pass | try-1-build.log, chunk-size warning only |
| A-101 dark rule, per map | `dark.js` in the Browser pane, 844x390 | pass | try-1-dark.log: old build b1386fd 1.3..3.2 % (fails), new build 0 % (passes) |
| A-105 frame time | T-103 `probe.js`, 5 runs | pass | try-1-probe.log: tower 2.3, warehouse 1.8, spire 2.2 ms vs limits 3.375 / 2.375 / 7.25 |
| Lit and dark screenshots per map | T-104 `shots.mjs` (headless Chrome) | pass | try-1-*-lit.png, try-1-*-dark.png, try-1-lit-side-by-side.png; try-1-theme-check.log ALL PASS |
| Bot fires the map weapon, per map | console script, Browser pane | pass | try-1-bot.log: BOUNCER, PUNCH, PLUMB (rank 3, two floors up, hit); rank 1 does not use PLUMB vertically |
| Tips, left-handed, sounds, smoke play | console checks, Browser pane | pass | try-1-runtime.log |

Not covered: `reduceFlashing` and `leftHanded` have no switch on this branch (its `settings.js` drops unknown keys);
they were checked by calling the code paths, and they light up after the merge with the Home/Settings branch.
No phone run.

Correction to the line above: `leftHanded` was checked by calling `setControls(true)` and tapping; `reduceFlashing` by
building a DEPOT world with it on and off and starting the fireworks (try-1-runtime.log, last entry).

## Try 2
2026-12-17 · fixes from `round-1-code.md` (1, 2, 3) in `towerWorld.js` and `TowerScene.js`.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npx vitest run` | pass | try-2-test.log: 205 tests |
| `npm run build` | `npm run build` | pass | try-2-build.log |
| Bot PLUMB at rank 3, rival two floors down and 1..7 units off the column | console script, Browser pane, 6 start spots | pass | 6/6 hit, first hit after 0.82..1.77 s (try-2-plumb.log) |
