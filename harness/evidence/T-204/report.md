## Try 1
harness:verifier · 2026-12-20 10:27 · branch claude/festive-wiles-c20464 · HEAD fa9df64 · changed:  M src/hero/lantern/buildLantern.js; M src/scenes/versus/versusHeroLayer.js; M src/tower/fighterView.js; M src/tower/towerReplay.js; M src/tower/towerWorld.js; M src/ui/itemNames.js; M src/ui/uiKit.js; M tests/towerMaps.test.js; M tests/versusHeroLayer.test.js;?? harness/evidence/T-208/; (T-204 owns the src/tower files and tests/towerMaps.test.js; the rest is T-208)

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test (full suite) | `npm test` | pass | try-1-verify-test.log: "Test Files 23 passed (23), Tests 557 passed (557)", exit 0 |
| npm test: recorder `push` allocates nothing after warm-up (same buffers) | recorder cases in `npx vitest run tests/towerMaps.test.js -t replay`; own memory run | pass | try-1-verify-t204-cases.log: "push makes nothing: every frame and buffer comes from the first ones", "24 passed, 222 skipped". try-1-verify2-alloc.log: 0 new buffer bytes over 500000 ticks with shots. Not literally zero: "push" makes 32 heap bytes per tick, too small for a frame; likely two boxed numbers for `span` |
| npm test: replay rows carry the bits | same run; own browser run reads the rows of the player | pass | try-1-verify-t204-cases.log: "the rows carry the bits of their tick: shot, hit, jump, knockout, win, and the side and the light" |
| npm test: a recorded shot replays the recoil once | same run; own browser run logs the drawn squash of the rig per draw | pass | try-1-verify2-taper-bonkle-browser.log: 2 shots, shot bit on 2 draws (105, 190) of 248, "shootStarts": 2, one dip to 0.92 after each; 240 of 240 replayed readouts equal the live ticks |
| npm run build | `npm run build` | pass | try-1-verify-build.log: "built in 14.56s", exit 0 |
| Replay screenshots of a shot and a knockout | try-1-verify2-browser.mjs, headless Chrome, 844x390, scripted clock, two pairs | pass | try-1-verify2-taper-bonkle-replay-shot-screen.png, try-1-verify2-taper-bonkle-replay-ko-screen.png, the same for lug-fizz, and the two sheets. Looked at: the shot, the white hit and the knockout show |
| Orchestrator: 0 shader errors | every linkProgram call checked, console errors counted | pass | try-1-verify2-*-browser.log: "failedAtLink": 0, "worldGlError": 0, "pageErrors": [] in 3 runs (18, 17 and 18 links) |

Notes, not failures of this check:
- With no `?fighters=` the page now shows lantern creatures (T-208 edits are in the checkout). So my "none" run did not show old fighters. Their replay tilt is proved by the unit cases (3 maps, tilt over 1 rad) and by the builder's none-sheet.png, not by my browser run.
- try-1-verify-browser.mjs read the shader state of the wrong renderer ("programs": 0). Use the verify2 files for shaders. try-1-verify-alloc.log is a first try, too; use verify2.
- Only a part of A-63 is proved here. The row closes in T-216.
- Correction: the builder's none-sheet.png (10:01) is older than the last edits of the src/tower files (10:04 to 10:05). On the final code only the unit cases prove the tilt of the old fighters.
- Looked at by eye: the two taper-bonkle screens and the sheets of both pairs. The two lug-fizz whole screens were saved but not opened.
