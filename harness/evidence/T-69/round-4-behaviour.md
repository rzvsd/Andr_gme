# T-69 round 4, behaviour review

Verdict: **passed**. Score **4.8 / 5**. 0 blockers, 0 majors, 1 minor.

The round 3 minor (the bot freezes beside a crate) is fixed. I found no regression in the weapons, surprises, secrets,
replay, pause or match end.

## How it was checked
- `npm test`: 23 files, 380 tests pass. `tests/towerMaps.test.js`: 141 pass. I did not rerun the build (the verifier did, pass).
- Headless comparison of HEAD and the code now: the real `createTowerWorld`, a stub renderer, a seed. The scripts were outside the repo.
- Browser, port 5187, 844x390, headless Chrome, an idle player, rank 5 bot: 0 page errors. Pause stops the world. SPIRE ran from the
  intro to the game over scene (3 rounds). DEPOT played 2 full rounds. TOWER stayed in round 1 (see below). The server was stopped.
- Not done: no phone run.

| Case | HEAD | Now |
|---|---|---|
| Bot near a crate, wall or floor end, still rival 0 to 1.1 away, 5 weapons, 33,930 starts: no hit in 10 s | 20,593 | 38 (all WHISPER on SPIRE level 3, logged in BUG-046) |
| Free play, moving player, 360 rounds each: bot still and silent within 2 units for 1.5 s or more | 18 times, longest 2.5 s | 3 times, longest 1.6 s |
| Same rounds: knockouts by the bot / by the player | 197 / 89 | 218 / 92 |
| Standing shots from all floors, 7 weapons: sprinklers, bell, chair, mug, chicken, forklift, cuckoo | all start | all start, counts close to HEAD |
| DEPOT firework crate, BLASTER, WHISPER, BOOMER, BOUNCER, PUNCH | 20, 20, 20, 40, 51 | the same |
| DEPOT firework crate, FLARE | 15 | 10 (logged in BUG-043) |
| Idle player at the spawn, ranks 0 and 5, 144 rounds: no knockout in 150 s | 55 | 56 |
| Knocked-out rig in the browser replay (DEPOT, SPIRE) | not run | tips over to 1.45, as in play |

The idle player on TOWER: the bot walks at random and can miss a silent player for minutes. HEAD does the same, so it is not from T-69.

## Finding

### 1. Minor: the PLUMB bot can step off a floor end just before it fires
- Where: `src/tower/towerWorld.js:437-449` (the last slow step to the column).
- What: when the column is at a floor end, the bot walks past the edge, falls to the rival's level and has no PLUMB shot there.
  Example, SPIRE: rival at -19.4 on level 1, bot at -16.4 on level 2. The floor ends at -18 and holds a fighter to -18.3. The bot
  stops at -18.33 and falls. HEAD stopped at -18.26 and fired.
- How often: 4,004 starts one level apart, no hit in 15 s: 6 now, 2 on HEAD. At the example place 13 of 30 seeds had no hit in 30 s (HEAD 0 of 30).
- Why minor: few places, one weapon, one map. HEAD could fall off in the same way at other places.
- Fix: do not take the slow step when `floorUnder(f.x + step, f.y)` is empty. Or log it next to BUG-046.

## Round 3 finding
| Finding | Now |
|---|---|
| 1 Bot freezes beside a crate (minor) | fixed: a side chosen on this tick is not turned by an old crate stop, with 6 tests |

## Passed
- One muzzle (`RULES.muzzle`) for the bullet, the flash, the `ARMS[...].fire` start and `colDx`. The hero sheet shows it for 5 heroes and PLUMB.
- No NaN positions and no bot that stands still for 10 s in free play.
- BUG-041, 042, 044 (player side), 045 and 046 stay open in BUGS.md. BUG-044 and BUG-045 need a decision by the owner.
- `harness/research/` does not exist in this repo, so there was no audit list. I used the surprises, secrets, weapons, bot and replay.
- Save, network, empty data and back stack: T-69 does not touch them. The switch from a match to the menu gave no page error.
- `src/scenes/TowerScene.js` and `versusHeroLayer.js` changed during this review. They belong to another WP. I did not review them.
