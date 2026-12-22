## Try 1
harness:verifier · 2026-12-21 00:55 · branch claude/festive-wiles-c20464 · HEAD a2f5934 · changed: src/config/progress.js, src/hero/lantern/motion.js, src/scenes/LockerScene.js, tests/progress.test.js, src/hero/lantern/glowups.js (new)

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-211 npm test (full suite) | `npx vitest run` | pass | try-1-test.log: `Test Files 23 passed (23)`, `Tests 708 passed (708)` |
| T-211 switch unlocks at 10 wins with that creature, not before | `npx vitest run tests/progress.test.js -t "glow-up"`; `node harness/evidence/T-211/check.mjs` | pass | try-1-test-glowup.log: `Tests 23 passed` (8 creatures: opens at 10, not at 9, not with other wins); try-1-check-verifier.log: `Locker switch at 9 wins does not switch: []`, `at 10 wins switches the glow-up on: ["bonkle"]`, `0 failed` |
| T-211 gameplay numbers unchanged | glow-up test case + `git diff --name-only HEAD` on src/tower, rules.js, creatures.js, rigState.js (check.mjs) | pass | try-1-test-glowup.log: `changes no gameplay number: the same body zone, and the same match result with it on` passed; try-1-check-verifier.log: `PASS gameplay files unchanged` |
| T-211 renders base vs glow-up at 40 px with IoU readout, 0.90 or more | scratch copy of browser.mjs (sheets), outputs renamed try-1-v-* | pass | try-1-v-glowup-40px.png, try-1-v-iou.log: min 0.992 (taper), 1.000 for 6 of 8; try-1-browser-verifier.log line 1 PASS |
| T-211 trim moment with reduceFlashing on and off | same run (sheets) + Locker runtime run (headless Chrome, scripted 60 Hz clock) | pass | try-1-v-trim-strip.png, try-1-v-trim-strip-reduce.png (light dips to 0.55 off / 0.70 on, look swaps at low light); try-1-browser-verifier-locker.log: `0 failed`, trim 36 frames, swap at frame 15, 891x411 and 844x390 |
| T-211 npm run build | `npx vite build --outDir <scratch>` (paths redacted) | pass | try-1-build.log: `built in 2.29s`, `build exit 0` (chunk size warning only) |

Note: the first combined browser run (sheets then locker in one Chrome) ended with `TypeError: Cannot read properties of undefined (reading 'rig')` in the Locker part (try-1-browser-verifier.log). The Locker part run alone passed (try-1-browser-verifier-locker.log, 0 failed). The builder's combined run also passed (try-1-browser.log). This looks like a timing flake of the evidence script (no hero actor yet after the page load), not of the switch. It is outside the WP check text.

## Try 2
harness:verifier · 2026-12-21 01:15 · branch claude/festive-wiles-c20464 · HEAD a2f5934 · changed: src/config/progress.js, src/hero/lantern/motion.js, src/scenes/LockerScene.js, tests/progress.test.js, src/hero/lantern/glowups.js (new), harness/evidence/T-211/ (new)

| Check | How run | Result | Evidence |
|---|---|---|---|
| T-211 npm test (full suite) | `npx vitest run` | pass | try-2-v-test.log: `Test Files 23 passed (23)`, `Tests 714 passed (714)`, exit 0 |
| T-211 switch unlocks at 10 wins with that creature, not before | `npx vitest run tests/progress.test.js -t "glow"`; `node harness/evidence/T-211/check.mjs` | pass | try-2-v-test-glowup.log: `Tests 39 passed`, incl. `opens the glow-up of <id> at 10 wins with it, not at 9 and not with other wins` for all 8; try-2-v-check.log: `0 failed` (switch at 9 wins `[]`, at 10 `["bonkle"]`) |
| T-211 gameplay numbers unchanged | glow-up test case + check.mjs `git diff --name-only HEAD` on src/tower, rules.js, creatures.js, rigState.js | pass | try-2-v-test-glowup.log: `changes no gameplay number: the same body zone, and the same match result with it on` passed; try-2-v-check.log: `PASS gameplay files unchanged` |
| T-211 renders base vs glow-up at 40 px, IoU 0.90 or more | scratch copy of browser.mjs, `sheets`, outputs named try-2-v-* | pass | try-2-v-glowup-40px.png, try-2-v-iou.log; try-2-v-browser-sheets.log: `PASS base vs glow-up IoU at 40 px`, min 0.992 (taper), `0 failed` |
| T-211 trim moment with reduceFlashing on and off | same sheets run + Locker runtime run (headless Chrome, scripted 60 Hz clock) | pass | try-2-v-trim-strip.png, try-2-v-trim-strip-reduce.png; try-2-v-browser-locker-ready.log: `0 failed`, trim 36 frames, swap at frame 15, light min 0.55 (off) / 0.70 (on), 891x411 and 844x390 |
| T-211 npm run build | `npx vite build --outDir <scratch>` (paths redacted) | pass | try-2-v-build.log: `built in 16.50s`, `build exit 0` (chunk size warning only) |

Note: the Locker run of browser.mjs as written failed again: try-2-v-browser-locker.log and try-2-v-browser-locker-wait.log, `TypeError: Cannot read properties of undefined (reading 'rig')`. Cause, seen in a scratch probe: in about half of the runs the script stops the real clock before the hero layer has started (`__heroLayer.available` null, no renderer), so no actor is ever made while the scripted clock runs. Waiting frames does not help. With one change in the scratch copy, the page ready test also waits for `__heroLayer.available != null`, the run passes (try-2-v-browser-locker-ready.log). This is a race in the evidence script, not in the WP code. Fix for browser.mjs line 94: `await b.open(BASE, "window.__game?.viewWidth && window.__heroLayer && window.__heroLayer.available != null");`.
