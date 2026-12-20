## Try 1
harness:verifier · 2026-12-20 12:38 · branch claude/festive-wiles-c20464 · HEAD 7135662 · changed:  M src/hero/cosmetics.js; M src/scenes/LockerScene.js; M src/scenes/TowerScene.js; M src/scenes/versus/versusHeroLayer.js; M src/tower/fighterView.js; M src/tower/towerReplay.js; M src/tower/towerWorld.js; M tests/menuLayout.test.js; M tests/towerMaps.test.js;

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | full suite, once | pass | try-1-verify-test.log: `Tests 586 passed (586)`, 23 files, exit 0 |
| Layout with 30 fake roster entries at 891x411 and 844x390: 48 px targets, 8 px gaps, nothing over DONE | `npx vitest run tests/menuLayout.test.js`; own script measures the live controls and taps the 4 corners of each item and DONE | pass (in design px) | try-1-verify-menuLayout.log: `16 passed (16)`; try-1-verify-browser.log: 3 pages, smallest target 48, smallest gap 8, overDone `[]`, at both sizes |
| Paint delta E and ring contrast rules | the same test file; own delta E and contrast maths | pass | try-1-verify-paints.log: paints 6.81 or more apart (default and mint), 20.80 or more from UI colours (mint and accent), ring gap 14.09 : 1 or more |
| `npm run build` | as written | pass | try-1-verify-build.log: `built in 4.09s`, exit 0 |
| Screenshots | own script and the builder's script, run again | pass | try-1-verify-{891,844}-page-{1,2,3}.png, -caps.png, -lug-beanie-coral.png; try-1-verify-builder-script.log: `0 failed` |
| Handoffs: locked text from `earn`, only ready entries, `palette` helper gone | own script and the diff | pass | try-1-verify-browser.log: `LIGHT IT UP: REACH 40 STARS`, `LIGHT IT UP: WIN A DUEL`, `later: false`; the `HERO_DEFS` helper is gone and no caller of `getHeroDef` reads `palette.body`; the reads left in `src/hero` (heroLab, gallery, buildCharacter) use the old fighter defs |

Notes
- try-1-verify-browser.log ends with `3 failed`. These 3 lines are an extra measure in css px of the view. At 844x390 the
  design box is drawn at 0.9473, so a 48 px target is 45.47 css px and an 8 px gap is 7.58 css px. DESIGN.md sets the sizes
  in the 891x411 design box and scales them, so the check passes by the project rule. If the owner reads the check as css
  px, it fails at 844x390.
- The unit test for the 30 entries measures the design box once. The 844x390 size is covered by taps in the unit test and by the browser.
- The accent line of the ring has only 1.00 to 1.27 : 1 to the paints. The dark gap next to the paint gives the 3 : 1.
- OWN COLOUR is the body colour of the creature: 2.95 from MINT on Lug, 3.04 on Bonkle. DDC 6.8 does not measure this pair.
- The full suite includes the T-205 files as they were at that moment. No check was run on a real phone.

## Try 2
harness:verifier · 2026-12-20 20:18 · branch claude/festive-wiles-c20464 · HEAD 7135662 · changed:  M src/config/progress.js;  M src/hero/cosmetics.js;  M src/scenes/LockerScene.js;  M src/scenes/TowerScene.js;  M src/scenes/versus/versusHeroLayer.js;  M src/tower/fighterView.js;  M src/tower/towerReplay.js;  M src/tower/towerWorld.js;  M src/ui/itemNames.js;  M tests/menuLayout.test.js;  M tests/towerMaps.test.js; ?? harness/evidence/T-209/; 

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npx vitest run` (the command of the script), full suite, once | pass | try-2-verify-test.log: `Tests 589 passed (589)`, 23 files, exit 0 |
| Layout with 30 fake roster entries at 891x411 and 844x390: 48 px targets, 8 px gaps, nothing over DONE | `npx vitest run tests/menuLayout.test.js`; own script measures the live controls and taps the 4 corners of each item and DONE | pass (in design px) | try-2-verify-menuLayout.log: `19 passed (19)`; try-2-verify-b-browser.log: 3 pages, `minSize 48`, `minGap 8`, `overDone []` at both sizes, `0 failed` |
| Paint delta E and ring contrast rules | the same test file; own delta E and contrast maths (try-1-verify-paints.mjs run again) | pass | try-2-verify-paints.log: paints 6.81 or more apart, 20.80 or more from UI colours, ring gap 14.09 : 1 or more |
| `npm run build` | as written | pass | try-2-verify-build.log: `built in 4.69s`, exit 0 |
| Screenshots | own script and the builder's script, run again | pass | try-2-verify-{891,844}-page-{1,2,3}.png, -locked-name.png, -after-page-turn.png, -caps.png, -lug-beanie-coral.png; try-2-verify-builder-script.log: `0 failed` |
| Round 1 fix: name on a locked tile has 4.5 : 1 | own script reads the pixels, normal and tapped tile, all 3 tabs | pass | try-2-verify-b-browser.log: lowest 6.1 : 1 normal, 5.68 : 1 tapped |
| Round 1 fix: a page turn drops the preview | own script, locked item on page 2, then the arrow | pass | try-2-verify-b-browser.log: `after: null`, the stage shows the equipped Bonkle, no rule line |
| Round 1 fix: NEW goes away after a visit | own script, save with 45 stars, 1 win, empty `unlocked` | pass | try-2-verify-b-browser.log: `first: 1`, `second: 0` at both sizes |
| Round 1 fix: the lock line is one even group | own script measures the ink gaps on all locked tiles | pass | try-2-verify-b-browser.log: lock gap spread 0.7 px or less, star gap spread 1.4 px or less, group within 0.8 px of its centre |

Notes
- try-2-verify-browser.log (run a) ends with `2 failed`. Both lines are the NEW check: expected `first >= 1` / saw `first: 0`.
  The fault was in my script: it wrote the save while a Locker was open, and leaving that Locker marked all as seen. Run b
  writes the save from Home. Nothing else differs, except that run b takes no screenshots.
- At 844x390 the design box is drawn at 0.9473, so 48 px is 45.47 css px and 8 px is 7.58 css px. The check passes in design
  px, the rule of DESIGN.md. If the owner reads the check as css px, it fails at 844x390. Same as in try 1.
- The full suite includes the T-205 files as they were at that moment. No check was run on a real phone.
