# T-69 round 4, code review (2026-12-19)

Result: pass. 0 blockers, 0 majors, 2 minors.
The round 3 finding (the bot freezes beside a crate) is fixed, with tests.

## Findings

### 1. minor: a local user name is still in one evidence log
- Where: `harness/evidence/T-69/try-0-baseline.log:163`.
- What: a home folder path has the Windows user name. The round 3 safety audit and the verifier (Try 2, 3 and 4) asked for this fix.
  `.gitignore` skips the file, but logs of T-67 and T-68 were committed all the same.
- Fix: replace the name with `[REDACTED]`, or do not commit this log.

### 2. minor: the new bot tests are slow single cases
- Where: `tests/towerMaps.test.js`, "bot on a crate top" and "bot at point blank", most of all on DEPOT (`warehouse`).
- What: each case builds a new world for every crate and start. The file takes about 15 s alone and 26 s in my full run (under 3 s in the baseline log).
  The slowest case took 1.1 s alone and 1.9 s in the full run. The Vitest limit is 5 s for each case and the repo does not change it.
  A slow CI machine could pass that limit and fail for no real reason. I saw no such failure.
- Fix: use one world for each map and call `resetRound` between starts, or give these cases a longer limit.

## Round 3 findings
| Finding | State |
|---|---|
| Bot freezes beside a crate (code 1, behaviour 1) | fixed: `aside` is cleared at 0.4 for PLUMB only, else when the bot has room. A side chosen on the same tick is not turned by `f.blocked` |
| SPIRE level 3, WHISPER, between the crate at x -19 and the wall | still there, logged in BUG-046 |

## Probe: still rival beside a crate
The bot and the rival start on the same side of a crate, the rival 1 to 2 from the crate centre, the bot within 0.8 of it. Count of starts with no hit in 10 s.
One world is used again with `resetRound` for each start. HEAD is commit a66a783.

| Map | HEAD: BLASTER, WHISPER, PUNCH, BOOMER (each) | HEAD: BOUNCER | Now: all five |
|---|---|---|---|
| TOWER | 976 of 1,208 | 258 of 1,208 | 0 |
| DEPOT | 1,934 of 2,416 | 258 of 2,416 | 0 |
| SPIRE | 727 of 893 | 90 of 893 | 0, but WHISPER 43 of 893 (the examples printed are the BUG-046 place) |

## Probe: free play
135 rounds with a moving player (3 maps, ranks 0, 3 and 5, 15 seeds). The bot won 107 (96 at HEAD). The longest time it stood still and
silent next to the player was 1.2 s (1.8 s at HEAD). No stall and no bad numbers.

## Checked and fine
- One constant (`RULES.muzzle`) feeds the bullet, the flash, the `ARMS[...].fire` start and `colDx`. All `spawnBullet` callers pass x and y.
  `tmp` and `view.muzzle` are gone from the tower code and nothing there still uses them.
- `ctx.crates` is now `shotCrates`. Its readers are `bounce`, `pierce` and the firework setup, which only read it. Walking still uses `crateBoxes`.
- `stepBullet` gives the surprises a changed height only in the 0.09 band above a crate. `mapEvents.onBullet` reads only `owner`, `x` and `y`.
- `bot.aside` is cleared in `resetRound` and when the bot loses sight of the rival.
- The knocked-out replay row keeps its tilt, with the same `moveLimp` as live play.
- BUGS.md has the legacy hand gap (BUG-041), the match allocations (BUG-042) and the replay tilt (BUG-040), as the task asks.
- T-69 edits stay in its owned files. The three `src/scenes` files that changed during this review hold creature id edits, not T-69 work.
- `git diff --check` shows no whitespace errors. The repo has no linter.
- `npm test`: 23 files, 380 tests pass. `tests/towerMaps.test.js`: 141 pass. The total includes cases of parallel WPs.
- The verifier log says the new cases fail when the start point or `colDx` is changed. I read that in report.md and did not rerun it.
- Not done here: no build (the verifier did, pass), no browser or phone run, and I did not look at the renders.

The probes ran on copies outside the repo.
