## Try 1
harness:verifier · 2026-12-20 20:35 · branch claude/festive-wiles-c20464 · HEAD 7135662 · changed:  M src/config/progress.js; M src/hero/cosmetics.js; M src/scenes/LockerScene.js; M src/scenes/TowerScene.js; M src/scenes/versus/versusHeroLayer.js; M src/tower/fighterView.js; M src/tower/towerReplay.js; M src/tower/towerWorld.js; M src/ui/itemNames.js; M tests/menuLayout.test.js; M tests/towerMaps.test.js;?? harness/evidence/T-209/;

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test`: interpolation cases (alpha 0, 0.5, 1) | full suite once; then the new cases with the verbose reporter | pass | try-1-verify-test.log: `Tests 589 passed (589)`, 23 files, exit 0; try-1-verify-cases.log: 17 of 17 `draw between ticks` cases pass |
| Browser frame log at a 120 Hz schedule: camera x, one bullet x and one fighter x change every frame | real page and real Game.loop with a scripted 120 Hz clock, places read at the WebGL render; the same run on the code before | pass | try-1-verify-framelog.log: frames that repeat the last x, of 59: camera 0, fighter 0, bullet 0 (before: 30, 30, 26); replay also 0, 0, 0 |
| Frame time within 1.1 x of before | old and new page open at once, short blocks in turns, hardware GPU and software WebGL | pass, close to the limit | try-1-verify-times.log: hardware GPU, 4 runs: ratio of medians 1.075 to 1.090 (about 8.1 to 8.7 ms); software WebGL 0.980; script only 1.011; control, old against old, 1.004 |
| `npm run build` | as written | pass | try-1-verify-build.log: `built in 5.14s`, exit 0 |

Notes
- The cost on the hardware GPU is real: about 0.6 ms per frame in each of the 4 runs, and the control shows no bias. The margin to 1.1 is small.
- The single runs (one version per Chrome start) are too noisy to judge: the machine was at 100% CPU. The table uses the paired runs.
- The canvas at whole ticks is the same as before in all 6 hashes. A pause moves nothing. No page errors. The run with no `?fighters=` gives the same numbers, but that page also shows lantern creatures now. Old fighters are proved by the unit cases only.
- Screens looked at: try-1-verify-play-lit.png, try-1-verify-replay-c.png and -d.png. Fighters, shot and camera agree with the map dot (positions in try-1-verify-replay.log).
- after-replay.png and try-1-verify-replay.png show no fighters. This is a fault of the `shots` part of browser.mjs, not of the game: it puts the render call of the old match on the new one, so the picture is the first replay frame, with both fighters at their start places off screen. Use the try-1-verify-replay-*.png files.
- The suite ran with the T-209 files as they were at that moment. No check was run on a real phone or a real 120 Hz display.
