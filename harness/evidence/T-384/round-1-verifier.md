# T-384 round 1: independent verifier

harness:verifier · 2026-12-25 08:50 · branch claude/project-thread-pmmmkd · HEAD 07687ed · base 0410391 · changed (working tree): none (clean)

Only this file was written in the repo (as the caller asked). Logs and the probe script sit outside it, under
`/tmp/T-384-verifier/` (try-1-test.log, try-1-build.log, try-1-probe.log, probe.mjs); their key lines are quoted below.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npx vitest run` (= `npm test`, script `vitest run`) | pass | try-1-test.log: `Test Files 44 passed (44)`, `Tests 1805 passed (1805)`, exit 0 |
| `npm run build` | `npm run build` (no `npm ci` needed) | pass | try-1-build.log: `built in 2.87s`, exit 0 (only the usual >500 kB chunk warning) |
| Scope: `git diff 0410391..HEAD --stat` | read the 18 paths | pass | every path is in the owns of T-381/T-382/T-383, or an allowed exception (tests/levels, home, road, nextThing fixtures; harness/PROGRESS.md, TASKS.md; new src/ui/medalShelf.js). No dist/, android assets, SAFETY_REVIEW or FINAL_BOSS change |
| A-380 every match pays, win >= 2x loss of the same kind | tests/progress.test.js "pays every kind of match..." (duel, challenge, Daily, level n first and again for n = 1, 9, 10, 11, 20, 55, 100, 999, 10000) + own probe | pass | probe 46/46 ok, `BAD COUNT 0`; e.g. `L10 first: win 110 loss 20`, `L100 again 3 flames: win 130 loss 65`, `daily: win 40 loss 15`, `challenge: win 15 loss 5`; also Daily already played, Daily after midnight, replay tutorial, challenge of a level: all 15/5 |
| A-380 pay grows with the island | test "pays more on every island..." + probe | pass | `L11 first: win 65` > `L1`, `L500 first: win 1460 loss 265`; islandCoins rises over islands 0..999 |
| A-380 Result shows the coin lines | tests/result.test.js "says what the coins were for" and "LEVEL 3 COINS" in the level-ladder Result; stills | pass | result-loss.png (1688x780 = 844x390 @2x): `COINS FOR TRYING +10`; result-first-win-medal.png: `LEVEL 1 COINS +50`, `MEDAL · FIRST WIN +20`. Note: the Result shows one coins row named for its reason, not each line (LEVEL n / FLAMES / CHAMPION); the PRD parenthesis accepts this |
| A-381 no last step for POWER/CHARGE/SPEED, prices rise, gains shrink | test "goes on past the first steps without end" (prices rise to step 500, gains non-increasing to step 600, all family heroes + an unknown id) | pass | priceAt strictly rising; HEARTS capped at HEARTS_LIMIT 95 at 800 x s (gain +1 a step, does not shrink: by design, TASKS "HEARTS keeps one") |
| A-381 never NaN or Infinity in the match (kitOf) | test (steps 0..1e9, -5, NaN) + probe (1e300, Infinity, -Infinity, "12", null, {}) for dot, nova, gulp, champ_x | pass | probe: `kitOf extreme checked`, no BAD line; TowerScene.js:161 is the only match entry and goes through kitOf |
| A-381 old saves keep their steps | test "cleans the upgrades of a broken save" + probe | pass | probe: `old steps {"dot":{"power":3,"charge":2,"hearts":1,"speed":3},"zip":{"power":1,...}}`, normalize twice equal: `true` |
| A-381 links read old 4-digit forms, carry steps past 9 | test in "challenge a friend" + probe | pass | probe: `3313` -> 3/3/1/3, `0000` -> no upgrades, `12-3-1-10` -> 12/3/1/10, `9999-0-95-9999` ok, `0-0-96-0` -> null |
| A-381 Workshop still past step 9 | workshop-past-first-steps.png | pass | 1688x780; POWER `+9` pips, `LASTS 3.79 S > 3.84 S`, `3900`; `DOT IS STRONG`; `LEVEL 21`; nothing overlaps |
| A-382 at least 8 medals, each paid once | tests/awards.test.js (12 medals, unique ids, paid once, broken list cleaned) | pass | MEDALS.length 12; second win: `[["firstWin"], []]` |
| A-382 Result names a new medal | awards.test.js + still | pass | result-first-win-medal.png row `MEDAL · FIRST WIN +20` and the medal card on the right |
| A-382 old save gets earned medals | awards.test.js "a save from before the medals" + probe | pass | probe: old save with 10 steps gets `stronger`, coins 50 -> 130, once |
| A-382 shown in the hall | medal-shelf.png (paint only) | unproven (handoff) | medalShelf.js paints a shelf (medal-shelf.png, 12 medals, 5 won, counts under the rest); no scene places it yet: T-399 |

## Findings

- MAJOR (A-382 "shown"): a medal earned during a match but outside its result is paid without ever being named.
  `src/scenes/TowerScene.js:298` saves `foundEgg` in the middle of the match; `src/config/progress.js:530`
  (`const before = grantMedals(state);`) then grants SECRET FINDER before the match's own medals, so
  `summary.medals` leaves it out and the Result shows no row. STRONGER (bought in the Workshop, `buyUpgrade` at
  progress.js:671 does not grant) works the same way. tests/awards.test.js "gives medals earned between matches before
  the next one, without a row" locks this in. Until T-399 places the shelf, these 2 of 12 medals and their coins
  (60, 80) reach the child with no word anywhere. Fix idea: return `before` with the summary (or grant SECRET FINDER after
  the match) so the Result names it.
- minor: `src/config/progress.js:530` `before` is assigned and never read (dead variable; see the finding above).
- minor: a save whose `medals` is not an array (corrupt) is granted its earned medals and their coins again
  (`progress.js` `if (!Array.isArray(raw.medals)) grantMedals(state)`). Only a broken save; low impact.
- note: fixtures in tests/home, road, nextThing, workshop are given every medal so that medal coins stay out of their
  numbers. Allowed by the caller; it means those tests do not exercise medals.
- note: a new link with "-" (any step past 9) is rejected whole by an older build (documented in challenge.js header).

Verdict: A-380 pass, A-381 pass, A-382 pass for this branch's part (hall placement is the T-399 handoff), with 1 major
finding (silent mid-match/between-match medals) and no blocker.
