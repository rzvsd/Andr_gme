## Try 1
harness:verifier · 2026-12-20 00:11 · branch claude/festive-wiles-c20464 · HEAD 8fb837b · changed: src/scenes/TowerScene.js, src/tower/movement.js, tests/towerMaps.test.js, harness/evidence/T-201/

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (full suite) | `npm test` | pass | try-1-verify-test.log: "Tests 513 passed (513)", exit 0 |
| Pointer down and up between two ticks at 60 Hz and 120 Hz gives one jump | `npx vitest run tests/towerMaps.test.js`; real page in headless Chrome, game loop called with a 60 Hz and a 120 Hz clock | pass | try-1-verify-towerMaps.log: 213 passed, 3 tap cases (60 Hz; 120 Hz, offset 0 and 1). try-1-verify-browser-60hz.log, try-1-verify-browser-120hz.log: 10 of 10 presses (5 pointer taps, 5 Space keys) gave one jump, 0 page errors |
| A tap during the replay does not jump at the round start | same | pass | try-1-verify-towerMaps.log: both replay cases pass (ends by itself, SKIP). Browser logs: afterReplay jumps 0, shots 0, round 2 |
| Buffer cases of DDC 5 (jump 6 ticks, shoot 6 ticks) | same | pass | try-1-verify-towerMaps.log: jump press 5 and 6 ticks before landing jumps, 7 does not; shot press 3 and 6 ticks before cool-down end leaves, 7 does not. Browser logs: buffered jumps 1; shotBuffer press at 3 cool-down ticks, shots 1 then 2 |
| `npm run build` | `npm run build` | pass | try-1-verify-build.log: "built in 3.86s", exit 0 |

Notes: the browser script is a copy of the builder's browser.mjs with the clock rate, the output names and one shoot buffer
probe changed. Its first 120 Hz run did not start ("no Chrome page", right after the 60 Hz run on the same debug port).
A second run on another debug port passed. The loop clock is simulated; no real 120 Hz screen was used.
This proves only this WP's part of A-64. The A row closes in T-216.
