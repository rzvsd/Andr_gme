## Try 1

harness:verifier · 2026-12-21 09:12 · branch claude/festive-wiles-c20464 · HEAD 99fe1d7 · changed: src/config/progress.js src/hero/cosmetics.js src/hero/lantern/buildLantern.js src/hero/lantern/cards.js src/hero/lantern/creatures.js src/main.js src/scenes/GameOverScene.js src/scenes/LockerScene.js src/scenes/MenuScene.js src/scenes/versus/versusHeroLayer.js src/tower/fighterView.js src/ui/lanternCard.js src/ui/uiKit.js tests/menuLayout.test.js tests/progress.test.js tests/towerMaps.test.js tests/versusHeroLayer.test.js harness/evidence/T-215/ src/scenes/LanternBookScene.js 

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test (full suite) | `npm test` | pass | try-1-verify-test.log: `Test Files 23 passed (23)`, `Tests 767 passed (767)` |
| Home and Result P1 rigs wear the glow-up when the switch is ON | `npx vitest run` on the 3 owned test files, verbose | pass | try-1-verify-owned-tests.log: `546 passed`; "dresses the player's creature on Home and Result in the glow-up when the switch is true/false" |
| Match P1 rig wears the glow-up, the bot never does | same run | pass | try-1-verify-owned-tests.log: "glow-up in the match > dresses the player's <creature> in the glow-up and leaves the bot plain" x8; "plays the same match with the glow-up on and off" |
| Road step 240 gives a cap that is not BARE | same run | pass | try-1-verify-owned-tests.log: "gives a cap at 240 stars that is not BARE and not NO CAP, and the road end card names it" |
| Old save with `hat:none` still loads | same run | pass | try-1-verify-owned-tests.log: "loads an old save that holds hat:none and keeps it on, but lists it nowhere" |
| No-browser check script | `node harness/evidence/T-217/check.mjs` | pass | try-1-verify-check.log: 27 PASS, `0 failed` |
| Browser: Home, Result, match with glow-up ON, glow-up card at 891x411 | copy of browser.mjs (output names try-1-verify-*), vite on 127.0.0.1:5188, scripted clock | pass | try-1-verify-browser.log: `0 failed`; Home `glowUp:true, cap:crown`; Result big card `moment.glowup.lug`, P1 `glowUp:true`; match P1 `glowUp:true`, bot `glowUp:false`; IoU 0.992 to 1; no page errors. Pictures: try-1-verify-home-891-glow.png, try-1-verify-result-891-glow.png, try-1-verify-match-891-glow.png, try-1-verify-match-891-glow-near.png, try-1-verify-card-glowup.png, try-1-verify-glowup-40px.png |
| npm run build | `npx vite build --outDir <scratch> --emptyOutDir` (dist/ not touched) | pass | try-1-verify-build.log: `built in 3.87s`, `exit 0` |

Note: the server on 5188 stopped at the end of the run (no listener after). Only the chunk size warning in the build.
