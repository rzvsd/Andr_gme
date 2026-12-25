# T-384 round 2: independent verifier

harness:verifier · 2026-12-25 08:53 · branch claude/project-thread-pmmmkd · HEAD a87def3 · fix diff 07687ed..a87def3 · changed (working tree): none before this file

Only this file was written in the repo. Logs and probe scripts sit outside it, under `/tmp/T-384-r2/`
(try-2-test.log, try-2-build.log, try-2-acceptance.log, try-2-nova-probe.log, try-2-econ-probe.log, nova.test.mjs, econ.test.mjs).

## Checks

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test` | pass | try-2-test.log: `Test Files 44 passed (44)`, `Tests 1805 passed (1805)`, exit 0 |
| `npm run build` | `npm run build` | pass | try-2-build.log: `built in 2.92s`, exit 0 (usual >500 kB chunk warning only) |
| R1 major: medals earned between matches named | awards.test.js "names medals earned between matches..." + 600-match probe | pass | `summary.medals` = [stronger, secrets], row `2 MEDALS`; probe: every medal paid once (`medals paid: firstWin,secrets,neverGiveUp,stronger,champion,hundred,fiveChampions,level50`, same as held) |
| R1 major: STAR BURST dead steps right after first steps | progress.test.js + probe | pass (steps 4, 5) / see M-1 | `3->4: 8 > 9 for 480`, `4->5: 9 > 10 for 700`; but `5->6: 10 > 10 for 960`, `6->7: 10 > 10 for 1260` |
| R1 major: TowerScene HP pips as handoff | read report.md, TASKS T-384 | pass | report.md:36 `T-399, src/scenes/TowerScene.js:614 ... Draw one bar when maxHp is over 10`; TASKS T-384 `handoffs:` line. No TowerScene.js change in the diff |
| R1 minor: unused `before` | diff | pass | removed from recordMatch |
| R1 minor: corrupt non-list medals re-paid | probe | pass (no silent pay) / see m-2 | normalize of `medals: "junk"` keeps coins; the next match names and pays them again: `junk list then match: medals named firstWin,neverGiveUp` |
| R1 minor: folded medal coins label | awards.test.js | pass | row label `COINS` when the medal coins fold in |
| R1 minor: challenge.js comment | read challenge.js:8-9 | pass | now says an old build reads neither "-" links nor steps past its own last ones |
| R1 minor: GameOverScene reads POWERS[id] | grep | pass | GameOverScene.js:824 `powerOf(guest).name`; no `POWERS[` left there |
| New: Result rows add up to coins.to - coins.from | probe, 600 random matches (duel, Daily, challenge, ladder; eggs and steps bought between) x grows 0/1 x max 5/4 | pass | `BAD 0` (lines + medal coins = to - from; coin rows of gotRows = to - from) |
| New: normalizeProgress idempotent | same probe, normalize(state) == state after every match | pass | `BAD 0` |
| A-380 | progress.test.js / result.test.js (verbose) | pass | `pays every kind of match, and a win always at least twice the loss`, `pays more on every island`, `says what the coins were for, a lost match too (A-380)` |
| A-381 | progress.test.js (verbose) + nova match probe | **fail** | tests pass (`goes on past the first steps without end`), but the match throws for STAR BURST from step 4: try-2-nova-probe.log `step 4: stars 9, price of this step 480` / `step 4: THROWS Cannot read properties of undefined (reading 'put')` (expected the power to run / saw a TypeError that stops the game loop) |
| A-382 | awards.test.js (verbose) | pass (hall wall = T-399 handoff) | `has at least 8 medals`, `gives a save from before the medals ... once`, `names medals earned between matches` |

## Findings

| Rank | Where | Finding |
|---|---|---|
| **BLOCKER** B-1 | src/config/powers.js:101-102 with src/tower/powerMoves.js:190,205 | STAR BURST past 8 stars crashes the match. powerMoves makes only 8 star props (`star0`..`star7`); `m.prop("star8")` is undefined and `prop.put`/`prop.hide` throws. powerValue now gives 9 stars at POWER step 4 (480 coins). Game.js:534 catches the error and stops the loop, so the game freezes the first time Nova uses its power. A friend's link with Nova POWER 4+ freezes the friend's game too. The round-1 formula already crashed from step 6 (both reviews missed it); the fix brings it to step 4. No test runs Nova past step 3 in the real match world (tests/powers.test.js uses step 0). Probe: try-2-nova-probe.log (steps 4, 5, 8 throw; step 3 ok). Fix: powerMoves.js is outside stream C, so either make star props for the most stars powerValue can give (a cap is needed: step 9999 gives 149 stars, `kit nova 9999: value 149`), through a handoff or an owner-approved scope change, or keep Nova's count at 8 and make its POWER steps past 3 grow something else (not a dead buy, see M-1). Add a match-world test for Nova at steps 4 and far up. A-381 should not read `pass` in PRD.md:418 until then. |
| **MAJOR** M-1 | src/config/powers.js:101 | Round-1 major 2 is only half fixed: STAR BURST steps that buy nothing remain right after the two new ones. `floor(sqrt(2k))` adds a star at k = 1, 2, 5, 8, 13 ...; steps 6 and 7 (960 and 1260 coins) and 29 of the 37 steps from 4 to 40 (411320 coins) change nothing, and the Workshop shows `STARS 10 > 10` (WorkshopScene.js:688-692 via gainText). Same defect as round 1 ("8 -> 8"), moved two steps up. Fix together with B-1. |
| minor m-1 | src/config/powers.js:101 | For a power with unit "" and a non-whole step (PLAIN_POWER, used for any id addPowers has not added; main.js does not call addPowers yet, a T-399 handoff), the value is no longer rounded: gainText shows `1.8000000000000003`, `2.0000000000000004`. |
| minor m-2 | src/config/progress.js:290 | Comment says a broken medal list is "never paid again", but a non-list (`"junk"`) is cleaned to [] and the next match pays the earned medals again (now with a Result row). Only a corrupt save; low impact; the comment is wrong. |
| note | harness/PRD.md:417-419 | A-380..A-382 are marked `pass (T-384)` while T-384 is still `doing` and in review. |

## Verdict

**Not clean: 1 blocker (B-1), 1 major (M-1).** Every round-1 item the caller listed is fixed or handed off in writing
(medals between matches named, STAR BURST steps 4-5, TowerScene HP pips handoff, all five minors). `npm test` and
`npm run build` pass; A-380 and A-382 pass; Result rows add up, medals are paid once, normalizeProgress is idempotent.
A-381 fails at runtime: STAR BURST freezes the match from POWER step 4.
