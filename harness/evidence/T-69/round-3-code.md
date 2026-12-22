# T-69 round 3, code review (2026-12-19)

Result: pass. 0 blockers, 0 majors, 1 minor.
The round 2 major (DEPOT firework crate) is fixed inside the owned files.

## Finding

### 1. minor: the point-blank walk still gets stuck at a crate when the rival stands 1.4 to 1.8 from the crate centre
- Where: `src/tower/towerWorld.js`, `botInput`: `if (!tooClose) bot.aside = 0;` together with the branch `if (!aimed && level)`.
- What: the bot walks through the rival, meets the crate and stays there. It does not shoot while the rival stands still.
  Example: TOWER level 1, crate at x -17, rival at -18.5, bot at -19. The bot stops at -18.0 at tick 25 and is still there at tick 119.
- Why: `aside` is cleared when the rival is 0.4 or more away, but the walk must go on until `pointBlank` (0.53 to 0.8, by weapon).
  At the crate `vx` is 0, so `aside` starts again from `f.facing`, which points to the rival and away from the crate.
  Then `f.blocked` turns it round, into the crate. This repeats on every tick.
- How often: with a still rival at 1.0 to 2.0 from the crate centre, no hit in 15 s in these starts.

| Map | BLASTER | BOOMER | BOUNCER | PUNCH | WHISPER |
|---|---|---|---|---|---|
| TOWER | 67 of 712 | 47 of 712 | 67 of 712 | 47 of 712 | 147 of 712 |
| DEPOT | 133 of 1,423 | 93 of 1,423 | 135 of 1,423 | 86 of 1,423 | 308 of 1,423 |
| SPIRE | 53 of 534 | 38 of 534 | 55 of 534 | 38 of 534 | 132 of 534 |

- Why minor: it is not a regression. Before T-69 the BLASTER bot missed in 712 of 712 of the TOWER starts. The bot shoots again when the
  rival moves a little. In 120 matches of free play (40 for each map) the bot was never held at a crate like this for more than 0.02 s.
- Fix: clear `aside` at 0.4 only for PLUMB (`if (vertical && !tooClose)`), and for the other weapons clear it when the bot is `aimed`.
  On a copy this brings every cell of the table to 0, except WHISPER on SPIRE (38 left). My other probes gave the same results as before.
  I did not run the test suite on that copy. Add a case to "bot at point blank": rival 1.5 from a crate centre, bot 0.5 farther out.

## Round 2 findings
| Finding | State |
|---|---|
| 1 DEPOT firework crate (major) | fixed in `stepBullet`, no edit outside `owns`. BUG-043 is closed and names the FLARE limit |
| 2 Bot shoots into a crate without end | logged as BUG-046 |
| 3 No turn at the arena wall | fixed (`hasRoom`), also at floor ends, with tests |
| 4 `POINT_BLANK` fits the BLASTER only | fixed: the limit comes from the weapon speed, with a WHISPER test |

## Checked and fine
- Firework crate, 3 heroes, 9 distances: BLASTER, WHISPER, BOUNCER, BOOMER 24 of 27, PUNCH 27 of 27. The 3 others start behind the crate
  at x -9, which stops the shot (PUNCH goes through it). FLARE 0 of 27, as BUG-043 says.
- `stepBullet` gives the surprises a changed height only when the bullet is in the 0.09 band above a crate. The real bullet does not change.
- 704 starts on open floor, at walls and at floor ends (levels 0 to 3) for each of 5 weapons, bot 0 to 1.5 from a still rival: the bot hit in all of them.
- Free play with a moving player, 135 matches (3 maps, ranks 0, 3, 5): the bot won 62 (49 with the old code).
- One constant (`RULES.muzzle`) feeds the bullet, the flash, the `ARMS[...].fire` start and `colDx`. All `spawnBullet` callers pass x and y.
  `view.muzzle` has no caller left. `aside` is cleared in `resetRound`. The knocked-out replay row keeps its tilt.
- The new tests fail when the start point or `colDx` is changed (try-3-verify-mutations.log, read, not rerun).
- T-69 edits stay in its owned files. `origin/main_2` is an ancestor of HEAD. `git diff --check` is clean. The repo has no linter.
- `npm test`: 23 files, 365 tests pass; `tests/towerMaps.test.js`: 132 pass. The total includes cases of parallel WPs.
- `try-3-hero-sheet.png`: bullet and flash at one height for the 5 heroes and PLUMB. They show above the drawn hand (BUG-041, accepted).
- Not done here: I did not rerun the build (the verifier did, pass), and I did no browser or phone run.

The probes ran on copies outside the repo.
