## Try 1
harness:verifier · 2026-12-20 00:57 · branch claude/festive-wiles-c20464 · HEAD 5351f72 · changed: src/scenes/TowerScene.js, src/tower/fighterView.js, src/tower/towerWorld.js, tests/towerMaps.test.js, harness/evidence/T-203/

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (full suite) | `npx vitest run` (same as `npm test`) | pass | `try-1-verify-test.log`: "Tests 533 passed (533)", 23 files |
| A bullet hit in tick N sets `ev & 2` in tick N | T-203 cases, plus my own parity run: 9 fights of 60 s, 3 maps | pass | `try-1-verify-t203-cases.log`: "19 passed"; `try-1-verify-parity.log`: hits 2 to 11 per fight, "hit-bit mismatches 0" in all 9 |
| Lantern and old fighters give the same gameplay states for the same input and seed | same two runs | pass | `try-1-verify-parity.log`: "ALL EQUAL" (states and events, 3600 ticks each) |
| The scene light count is the same | same two runs | pass | `try-1-verify-parity.log`: all lights old 7, lantern 7; unit case: 5 point lights for both |
| Browser `?fighters=taper,bonkle`: reveal screenshots with the DDC 2.2 readout (body 7 : 1 or more, face 1.5 x) | headless Chrome on the dev server, scripted clock, `try-1-verify2-browser.mjs` | pass | `try-1-verify2-taper-bonkle-browser.log`: Taper 9.40 : 1 and 2.29 x, Bonkle 9.70 : 1 and 2.21 x. Own measure on the match canvas: 9.41 and 2.28 x, 9.69 and 2.21 x. Screenshots `try-1-verify2-taper-bonkle-shot-plus-2.png`, `-rival-shot.png`, `-hit-face-seen.png` |
| After a match the menu `renderer.info.programs.length` is unchanged | same run, one full match and back to the menu | pass | same log: `menuProgramsBefore` 5, `menuProgramsAfter` 5, `pageErrors` [] |
| `npm run build` | as written | pass | `try-1-verify-build.log`: "built in 3.65s", exit 0 |

Notes:
- Only this WP's check is proved. A-63 and A-65 stay open until T-216.
- The impact spark hides all of Bonkle's face on tick 3 after a hit. Ticks 4 and 5 did not pass my face size limit. The face is clear from tick 6, with 0.4 s of reveal left.
- The win ends 98 ticks after the knockout (about 1.6 s). The loser is still down then (0.07 s left).
- My first browser script (`try-1-verify-browser.mjs`) stopped with an error of its own: it had no case for a covered face. The second script has it.
