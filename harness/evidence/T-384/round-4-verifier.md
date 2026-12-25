# T-384 round 4: independent verifier

harness:verifier · 2026-12-25 09:45 · branch claude/project-thread-pmmmkd · HEAD 36f2fa8 · fix diff ed29187..36f2fa8 (new since round 3; 07687ed..36f2fa8 read in full) · changed (working tree): none before this file

Only this file was written in the repo. Logs, scripts and screenshots are outside it, under `/tmp/T-384-r4/`
(try-4-test.log, try-4-build.log, try-4-ac-tests.log, try-4-cards.log, try-4-cards-nofull.log, try-4-far.log,
try-4-pipkey.log, try-4-workshop-*.png; scripts cards.mjs, far.mjs, pipkey.mjs). Runtime checks used the dev server
already running on :5173 (not started or stopped by this review).

## Checks

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | try-4-test.log: `Test Files 44 passed (44)`, `Tests 1814 passed (1814)`, exit 0 |
| `npm run build` | `npm run build` | pass | try-4-build.log: `built in 2.80s`, exit 0 (usual >500 kB chunk warning only) |
| M-2 fixed: card lines inside the card minus the chip padding 12 (DESIGN-DIRECTION.md:160) | Playwright on the dev server, dpr 2, `window.__kitLog` card labels vs owner rect minus 12; 8 heroes x steps 0, 1, 3, 4, 9, 30, 200, 9999 x 800x360, 844x390, 891x411 (192 renders) | pass | try-4-cards-nofull.log: `PASS`, worst line 2.2 px inside the padding, no overlaps between labels of one card, no label past its card, no NaN/undefined/Infinity text, no page errors (WebGL driver warnings only). With the FULL key counted (try-4-cards.log), only `FULL` passes the padding by 1.9-2.3 px: older code (see N-3) |
| Round 3 failures, same screens | same run | pass | 800x360 dot step 4 SPEED: `+12.6%` > `+13.2%` (was `FASTER +13.2% > +13.7%` 28 px over); step 25-30 CHARGE `7 S > 6.95 S` inside |
| Nothing else on the page regressed | screenshots 800x360 and 844x390, Dot steps 0, 3, 4, 30 (+ 200, 9999 at 800x360) | pass | try-4-workshop-800x360-dot-{0,3,4,30}.png, try-4-workshop-844x390-dot-{0,3,4,30}.png: tabs, bar, turntable, pips, keys, PLAY and the hint tile as in round 3; step 0 unchanged (`READY IN 16 S > 14 S`, `FASTER +4%`) |
| A-380 (coins every match, win at least twice a loss, Result lines) | try-4-ac-tests.log (verbose) | pass | `pays every kind of match, and a win always at least twice the loss of the same match` and the coin tests pass; 0 failed |
| A-381 (endless upgrades, finite numbers, old saves) | try-4-ac-tests.log | pass | `goes on past the first steps without end ...`, `superpowers > ... far upgrade steps` (now checks `running` true after press, m-3), PRD row names the STAR BURST end (m-4) |
| A-382 (8+ medals, paid once, old saves) | try-4-ac-tests.log | pass | 8 `tests/awards.test.js > medals` tests pass (at least 8 medals, once, old save, shelf layout); PRD keeps the hall wall as the T-399 handoff |

## Findings

| Rank | Where | Finding |
|---|---|---|
| minor m-6 | src/scenes/WorkshopScene.js:693 | The fix drops the word before the numbers, so at 800x360 the CHARGE line reads `10 S > 9.8 S` from step 3 (island 2-3) and SPEED `+12% > +12.6%`; the power word comes and goes from step to step (Dot `3.62 S > 3.68 S` at step 9, `LASTS 4.4 S > 4.42 S` at step 30). The card title stays, so it reads, but for CHARGE a smaller number is the better one and `READY IN` was what said so. Option: try the line with `fit` (tighter letters) before dropping the word, or a short word (`READY`). |
| minor m-7 | src/scenes/WorkshopScene.js:708, :711-713 | The step count beside the pips (`+N`) runs under the price key once the price has 6 digits: 800x360 from about step 70 (`+67` / `103660`, -2.5 px), `+100` / `220480` -14.7 px; 844x390 from step 103 (try-4-pipkey.log, try-4-workshop-800x360-dot-200.png shows the coin over `+197`). economy.md puts step 31 at island 100, so this is past island ~250; from T-382, not from this fix. A `fit`/smaller key text, or the count drawn only up to the key's left edge, would close it. |
| minor m-8 | tests/workshop.test.js:392-404, harness/evidence/T-384/card-width.mjs:25 | Both checks measure against the card minus 10, not the written chip padding 12, and the unit test's stub font is narrow (report.md says so), so a regression of a few px would pass both. The browser numbers are inside 12 today (this review), so no harm now. |
| note N-3 | src/scenes/WorkshopScene.js:713, :716 | The `FULL` key, right-aligned on the key edge (card minus 10), ends 1.9-2.3 px past the padding 12. Code from e852ad5 / 6f98fb9 (before stream C); not a T-384 finding. |
| note N-1 (open from round 3) | src/config/powers.js:120-126 | Far up the two numbers are the same (`4.8 S > 4.8 S`, `+24% > +24%` at step 200), past island 100 as round 3 said. |
| note m-5 (open from round 3) | src/config/progress.js | Saves of this unreleased branch with Nova POWER over 3 keep the steps; left by the builder, still low impact. |

## Verdict

**Clean: 0 blockers, 0 majors.** M-2 is fixed in the real browser: every upgrade card line of all 8 heroes stays inside
its card minus the 12 px chip padding at 800x360, 844x390 and 891x411, from step 0 to 9999, with no overlaps and no bad
text. Screenshots at steps 0, 3, 4, 30 show nothing else changed. m-3 and m-4 are fixed. `npm test` (1814) and
`npm run build` pass; A-380, A-381, A-382 stay pass. Three minors (m-6 word dropping, m-7 step count under a 6-digit
price far up, m-8 the checks use 10 px not 12) and notes remain.
