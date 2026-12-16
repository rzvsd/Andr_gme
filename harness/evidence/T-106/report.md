## Try 1
harness:verifier · 2026-12-13 13:40 · branch claude/project-thread-rmr32w · HEAD f7b484c · changed: src/tower/mapArms.js src/tower/mapEvents.js src/tower/mapThemes.js tests/towerMaps.test.js harness/evidence/T-104/ harness/evidence/T-105/ 

Note: builder files try-1-*/try-2-* already existed in this folder; verifier files use the prefix `try-1-verify-` so nothing is overwritten. Other WPs' files (mapArms, mapThemes, towerMaps.test) were in progress during the run; they did not break test or build.

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-106 check: `npm test` (A-103) | `npm test` | pass | harness/evidence/T-106/try-1-verify-test.log: "Test Files 23 passed (23)", "Tests 189 passed (189)" (T-106 cases are handed to T-108 by design; none in the suite yet) |
| T-106 check: `npm run build` | `npm run build` | pass | harness/evidence/T-106/try-1-verify-build.log: "built in 6.05s", exit 0 (chunk-size warning only) |
| T-106 check: scripted browser run per map, each surprise started with a shot (A-103: changes a round, same for both sides, never knocks out alone) | `node harness/evidence/T-106/surprises.mjs http://localhost:5181/ harness/evidence/T-106 try-1-verify` (headless Chrome, 844x390) | pass | harness/evidence/T-106/try-1-verify-surprises.log: "failures: 0", 36 checks pass over tower/warehouse/spire: YOU and RIVAL lines, wet loud steps, fireworks reveal rival, bell drops sounds, hp unchanged, cooldown, replay; screenshots try-1-verify-{tower,warehouse,spire}-surprise.png |
| Handoff pure cases (test-handoff.md, independent re-run) | scratch script outside repo importing src/tower/mapEvents.js | pass | harness/evidence/T-106/try-1-verify-pure.log: "summary: 38 passed, 0 failed" (zones mirror-fair, wind/on/cool/ready, HUD lines <= 22 chars, filterSound) |
| Never calls `hit` | grep `\bhit\b` in src/tower/mapEvents.js + hp check in browser run | pass | only a comment line 5 mentions hit; try-1-verify-surprises.log "never calls hit (hp unchanged)" pass on all 3 maps |

