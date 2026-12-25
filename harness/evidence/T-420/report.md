# T-420: gentle start, island climb, hero strength

## Try 1
Owner, 2026-12-25: robots too strong from the start; they must grow as the ladder climbs; heroes must get stronger with
new heroes, designs and weapons.

### Why it was too hard
- Rival power followed 9n/(n+100): fastest at the start. Level 3 (STRONGER ROBOT) was already ROOKIE.
- The tuning sims (T-371, T-399) played the human side as the robot curve minus 1: a "player" whose aim climbs with the robot.
- New heroes started at no upgrades; designs and weapons gave the player nothing.

Baseline, fixed player skill (robot brain at 0 / -1), old ladder: `base-p0-*.txt`, `base-pm1.txt`. A power -1 player won
level 1 13 / 30, level 3 5 / 30, level 9 7 / 30.

### What changed
- `botRanks.js`: TRAINEE (power -3): first shot after 1.1 s, lets half its chances pass, sees 5.5, shoots 9, loses the player
  for 4.5 s, never dodges. Names TRAINEE / NOVICE show on the tickets.
- `levels.js`: power = islandBase(island) + 0.11 per level inside the island (+0.3 STRONGER ROBOT, -0.1 NEW BLASTERS, -0.6
  each of two); islandBase -3, ROOKIE about island 10, HUNTER about island 20; levels capped at RANGER, champions at
  LEGEND; past that robots grow in hearts (3 / 4 of the hearts the expected player bought). Island 1: 3 then 4 hearts;
  island 2: 4. Eased levels go down to TRAINEE before losing hearts (0.5 power a loss). LEVEL_RULES 4.
- `heroStrength.js` (new): later heroes +1/+1/+2/+2 hearts, beaten champions +2 and one more per 3 islands, +1 heart per two
  designs won; `matchSteps` puts them in the HEARTS steps so challenge links carry them.
- `powers.js`: `stepsOf` gives every hero at least 3 / 4 of the best other hero's steps (fair start); `ownSteps` is the save.
- `levels.js` `hand` + `towerWorld.js`: from level 2 the player starts each round with the newest blaster the ladder has
  given; robots start with the BLASTER (NEW BLASTERS levels still hand everybody the new one).
- Workshop HEARTS number includes the bonus hearts.

### Result (sim player of fixed skill, model kit + bonus hearts, 30 matches each): `v2-*.txt`
| player | islands 1-5 normal levels | champion 1 | champion 2 | champion 3 | champion 5 | champion 10 | champion 16 |
|---|---|---|---|---|---|---|---|
| power -2 | 29-30 / 30 | 21 | 12 | 27 | 24 | 26 | 12 |
| power -2.6 | level 3: 30, level 9: 29 | 11 | 14 | 21 | 13 | 9 | |
| power -1 | | 30 | 28 | 30 | 30 | 30 | 30 (champion 26: 23) |

### Checks
- `npm test`: 52 files, 1889 tests pass. `npm run build`: passes.
- Stills (844x390) in `stills/`: level 31 with PUNCH in hand and 8 hearts, Gulp's Workshop at a fair start with 9 hearts,
  island 1 ticket "2 X TRAINEE". No page errors.

### Limits
- The sim player is still a robot brain with perfect aim: real children will win less. The owner's hand play (A-423) decides.
- Late islands may now be easy for a strong player; the caps and heart growth are single constants in `levels.js`.
