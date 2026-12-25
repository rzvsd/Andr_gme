# T-350: hero hall, superpowers, workshop, level map

Brief: `harness/design/hero-hall.md`. Branch `claude/project-thread-68to8e`, from `main_2` at 379e75f.

## Try 1 (2026-12-23)

| Check | Result |
|---|---|
| Tests | 24 files, 872 tests, all pass |
| Build | `npm run build` passes |
| `npm run lint:design` | 0 findings; the hall, the workshop, the level map and the free duel are now in its list |
| Screens | Home, hall, workshop, level map, free duel, Result seen at 844x390, 800x360 and 891x411 (`shots/`) |
| Play through | A real browser with touch: every door and BACK, an upgrade bought, a level started, the Result, the walk on the map, the hall with a new hero. No page error |
| Powers | All eight used in a real match in the browser |
| Old save | Keeps its heroes, stars, toys and levels, and gets the coins of its beaten levels (`tests/progress.test.js`, `tests/powers.test.js`) |
| Drawing time of one frame, 844x390 at 2x on the PC | Home 4.2 ms, hall 4.5, workshop 3.4, level map 3.6 (median); 5 to 8 ms at the 95th percentile |

### Do the powers help, and does none win alone?
Rounds played by the computer for both sides (`sim.js.txt`). The number is how many of 100 rounds the hero wins.

| Against the lowest robot, no upgrades (210 rounds each) | |
|---|---|
| no power | 33 |
| Nap / Dot / Clunk / Ray / Gulp | 50 / 58 / 60 / 60 / 60 |
| Nova / Zip / Hoop | 67 / 71 / 71 |

| Against LEGEND (90 rounds each) | no upgrades | all upgrades |
|---|---|---|
| Dot | 54 | 87 |
| Clunk | 18 | 72 |
| Nap | 6 | 47 |
| Gulp | 61 | not run |

With two extra hearts a full hero won 94 to 100 of 100, so HEARTS gives one at most. Clunk and Nap are weak against the
strongest robots; a person aims a power better than the test player does, so this waits for real play.

### Not proven
- The rounds are played by the robot brain, not by a person.

### Open
- The owner's yes to merge into `main_2`: a merge publishes the game.
- The owner's play verdict.
