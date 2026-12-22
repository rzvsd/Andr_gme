# Design brief: the level ladder (Blind Duel)

Owner, 2026-12-22: "maps - we need probably with each level: new map, better arms, strong adversary, even more arms,
maybe even 2 adversary, even same map we used but this time more arms or more adversary and so on. we can continue till
close to 100. or 500. or 10000", and "in an automated way". Task T-330. Lane: ship.

## What it is
Level 1, 2, 3 and on, with no end. No level is written by hand. `levelFor(n)` in `src/config/levels.js` makes level n
from rules, and `src/tower/mapMaker.js` draws its map. The same number gives the same level on every phone. So a save
holds only the best result of each level beaten, and a challenge link holds only the number.

## Decisions (Claude, 2026-12-22)
| Question | Decision | Why |
|---|---|---|
| Rhythm | Ten levels are one chapter: 3 new maps, better arms, stronger rival, more arms, two rivals, back to an old map (twice), a champion as the tenth | Every change the owner named comes in every chapter; the champion gives each chapter an end |
| One change per level | The kind of a level names its change: NEW MAP, BETTER ARMS, STRONGER RIVAL, MORE ARMS, TWO RIVALS, CHAMPION. Never the same name twice in a row | The player sees at once what is new |
| Order | Chapter 1 is fixed and shows every kind once; the next chapters are shuffled by their number | A known start, then no pattern to learn |
| Maps | Levels 1 to 10 use TOWER, DEPOT and SPIRE. Then every chapter brings 3 made maps | The hand-made maps teach the game |
| A made map | 7 shapes, 3 looks, sizes, holes, ladders, furniture, all from the number. A map that breaks a rule is thrown away and rolled again | The rules are those of the hand-made maps: every floor can be reached, starts do not see each other |
| Arms | 11 weapons, two new ones with each BETTER ARMS level (TWIN, PUNCH, LANCE and FIREFLY are new in the game). Then marks II to V | "better arms" and "even more arms" are different things |
| BETTER ARMS | Both sides start every round with the first new weapon in hand | Else most rounds end before anybody finds it |
| Rival strength | Grows fast at first, then slower, and never past `POWER_MAX`. A NEW MAP level is a little easier | Level 10000 must stay possible |
| Two rivals | 2 hits each, 3 each from chapter 4 on | With 5 hits each nobody wins (numbers in `harness/evidence/T-330/report.md`) |
| Champion | 6 hits, 7 from chapter 6 on | The only place where a rival has more than the player. Each extra hit counts a lot |
| Losing | Each loss on a level makes its rivals a little weaker, up to 6 times, until it is beaten. First they lose skill (and a champion its extra hits). When there is no skill left to lose, they lose hits: down to 3, or 1 each for two rivals | Nobody is stuck for ever, also not on level 1 |
| Result | Flames: 3 for 3-0, 2 for 3-1, 1 for 3-2 | The star already is the Star Road currency |
| Home | PLAY goes to the next level. LEVELS opens the ladder; a map chip chooses a free duel | One main action, as before |
| Links | Version 2: `2.<rules>.<level>.<ease>.<creatures>.<score>.<rounds>`. Version 1 links stay as they are | Links already sent must keep working |

## The rule about changes
A level that people shared must not change under them. `tests/progress.test.js` holds a number made from 308 levels and
their maps. When a rule change breaks it, raise `LEVEL_RULES`: a link made with other rules then opens plain Home
instead of another duel.

## Open
- The owner's play verdict, and a run on the phone.
- The names BETTER ARMS, STRONGER RIVAL and so on are the first choice, easy to change in `KINDS`.
