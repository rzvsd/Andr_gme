## Try 1
harness:verifier · 2026-12-17 10:09 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-67 npm test (full suite) | `npm test` | pass | harness/evidence/T-67/try-1-verifier-test.log: "Test Files 23 passed (23)", "Tests 227 passed (227)", exit 0 |
| New case: stub renderer + seed, scripted 10 s input twice gives the same state log (tower, warehouse, spire) | `npx vitest run tests/towerMaps.test.js --reporter=verbose` | pass | harness/evidence/T-67/try-1-verifier-towerMaps.log: 3 "gives the same state log twice" cases pass; "Tests 58 passed (58)" |
| New case: bot uses options.random (another seed gives another log) | same run | pass | harness/evidence/T-67/try-1-verifier-towerMaps.log: "drives the bot from options.random" passes |
| New case: scene light count unchanged | same run; base count from HEAD source (one selfLight) and builder before-shots.log | pass | harness/evidence/T-67/try-1-verifier-towerMaps.log: 3 "keeps the scene light count at 5 point lights" pass; before-shots.log "pointLights": 5 |
| npm run build | `npm run build` | pass | harness/evidence/T-67/try-1-verifier-build.log: "built in 3.51s", exit 0 (chunk size warning only) |
| Browser: lit and dark per map at 844x390, before and after, same look | vite on 5187; `node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 try-1-verifier-after before` (seeded Math.random, 90 fixed steps); server stopped by PID | pass | harness/evidence/T-67/try-1-verifier-shots-console.log: changedPixels 0 on all 6 pairs vs builder before-*.png; page errors 0; shots try-1-verifier-after-*.png |
| A-63, A-64 (T-67 only makes their checks possible) | not proven by this task alone | unproven | A-63 and A-64 need T-68..T-216; this task supplies the seeded world and fighterView seam only |

Note: before-*.png were taken by the builder on the old code. The verifier did not check out the old code (not allowed in a shared checkout). The before images show real game frames, and builder before-rerun-shots.log shows the method is stable.


## Try 2
harness:verifier · 2026-12-17 10:27 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ harness/evidence/T-68/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-67 npm test (full suite) | `npm test` | pass | harness/evidence/T-67/try-2-verifier-test.log: "Test Files 23 passed (23)", "Tests 236 passed (236)", exit 0 |
| New case: stub renderer + seed, scripted 10 s (600 ticks) input twice gives the same state log (tower, warehouse, spire) | `npx vitest run tests/towerMaps.test.js --reporter=verbose` | pass | harness/evidence/T-67/try-2-verifier-towerMaps.log: 3 "gives the same state log twice for the same seed and input" pass; "Tests 67 passed (67)" |
| New case (round 1 m-1 fix): seeded knockout and locker, replayed, same log twice (3 maps) | same run | pass | try-2-verifier-towerMaps.log: 9 "seeded knockout and locker on <map>" cases pass (locker hide, KO, replay hidden rig and non-zero tilt, same log and replay twice) |
| New case: bot uses options.random | same run | pass | try-2-verifier-towerMaps.log: "drives the bot from options.random: another seed gives another log" pass |
| New case: scene light count unchanged | same run; HEAD source has one selfLight PointLight, pool adds 4 | pass | try-2-verifier-towerMaps.log: 3 "keeps the scene light count at 5 point lights (selfLight and a pool of 4)" pass |
| npm run build | `npm run build` | pass | harness/evidence/T-67/try-2-verifier-build.log: "built in 3.47s", exit 0 |
| Browser: lit and dark per map at 844x390, before and after, same look | vite on 5187 (PID stopped after); `node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 try-2-verifier-after before` | pass | harness/evidence/T-67/try-2-verifier-shots-console.log: changedPixels 0 on all 6 pairs vs before-*.png; "page errors: 0"; shots try-2-verifier-after-*.png |
| A-63, A-64 (T-67 only makes their checks possible) | not proven by this task alone | unproven | A-63 and A-64 need later tasks (T-68..T-216); this task supplies the seeded world and the fighterView seam |

Note: before-*.png were taken by the builder on the old code (try 0 era). The verifier did not check out old code (shared checkout). Since try 1 only tests/towerMaps.test.js changed (10:25); src files unchanged since 10:04.

## Try 3
harness:verifier · 2026-12-17 10:31 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ harness/evidence/T-68/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-67 npm test (full suite) | `npm test` | pass | harness/evidence/T-67/try-3-verifier-test.log: "Test Files 23 passed (23)", "Tests 236 passed (236)", exit 0 |
| New case: stub renderer + seed, scripted 10 s input twice gives the same state log (tower, warehouse, spire) | `npx vitest run tests/towerMaps.test.js --reporter=verbose` | pass | harness/evidence/T-67/try-3-verifier-towerMaps.log: 3 "gives the same state log twice for the same seed and input" pass; "Tests 67 passed (67)", exit 0 |
| New case: seeded knockout and locker, replayed, same log twice (3 maps) | same run | pass | try-3-verifier-towerMaps.log: 9 "seeded knockout and locker on <map>" cases pass |
| New case: bot uses options.random | same run | pass | try-3-verifier-towerMaps.log: "drives the bot from options.random: another seed gives another log" pass |
| New case: scene light count unchanged | same run | pass | try-3-verifier-towerMaps.log: 3 "keeps the scene light count at 5 point lights (selfLight and a pool of 4)" pass |
| npm run build | `npm run build` | pass | harness/evidence/T-67/try-3-verifier-build.log: "built in 4.00s", exit 0 |
| Browser: lit and dark per map at 844x390, before and after, same look | vite on 5187 (PID stopped after); `node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 try-3-verifier-after before` | pass | harness/evidence/T-67/try-3-verifier-shots-console.log: changedPixels 0 on all 6 pairs vs before-*.png; "page errors: 0"; shots try-3-verifier-after-*.png |
| A-63, A-64 (T-67 only makes their checks possible) | not proven by this task alone | unproven | A-63 and A-64 need later tasks (T-68..T-216); this task supplies the seeded world and the fighterView seam |

Note: before-*.png were taken by the builder on the old code. The verifier did not check out old code (shared checkout). tests/towerMaps.test.js changed at 10:29 after try 2; src/tower/fighterView.js (10:03) and src/tower/towerWorld.js (10:04) unchanged since try 1.

## Try 4
harness:verifier · 2026-12-17 19:14 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ harness/evidence/T-68/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-67 npm test (full suite) | `npm test` | pass | harness/evidence/T-67/try-4-verifier-test.log: "Test Files 23 passed (23)", "Tests 242 passed (242)", exit 0 |
| New case: stub renderer + seed, scripted 10 s input twice gives the same state log (tower, warehouse, spire) | `npx vitest run tests/towerMaps.test.js --reporter=verbose` | pass | harness/evidence/T-67/try-4-verifier-towerMaps.log: 3 "gives the same state log twice for the same seed and input" pass; "Tests 67 passed (67)", exit 0 |
| New case: seeded knockout and locker, replayed, same log twice (3 maps) | same run | pass | try-4-verifier-towerMaps.log: 9 "seeded knockout and locker on <map>" cases pass |
| New case: bot uses options.random | same run | pass | try-4-verifier-towerMaps.log: "drives the bot from options.random: another seed gives another log" pass |
| New case: scene light count unchanged | same run | pass | try-4-verifier-towerMaps.log: 3 "keeps the scene light count at 5 point lights (selfLight and a pool of 4)" pass |
| npm run build | `npm run build` | pass | harness/evidence/T-67/try-4-verifier-build.log: "built in 3.88s", exit 0 |
| Browser: lit and dark per map at 844x390, before and after, same look | vite on 5187 (PID 25396, stopped after); `node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 try-4-verifier-after before` | pass | harness/evidence/T-67/try-4-verifier-shots-console.log: changedPixels 0 on all 6 pairs vs before-*.png; "page errors: 0"; shots try-4-verifier-after-*.png |
| A-63, A-64 (T-67 only makes their checks possible) | not proven by this task alone | unproven | A-63 and A-64 need later tasks (T-68..T-216); this task supplies the seeded world and the fighterView seam |

Note: before-*.png were taken by the builder on the old code. The verifier did not check out old code (shared checkout). Round 4 had no code change (try-4-fixer-notes.md); results match try 3. Full suite count rose 236 to 242 from T-68 cases in the same checkout.

## Try 5
harness:verifier · 2026-12-17 19:20 · branch claude/festive-wiles-c20464 · HEAD 0d101ed · changed: harness/PROGRESS.md src/theme/tokens.js src/tower/towerWorld.js tests/tokens.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-67/ harness/evidence/T-68/ src/hero/lantern/ src/tower/fighterView.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-67 npm test (full suite) | `npm test` | pass | harness/evidence/T-67/try-5-verifier-test.log: "Test Files 23 passed (23)", "Tests 242 passed (242)", exit 0 |
| New case: stub renderer + seed, scripted 10 s input twice gives the same state log (tower, warehouse, spire) | `npx vitest run tests/towerMaps.test.js --reporter=verbose` | pass | harness/evidence/T-67/try-5-verifier-towerMaps.log: 3 "gives the same state log twice for the same seed and input" pass; "Tests 67 passed (67)", exit 0 |
| New case: seeded knockout and locker, replayed, same log twice (3 maps) | same run | pass | try-5-verifier-towerMaps.log: 9 "seeded knockout and locker on <map>" cases pass |
| New case: bot uses options.random | same run | pass | try-5-verifier-towerMaps.log: "drives the bot from options.random: another seed gives another log" pass |
| New case: scene light count unchanged | same run | pass | try-5-verifier-towerMaps.log: 3 "keeps the scene light count at 5 point lights (selfLight and a pool of 4)" pass |
| npm run build | `npm run build` | pass | harness/evidence/T-67/try-5-verifier-build.log: "built in 2.51s", exit 0 |
| Browser: lit and dark per map at 844x390, before and after, same look | vite on 5187 (PID 28852, stopped after); `node harness/evidence/T-67/shots.mjs http://localhost:5187/ harness/evidence/T-67 try-5-verifier-after before` | pass | harness/evidence/T-67/try-5-verifier-shots-console.log: changedPixels 0 on all 6 pairs vs before-*.png; "page errors: 0"; shots try-5-verifier-after-*.png |
| A-63, A-64 (T-67 only makes their checks possible) | not proven by this task alone | unproven | A-63 and A-64 need later tasks (T-68..T-216); this task supplies the seeded world and the fighterView seam |

Note: before-*.png were taken by the builder on the old code. The verifier did not check out old code (shared checkout). tests/towerMaps.test.js changed at 19:18 after try 4; the passing case list is the same as try 4 (67 cases). src/tower/fighterView.js (10:03) and src/tower/towerWorld.js (10:04) unchanged since try 1.
