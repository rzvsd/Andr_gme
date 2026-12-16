
## Try 1

harness:verifier · 2026-12-11 22:00 · branch claude/project-thread-rmr32w · HEAD de3cee9 · changed: harness/TASKS.md src/config/progress.js src/scenes/TowerScene.js src/tower/towerData.js src/tower/towerMaps.js src/tower/towerReplay.js src/tower/towerWorld.js tests/progress.test.js tests/towerMaps.test.js src/tower/eggs.js src/tower/lamps.js src/tower/lightPool.js src/tower/mapArms.js src/tower/mapEvents.js src/tower/mapThemes.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test with the new cases (pickup weapons in WEAPONS with finite speed/range/spread; firework crate on a floor, off ladders; lampZoneHit level/vertical/fast WHISPER/wrong floor; light pool count and priorities; normalizeProgress eggs missing/garbage/good; foundEgg twice same state; recordMatch keeps eggs) | `npx vitest run --reporter=verbose` (same suite as `npm test`) | pass | harness/evidence/T-103/try-1-test.log: `Test Files 23 passed (23)`, `Tests 178 passed (178)`; all named new cases listed as passed |
| npm run build (part of A-106) | `npm run build` | pass | harness/evidence/T-103/try-1-build.log: `built in 3.77s`, exit 0 |
| probe.js medians <= 1.25 x baseline.json (part of A-105) | probe.js loop in own Browser pane tab, 844x390, dpr 1, 7 runs (pane hidden) | pass | harness/evidence/T-103/try-1-probe.log: median of runs tower 3.2 / warehouse 2.2 / spire 4.6 ms vs limits 3.375 / 2.375 / 7.25 (1.25 x baseline mean); caveat: warehouse is 1.29x the lower baseline run (1.7) and single runs crossed the limit (tower 3.4, warehouse 2.5) |
| Scene point-light count in intro, play and replay equal | JS in own Browser pane tab: world.info().pointLights each frame, 60 intro + 300 dark play (shooting) + 60 replay frames per map | pass | harness/evidence/T-103/try-1-lights.log: every map intro [5] / play [5] / replay [5]; programs 8/8/8; console errors none |
| One dark and one lit screenshot per map at 844x390 (part of A-101) | `node <scratchpad copy of shots.mjs, try-1 names> http://localhost:5181/ harness/evidence/T-103` (headless Chrome, local) | pass | harness/evidence/T-103/try-1-{tower,warehouse,spire}-{lit,dark,dark-lamp}.png, try-1-shots.log; dark shots show only the player glow, lamp shots show a burning lamp and LIT pip |

## Try 2

harness:verifier · 2026-12-11 22:14 · branch claude/project-thread-rmr32w · HEAD de3cee9 · changed: harness/TASKS.md src/config/progress.js src/scenes/TowerScene.js src/tower/towerData.js src/tower/towerMaps.js src/tower/towerReplay.js src/tower/towerWorld.js tests/progress.test.js tests/towerMaps.test.js harness/evidence/T-103/ src/tower/eggs.js src/tower/lamps.js src/tower/lightPool.js src/tower/mapArms.js src/tower/mapEvents.js src/tower/mapThemes.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test with the new cases (pickup weapons full rows; firework crate on a floor, off ladders; lampZoneHit level/vertical/fast WHISPER/wrong floor; light pool count and priorities; normalizeProgress eggs missing/garbage/good; foundEgg twice same state; recordMatch keeps eggs) | `npx vitest run --reporter=verbose` (same suite as `npm test`) | pass | harness/evidence/T-103/try-2-test.log: `Test Files 23 passed (23)`, `Tests 178 passed (178)`; all named new cases listed as passed |
| npm run build (part of A-106) | `npm run build` | pass | harness/evidence/T-103/try-2-build.log: `built in 2.28s`, exit 0 |
| probe.js medians <= 1.25 x baseline.json (part of A-105) | probe.js fetched and eval'd in own Browser pane tab, 844x390, dpr 1, 7 runs | pass | harness/evidence/T-103/try-2-probe.log: median of runs tower 2.8 / warehouse 1.9 / spire 4.3 ms vs limits 3.375 / 2.375 / 7.25; strict vs lower baseline run 1.04 / 1.12 / 0.78; one single tower run 3.4 |
| Scene point-light count in intro, play and replay equal | JS in own Browser pane tab: world.info().pointLights each frame, 60 intro + 300 dark play + 60 replay frames per map | pass | harness/evidence/T-103/try-2-lights.log: every map intro [5] / play [5] / replay [5]; console errors none |
| One dark and one lit screenshot per map at 844x390 (part of A-101) | `node <scratchpad copy of shots.mjs, try-2 names> http://localhost:5181/ harness/evidence/T-103` (headless Chrome, local) | pass | harness/evidence/T-103/try-2-{tower,warehouse,spire}-{lit,dark,dark-lamp}.png, try-2-shots.log; dark shots show only the player glow, lamp shots show a burning lamp and LIT pip |
