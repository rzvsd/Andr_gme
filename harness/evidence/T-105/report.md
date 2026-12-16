## Try 1
harness:verifier · 2026-12-13 13:10 · branch claude/project-thread-rmr32w · HEAD f7b484c · changed: src/tower/mapArms.js src/tower/mapThemes.js tests/towerMaps.test.js 
(T-105 owns src/tower/mapArms.js and tests/towerMaps.test.js; src/tower/mapThemes.js is T-104 in progress, not judged.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-102 / `npm test` (full suite) | `npm test` | pass | harness/evidence/T-105/try-1-verifier-test.log: `Test Files 23 passed (23)`, `Tests 188 passed (188)`, exit 0 |
| bounce flips vx and pushes out of the crate; owner never hit; pierce passes one crate and stops at the next; vertical bolt hits within 0.75 and not at 1; bolt range 12.5 along its path | `npx vitest run tests/towerMaps.test.js -t "map weapon rules" --reporter verbose` | pass | harness/evidence/T-105/try-1-verifier-weapons.log: 10 named cases, `Tests 10 passed \| 27 skipped (37)`, exit 0 |
| `npm run build` | `npm run build` | pass | harness/evidence/T-105/try-1-verifier-build.log: `built in 3.17s`, exit 0 (chunk size warning only) |
| A-102 / browser screenshot of each weapon fired | own headless Chrome over CDP (Node script in scratchpad), dev server http://localhost:5181/, 844x390; scene.update frozen, world.step driven by script, bot held with shots 0; player takes the map pickup, rig settles 90 frames, then fires once | pass | try-1-verifier-browser-5.log + try-1-verifier-bouncer-3.png, try-1-verifier-punch-3.png, try-1-verifier-plumb-3.png. TOWER BOUNCER: events shot, bounce, hit; hp [3,3] -> [3,2] (owner not hit). DEPOT PUNCH: one pierce at crate -22, then hit on rival at -17; hp -> [3,2]. SPIRE PLUMB: up and down lime bolts and floor spark; rival on the floor below hit, 1 HP per shot. |

Notes: try-1-verifier-browser.log to -4.log and the -1/-2 PNGs are earlier runs of the verifier script with setup errors (switch before the menu loaded; teleport fired before the hero rig chain settled, so the muzzle sat 6.5 above the feet). They are harness artifacts, not game faults; -5 is the valid run. Event lists in -5 repeat because the event wrapper was added once per map in one page.

## Try 2
harness:verifier · 2026-12-13 13:25 · branch claude/project-thread-rmr32w · HEAD f7b484c · changed: src/tower/mapArms.js src/tower/mapThemes.js tests/towerMaps.test.js harness/evidence/T-104/ harness/evidence/T-105/ 
(T-105 owns src/tower/mapArms.js and tests/towerMaps.test.js; src/tower/mapThemes.js is T-104 in progress, not judged.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-102 / `npm test` (full suite) | `npm test` | pass | harness/evidence/T-105/try-2-verifier-test.log: `Test Files 23 passed (23)`, `Tests 189 passed (189)`, exit 0 |
| bounce flips vx and pushes out of the crate; owner never hit; pierce passes one crate and stops at the next; vertical bolt hits within 0.75 and not at 1; bolt range 12.5 along its path | `npx vitest run tests/towerMaps.test.js -t "map weapon rules" --reporter verbose` | pass | harness/evidence/T-105/try-2-verifier-weapons.log: 11 named cases, `Tests 11 passed \| 27 skipped (38)`, exit 0 |
| `npm run build` | `npm run build` | pass | harness/evidence/T-105/try-2-verifier-build.log: `built in 3.39s`, exit 0 (chunk size warning only) |
| A-102 / browser screenshot of each weapon fired | own headless Chrome over CDP (Node script in scratchpad, same as try 1), dev server http://localhost:5181/, 844x390; scene.update frozen, world.step driven by script, bot held with shots 0; player takes the map pickup, settles 90 frames, fires once | pass | try-2-verifier-browser.log + try-2-verifier-bouncer.png, try-2-verifier-punch.png, try-2-verifier-plumb.png. TOWER BOUNCER: shot, bounce, hit; hp [3,3] -> [3,2] (owner not hit). DEPOT PUNCH: pierce, then hit on rival at -17; hp -> [3,2]. SPIRE PLUMB: lime up and down bolts and floor spark visible; rival on the floor below hit; hp -> [3,2], 1 HP per shot. |

Notes: repeated event names in the PUNCH and PLUMB log lines come from the script wrapping onWorldEvent once per map in one page (harness artifact); HP changes by exactly 1 in each case.

## Try 3
harness:verifier · 2026-12-13 14:09 · branch claude/project-thread-rmr32w · HEAD f7b484c · changed: src/tower/eggs.js src/tower/mapArms.js src/tower/mapEvents.js src/tower/mapThemes.js tests/progress.test.js tests/towerMaps.test.js harness/evidence/T-104/ harness/evidence/T-105/ harness/evidence/T-106/
(T-105 owns src/tower/mapArms.js and tests/towerMaps.test.js; the other files are T-104, T-106, T-107 in progress, not judged.)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-102 / `npm test` (full suite) | `npm test` | pass | harness/evidence/T-105/try-3-verifier-test.log: `Test Files 23 passed (23)`, `Tests 190 passed (190)`, exit 0 |
| bounce flips vx and pushes out of the crate; owner never hit; pierce passes one crate and stops at the next; vertical bolt hits within 0.75 and not at 1; bolt range 12.5 along its path | `npx vitest run tests/towerMaps.test.js -t "map weapon rules" --reporter verbose` | pass | harness/evidence/T-105/try-3-verifier-weapons.log: 12 named cases (new: PUNCH crate shake ends at round reset), `Tests 12 passed \| 27 skipped (39)`, exit 0 |
| `npm run build` | `npm run build` | pass | harness/evidence/T-105/try-3-verifier-build.log: `built in 33.30s`, exit 0 (chunk size warning only) |
| A-102 / browser screenshot of each weapon fired | own headless Chrome over CDP (scratchpad Node script, same method as try 2), dev server http://localhost:5181/, 844x390; scene.update frozen, world.step driven by script, bot held with shots 0; player takes the map pickup, settles 90 frames, fires once | pass | try-3-verifier-browser-2.log + try-3-verifier-bouncer-2.png, try-3-verifier-punch-2.png, try-3-verifier-plumb-2.png. TOWER BOUNCER: shot, bounce, hit; hp [3,3] -> [3,2] (owner not hit). DEPOT PUNCH: pierce, then hit on rival at -17; hp -> [3,2]. SPIRE PLUMB: lime up and down bolts and floor spark visible; rival on the floor below hit; hp -> [3,2], 1 HP per shot. |

Notes: the first run (try-3-verifier-browser.log, try-3-verifier-*.png without -2) shows p1 at 2 HP before the BOUNCER shot, and still 2 after it (owner not hit by the bounce). The second run logged HP after setup: [3,3], with only pickup events, so the first-run loss came before the shot, most likely in the real frames the scene ran between switchScene and the script freezing scene.update (harness timing, not a T-105 fault). Repeated event names in PUNCH and PLUMB lines come from the script wrapping onWorldEvent once per map in one page.
