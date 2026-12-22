# T-69 round 3, behaviour review

Verdict: **passed**. Score **4.6 / 5**. 0 blockers, 0 majors, 1 minor.

The round 2 major (DEPOT firework crate) is fixed. The two round 2 minors are fixed. The fix for the second one brought
one new small fault: the bot can freeze beside a crate.

## How it was checked
- `npm test`: 23 files, 365 tests, all pass. I did not rerun the build (the verifier did, pass).
- Browser, port 5187, 844x390, headless Chrome: one full match on each map (intro, play, knockout, replay, next round, end),
  0 page errors. The hero shots again: bullet and flash at 0.75, 1.15 for all five heroes and PLUMB. The server was stopped.
- Headless comparison of HEAD, the round 2 file and the code now: the real `createTowerWorld`, a stub renderer, a seed.
  The scripts were outside the repo. Not done: no phone run.

| Case | HEAD | Now |
|---|---|---|
| Standing shot starts the DEPOT firework crate, 14 distances, BLASTER, WHISPER, BOUNCER, BOOMER (PUNCH) | 12 (14) of 14, every hero | the same |
| FLARE at that crate | to 2.7 units, and 12 to 14 | only from about 12 units, as BUG-043 says |
| TOWER mug, DEPOT chicken, level shot, PUDD | 0 of 6, 0 of 6 | 6 of 6, 3 of 6 (PUNCH 6) |
| TOWER chair and valve, SPIRE cuckoo, rope and bell | 6 of 6 | 6 of 6 |
| Bot with BLASTER, still rival on the same level, 4,389 start pairs: no hit in 15 s | 1,103 | 628. 8 DEPOT pairs got worse, the known BUG-046 |
| Bot close to a rival at a wall or a floor end (TOWER, BLASTER, 3,184 starts): no hit in 10 s | not run | 0 |
| Free play with a moving player, 450 rounds: bot still and silent next to the player for 1.5 s or more | 31 times | 14 times, longest 2.7 s |
| Knocked-out rig in the browser replay | not run | tips over to 1.45 on all three maps |

A player who hops, runs and hops, or fights gets about the same number of knockouts from the bot as before.

## Finding

### 1. Minor: the bot freezes beside a crate when a still rival is 0.4 to 0.57 away
- Where: `src/tower/towerWorld.js:463-464` (the turn), with `:427` (`if (!tooClose) bot.aside = 0`).
- What: the bot stands against a crate and the rival is 0.40 to 0.57 from it (to 0.80 with WHISPER). Every tick `aside` is cleared,
  then chosen again towards the rival, then turned round at once because `f.blocked` is true. So the bot pushes into the
  crate and does not move or shoot until the rival moves. Example: DEPOT level 0, both at x -1.55: the bot stays at x -1.0
  for the full 15 s with 0 shots.
- It is new in round 3. Round 2 had `else if (f.blocked)`; now it is `if (f.blocked || ...)`.
- How often: 253 of 4,530 starts beside crates with BLASTER, all with the rival 1.40 to 1.55 from the crate centre
  (round 2: 0 at these places). On one SPIRE crate (x -19, level 3) a bot with WHISPER that steps off the top also freezes.
- Why minor: on HEAD the bot also stood still there and missed (1,730 of 1,740 starts failed), and free play shows fewer silent
  spells than HEAD. Under 0.57 the player's BLASTER misses the bot too. From 0.57 to 0.80 a player can hit a frozen bot
  that holds WHISPER.
- Fix: do not turn a side that was chosen in this tick because of `f.blocked`:
  `if (!bot.aside) bot.aside = ...; else if (f.blocked) bot.aside *= -1;` then
  `if (!hasRoom(...)) bot.aside *= -1;`. On a patched copy the BLASTER cases go to 0 of 1,740 and the WHISPER cases from
  430 to 26 of 1,740. The narrow SPIRE place stays, because the bot turns 0.3 before the wall; log it or leave it.
  Add a case to "bot at point blank": a rival 1.5 from a crate centre and the bot against the crate.

## Round 2 findings
| Finding | Now |
|---|---|
| 1 DEPOT surprise (major) | fixed in `stepBullet`, with tests; also seen in the browser ("YOU POPPED FIREWORKS") |
| 2 Bot walks into the arena wall, or off a floor end (minor) | fixed, with tests |
| 3 `POINT_BLANK` for the BLASTER only (minor) | fixed: the limit uses the weapon speed |
| Code review 2, bot shoots into a crate | logged as BUG-046, open |

## Passed
- One muzzle for the bullet, the flash, the `ARMS[...].fire` start and `colDx`.
- `bot.aside` is cleared in `resetRound`.
- BUG-044 (player side), BUG-045 and BUG-046 are open in BUGS.md and need a decision. They are logged with a proposal.
- `harness/research/` does not exist in this repo, so there was no audit list. I used the map surprises, the secrets,
  the weapons, the bot and the replay as the list of actions.
- Save, network, empty data and back stack: T-69 does not touch them.
