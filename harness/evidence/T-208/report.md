## Try 1
harness:verifier · 2026-12-20 10:19 · branch claude/festive-wiles-c20464 · HEAD fa9df64 · changed:  M src/hero/lantern/buildLantern.js; M src/scenes/versus/versusHeroLayer.js; M src/tower/fighterView.js; M src/tower/towerReplay.js; M src/tower/towerWorld.js; M src/ui/itemNames.js; M src/ui/uiKit.js; M tests/towerMaps.test.js; M tests/versusHeroLayer.test.js;

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` (def mapping, no per-actor light for lantern rigs) | `npm test`, then the T-208 files with the verbose reporter | pass | try-1-verify-test.log: `Tests 557 passed (557)`, 23 files; try-1-verify-t208-cases.log: "maps creature ids, old hero ids and looks to creature defs", "keeps one light set: the same count with 1, 4 and 12 actors" |
| Scene light count the same with 1, 4 and 12 actors and after 20 swaps | verifier script, headless Chrome 844x390 | pass | try-1-verify4-browser.log: `[2,2,2,2]` (12 also in the match preset); after 20 swaps 2 |
| `renderer.info.memory` back to baseline after 20 swaps | verifier script, 1 actor and 4 actors | pass | try-1-verify4-browser.log: 1 actor 10 geometries, 1 texture before and after; 4 actors 33 and 1 before and after; programs also equal |
| Match rim width in px the same after a Locker visit | verifier script: 4 starters as player, PLAY tapped, seeded rival, before and after 4 Locker picks by tap | pass | try-1-verify4-browser.log: all 4 matches equal before and after; uniform 2 px, drawn 2 px (Lug 1.5 px both times) |
| A match from the menu with two starters, lit and dark | verifier script, PLAY tapped on home | pass | try-1-verify4-match-lit.png, try-1-verify4-match-dark.png: Taper and Bonkle lantern rigs; far rival not drawn in the dark |
| Page and shader errors | console errors and warnings during all runs | pass | try-1-verify4-browser.log: `[]`; the builder script run again: try-1-verify-builder-script.log `0 failed` |
| `npm run build` | `vite build` to a folder outside the repo, because `dist/` is generated and shared | pass | try-1-verify-build.log: `built in 6.02s`, exit 0 |

Notes: two earlier runs of the verifier script failed because of the script, not the code. Run 1 (try-1-verify1-browser-script-bugs.log) read
fields that do not exist. Run 3 (try-1-verify3-browser.log) compared different creatures before and after (Fizz 2 px, Lug 1.5 px).
Run 4 compares the same pairs. No check was run on a real phone. The A rows close in T-216.

