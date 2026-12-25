## Try 1
harness:verifier · 2026-12-25 08:50 UTC · branch claude/project-thread-krrxq8 · HEAD dd51a96 · changed: none (verifier logs are git-ignored)

Task T-370 (stream L), round 1. Commits df46bec, dd51a96 on 0410391.

| Check | How run | Result | Evidence |
|---|---|---|---|
| npm test | `npm test` | pass | harness/evidence/T-371/try-1-test.log: "Test Files 44 passed (44) · Tests 1797 passed (1797)" |
| npm run build | `npm run build` | pass | harness/evidence/T-371/try-1-build.log: "built in 4.51s", exit 0 |
| Owned files only | `git diff --stat 0410391..HEAD` | pass | src/config/levels.js, src/tower/botRanks.js, src/ui/levelGlyphs.js, tests/islands.test.js (new), tests/levels.test.js, tests/progress.test.js (hunks only in describe "the level ladder" + one import line), harness/evidence/T-371/ |
| PRD contract: levelFor shape, champion { island, count }, CHAPTER 10 | read diff + tests/islands.test.js | pass | levels.js makeLevel keeps every field, adds `champion` (null off level 10); CHAPTER 10; LEVEL_RULES 3 |
| Consumers of level fields (levelFor, easedLevel, rivals, kind, KINDS, backArms/backDuo, levelRank, powerName, powerParams) | grep src/ | pass | no reader of backArms/backDuo left; towerWorld.js:189-201 reads hearts and power per rival (two champions with 4+3 work); powerParams/levelRank/powerName/rivalWorld clamp power under 0; challenge.js:71-76 accepts 2 champions; try-1-powerparams.log: NOVICE row has the same keys and blends into ROOKIE at 0 |
| A-370 one map per island, champion on level 10, 1 on odd / 2 on even islands, islands 1-1000 | tests/islands.test.js in `npm test` | pass | try-1-test.log (islands.test.js passes); championCount(chapter)= chapter%2===1 ? 2 : 1 (chapter from 0 = island 2, 4 ...) |
| A-371 levels 1-9 about +10 points, before and after | sim/run.mjs, islands 1,2,3,5,8,10,15,20,30,50, 6 seeds, offset -1; before re-run on worktree /tmp/before (0410391) | pass | try-1-levels-before-summary.log "351 / 540 = 65%"; try-1-levels-after-summary.log "417 / 540 = 77%" → +12 points (builder: 66% → 78%). Island 10 (61%) and 20 (65%) got harder than before; per-line results differ from builder raw (5/540 and few lines identical) though my reruns are deterministic |
| A-372 island 1 | sim/champ.mjs islands [1,2,5] seeds 10 | pass | try-1-champ-1-2-5.log: arrive 0/10, after 10/10; identical line by line to builder raw F-a (builder 30 seeds: 2/30, 28/30) |
| A-372 island 2 | same | fail | expected ≥50 of 100 with upgrades / saw after 4/10 (builder 10/30 = 33%); without 2/10 (builder 4/30) ok; eased once try-1-champ-2-ease1.log 4/30 ok |
| A-372 island 5 | same | fail | expected ≤15 of 100 without the island's upgrades / saw arrive 8/10 (builder 16/30 = 53%); not a coins question: the champion is too weak |
| A-372 islands 10, 50 | builder champions.txt only (not re-run) | fail | expected ≥50 of 100 with upgrades / saw 0/30 on both (builder data; not re-run by verifier) |
| A-372 sample size | read champions.txt | fail | expected 100 matches per island / saw 30 |

Verdict: A-370 pass, A-371 pass, A-372 fail (holds on island 1 only). Task T-370 not done as written.
Findings: major - island 5 champion won 53% without upgrades (levels.js:89-92 hearts 6+floor(ch/4), CHAMPION_POWER 0.5): breaks the ≤15 bound regardless of stream C. major - A-372 "with" bound fails on 2, 10, 50; depends on stream C's endless tracks, not proven here. minor - harness/design/level-ladder.md:15 still says 3 maps a chapter and back-to-old-map; minor - levels.js:84 cites harness/evidence/T-372/ (data is in T-371); minor - builder raw level lines are not reproducible line by line (aggregates are).
