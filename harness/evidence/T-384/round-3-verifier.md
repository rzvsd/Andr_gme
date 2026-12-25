# T-384 round 3: independent verifier

harness:verifier · 2026-12-25 09:05 · branch claude/project-thread-pmmmkd · HEAD ed29187 · fix diff a87def3..ed29187 · changed (working tree): none before this file

Only this file was written in the repo. Logs, probes and screenshots sit outside it, under `/tmp/T-384-r3/`
(try-3-test.log, try-3-build.log, try-3-revert-powers.log, try-3-probe.log, try-3-probe2.log, try-3-main-runtime.log,
try-3-main-kitlog-width.log, try-3-main-hall.log, try-3-main-*.png; scripts runtime-main.mjs, kitlog.mjs, speed*.mjs, hall.mjs).
Runtime checks used the dev server already running on :5173 (not started or stopped by this review).

## Checks

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | try-3-test.log: `Test Files 44 passed (44)`, `Tests 1813 passed (1813)`, exit 0 |
| `npm run build` | `npm run build` | pass | try-3-build.log: `built in 2.75s`, exit 0 (usual >500 kB chunk warning only) |
| (1) B-1 fixed: Nova far steps in the match | real dev server, friend's link `1.tower.clunk.0.x.31.1011.9999-9999-95-9999` decoded with `decodeChallenge`, `switchScene("versus", { challenge })` as Nova, ring filled, KeyE pressed | pass | try-3-main-runtime.log: kit `{"value":8,"chargeSeconds":6,"hearts":95,"speed":1.24}`, mid `{"running":true,"rows":8}`, after 4 s `phase play, running false, charge 0.60` (loop alive), `errors: []`; still try-3-main-challenge-nova-9999-burst.png |
| (1) link and old save, numbers | vitest probe in a scratch copy | pass | try-3-probe.log: link power 4 and 9999 -> `value 8`; old save nova `{power:7,charge:2}` -> `price null`, `gain 8`, kit value 8, buying POWER changes nothing, CHARGE still buys (2 -> 3) |
| (1) M-1 fixed: no Nova POWER step that buys nothing | probe + Workshop still | pass | priceOf(nova power >= 3) = null for every step; Workshop shows `STARS 8` and `FULL` (try-3-main-workshop-nova-power3.png) |
| (2) every priceOf caller passes the hero | `grep -rn priceOf src` | pass | nextThing.js:66, progress.js:674, WorkshopScene.js:295 and :666, powers.js:94 all pass the hero; no other price reader in src (`.prices`, `priceAt` only in powers.js) |
| (2) Workshop Nova POWER past step 3 | dev server 844x390, saves with nova power 3 and 7 | pass | try-3-main-workshop-nova-power3.png, try-3-main-workshop-nova-old-save-power7.png: `STARS 8`, check + `FULL`, no NaN / undefined; old save shows `+4` past the pips |
| (3) new match-world test fails without the fix | scratch copy (`git archive HEAD`), src/config/powers.js put back to a87def3, `vitest run tests/powers.test.js` | pass | try-3-revert-powers.log: `× superpowers > nova: plays its power with far upgrade steps`, `TypeError: Cannot read properties of undefined (reading 'put')`, `1 failed / 31 passed`, exit 1 |
| (4) m-1 PLAIN_POWER decimals | probe | pass | gainText for an id without a power: `1,1.2,1.4,1.6,1.6,1.6`; priceOf(champ_x power 3) = null (a count ends, see note N-2) |
| (4) m-2 comment | read progress.js:290 | pass | now `a list that is there but broken is cleaned above, not paid here` (true: it is not paid in normalize) |
| (6) other powers at steps 4 / 40 / 9999 | read powerMoves.js; kitOf at 9999 for all 8; test at powers.test.js:80 | pass | values capped: dot 4.8 s, clunk 11 m, zip 17.5 m, hoop 23 m, nap 6 s, ray 6 s, gulp 5.5 s; fixed loops (clunk sparks 4, zip trail 6) do not read m.value; hoop returns by `m.t > 5`; zip clamps at the walls; charge floor 6 s; speed top 1.24 (8.7 u/s, below MAX_FALL 22); hearts 95 -> maxHp 100 |
| (6) Hall strip at far steps | dev server 800x360, kit log | pass | try-3-main-hall.log: `LASTS 5.39 S · READY IN 6.21 S` fits; no hall label over its box from the steps |
| (6) Workshop labels at far steps (Width rule, DESIGN-DIRECTION.md:161) | dev server, `window.__kitLog` label rect vs owner card minus 12 | **fail** | try-3-main-kitlog-width.log: 800x360 `step 4: "+13.2%" over 28`, `step 25: "+20.3%" over 29`, `"7.23 S" over 12`; 844x390 `step 4: "+13.2%" over 15` (expected inside the card minus padding / saw the SPEED number run past the card's right edge). Stills try-3-main-workshop-800x360-steps-4.png, try-3-main-workshop-steps-25.png |

## Findings

| Rank | Where | Finding |
|---|---|---|
| **MAJOR** M-2 | src/scenes/WorkshopScene.js:688-692 with src/config/powers.js:133 | The SPEED card's line `FASTER +13.2% > +13.7%` (one decimal from the first endless step) is wider than the card. At 800x360, the smallest supported viewport (DESIGN.md:24), the next-step number runs 27-32 design px past the padding line, past the card's right edge, from SPEED step 4 (700 coins, island 3-4 in economy.md) and already 13 px at step 3 (`+12% > +12.6%`). At 844x390 it crosses the edge by about 3 px. This breaks the written Width rule (DESIGN-DIRECTION.md:161) on the main upgrade screen. Every player who keeps buying SPEED sees it. CHARGE goes over the padding too (`9.6 S` 7 px at step 4; `7.23 S` 12 px at step 25) but stays inside the card. Came with T-382 (endless steps, decimals); no still showed a far SPEED step (workshop-past-first-steps.png has speed 3). Fix: give the line a `fit` (kitLabel supports it), or show whole percents past the first steps / shorten `FASTER`, and add a kit-log width test for steps 3, 4, 25 at 800x360. |
| minor m-3 | tests/powers.test.js:80-88 | The far-steps test never checks that the power started (`running` true after `press()`). If a press were refused, the test would pass without playing the power. It does play today (the revert run throws), but one `expect(world.power.running).toBe(true)` after `press()` would keep it honest. |
| minor m-4 | harness/PRD.md:418 | A-381 says "Upgrades go on without end" and reads `pass`, but Nova's POWER now ends at step 3 (and any power with unit "", N-2). report.md Try 2 says so; the PRD row does not. Add the exception there. |
| minor m-5 | src/scenes/WorkshopScene.js:697-702, src/config/powers.js:83 | A save with nova POWER over 3 (only from this branch's builds 6c1b481..a87def3, never on main) keeps those steps: the card shows `+4` past full pips and LEVEL counts them, though they give nothing and the coins are not given back. Low impact (no released build sold them); a normalize clamp to 3, or a refund, would tidy it. |
| note N-1 | powers.js:120-126 (digits) | Far up the shown numbers stop changing: `4.66 S > 4.66 S` from dot POWER step 50, CHARGE from 63, SPEED from 88 (try-3-probe.log). That is past island 100 in economy.md (about step 30), so not a finding now. |
| note N-2 | powers.js:76 | `countsPower` is true for every power with unit "", so the plain power and any champion power with a count end at their first steps too. Consistent with powerValue; stream B should know it when it writes CHAMPION_POWERS. |
| note | TowerScene.js:614 | HP pips at 100 hit points (visible in the burst still) are the written T-399 handoff, not a finding here. |

## Verdict

**Not clean: 0 blockers, 1 major (M-2).** B-1 and M-1 are fixed: STAR BURST stops at 8 stars from a save, an old save
and a friend's link, the match plays it at steps 4 / 40 / 9999 with no error and the loop alive, every priceOf caller passes
the hero, and the Workshop shows `FULL` for Nova POWER past step 3. The new test fails on the old powers.js. m-1 and m-2
are fixed. `npm test` (1813) and `npm run build` pass. The remaining major is a UI one: the SPEED card's text runs past
its card from the first endless step at 800x360.
