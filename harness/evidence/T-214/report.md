## Try 1
harness:verifier · 2026-12-20 22:39 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: layout at 891x411 and 844x390 with 0, 1 and 4 new cards | `npx vitest run tests/menuLayout.test.js` (and `--reporter=verbose`) | pass | try-1-verify-menuLayout.log: `Tests 68 passed (68)`; try-1-verify-menuLayout-verbose.log: "plays with 0, 1 and 4 new cards at 891 x 411 / at 844 x 390 and keeps every text in the design box" both pass; "result layout" 0, 1, 4, 5, 9 cards pass |
| npm test (full suite) | `npx vitest run`, run twice | fail (not in T-214 files) | try-1-verify-test.log and try-1-verify-test-rerun.log: `Tests 2 failed / 646 passed (648)`; both in tests/versusHeroLayer.test.js (owned by T-210, in progress): expected [ 'taper', 'bonkle', 'lug', 'fizz' ] / saw 8 starters; expected { gradient: 1, bead: 1, ring: 2 } / saw an extra resource kind. No failure in tests/menuLayout.test.js |
| Frame timing log in evidence | vite on 127.0.0.1:5188 (T-213/vite.mjs, log kept out of evidence), `node harness/evidence/T-214/browser.mjs try-1-verify-timing <scratch> ... timing`, logs copied | pass | try-1-verify-timing.log: `0 failed`; parts end at {"slideEnd":250,"lightEnd":550,"turnEnd":850,"settleEnd":1000,"stepEnd":1500,"end":2000}, reduce {"shown":400}; REMATCH taps at 6 points go to versus; GPU memory same after 1 and 5 screens; frames in try-1-verify-timing-frames.log, try-1-verify-timing-frames-reduce.log |
| Screenshots in evidence (both sizes, 0, 1 and 4+ cards) | same server, `browser.mjs try-1-verify-browser <scratch> ... screens`, log copied; pictures kept in scratch (15-picture cap, the builder's 15 try-1-browser-*.png are the saved set) | pass | try-1-verify-browser.log: 21 PASS, `0 failed`, `page errors and warnings: []`; saved pictures try-1-browser-{891,844}-{none,one,five}.png and others |
| npm run build | `npm run build` | pass | try-1-verify-build.log: `built in 3.96s`, exit 0 (chunk size warning only) |


## Try 2
harness:verifier · 2026-12-20 23:26 · branch claude/festive-wiles-c20464 · HEAD c356933 · changed: src/audio/synthAudio.js src/hero/lantern/buildLantern.js src/hero/lantern/creatures.js src/hero/lantern/motion.js src/hero/lantern/voices.js src/hero/roster.js src/scenes/GameOverScene.js tests/audioMusic.test.js tests/menuLayout.test.js tests/versusHeroLayer.test.js harness/evidence/T-210/ harness/evidence/T-214/

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test: layout at 891x411 and 844x390 with 0, 1 and 4 new cards | `npx vitest run tests/menuLayout.test.js --reporter=verbose` | pass | try-2-verify-menuLayout.log: `Tests 71 passed (71)`; "plays with 0, 1 and 4 new cards at 891 x 411" and "at 844 x 390" pass; "result layout" with 0, 1, 4, 5, 9 cards pass |
| npm test (full suite) | `npx vitest run` | pass | try-2-verify-test.log: `Test Files 23 passed (23)`, `Tests 654 passed (654)` |
| Frame timing log in evidence | vite on 127.0.0.1:5188 (T-213/vite.mjs, server log kept out of evidence, server stopped by PID), `node harness/evidence/T-214/try-2-browser.mjs try-2-verify-timing <scratch> ... timing`, logs copied | pass | try-2-verify-timing.log: `0 failed`; parts {"slideEnd":250,"lightEnd":550,"turnEnd":850,"settleEnd":1000,"onStage":1266.7,"stepEnd":1500}, reduce {"shown":400}; REMATCH taps at 7 points go to versus; guest never over the middle column; glass 0.663 under REMATCH 0.682; GPU memory same after 1 and 5 screens; frames in try-2-verify-timing-frames.log, try-2-verify-timing-frames-reduce.log |
| Screenshots in evidence (both sizes, 0, 1 and 4+ cards) | same server, `try-2-browser.mjs try-2-verify-screens <scratch> ... screens`, log copied; pictures kept in scratch (15-picture cap; builder's try-1/try-2-browser-*.png are the saved set) | pass | try-2-verify-screens.log: 29 PASS, `0 failed`, `page errors and warnings: []`; text contrast 6.16 : 1 at both sizes |
| npm run build | `npm run build` | pass | try-2-verify-build.log: `built in 2.45s`, exit 0 (chunk size warning only) |
