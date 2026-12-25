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
| Rhythm | Ten levels are one chapter, one island, one map (2026-12-25, T-371): NEW MAP first, then better arms once, stronger rival three times, more arms twice, two rivals twice, a champion as the tenth | Owner: "each map has up to 10 levels" |
| One change per level | The kind of a level names its change: NEW MAP, BETTER ARMS, STRONGER RIVAL, MORE ARMS, TWO RIVALS, CHAMPION. Never the same name twice in a row | The player sees at once what is new |
| Order | Chapter 1 is fixed and shows every kind once; the next chapters are shuffled by their number | A known start, then no pattern to learn |
| Maps | Island 1 TOWER, 2 DEPOT, 3 SPIRE, then one made map per island (island k on map k). No going back to an old map | One island is one place to learn |
| A made map | 7 shapes, 3 looks, sizes, holes, ladders, furniture, all from the number. A map that breaks a rule is thrown away and rolled again | The rules are those of the hand-made maps: every floor can be reached, starts do not see each other |
| Arms | 11 weapons, two new ones with each BETTER ARMS level (TWIN, PUNCH, LANCE and FIREFLY are new in the game). Then marks II to V | "better arms" and "even more arms" are different things |
| BETTER ARMS | Both sides start every round with the first new weapon in hand | Else most rounds end before anybody finds it |
| Rival strength | Grows fast at first, then slower, and never past `POWER_MAX`. Robots of levels 1 to 9 are 0.8 under the curve and may go under ROOKIE (`POWER_MIN` -1, NOVICE). A NEW MAP level is a little easier | Owner, 2026-12-25: "just a bit easier"; +12 points of first-try wins (`harness/evidence/T-371/`) |
| Two rivals | 2 hits each, 3 each from chapter 4 on | With 5 hits each nobody wins (numbers in `harness/evidence/T-330/report.md`) |
| Champion | One on odd islands: 6 hearts, +1 every 4 islands. Two on even islands: 4 + 3 hearts, together +1 every 4 islands. Power: the curve + 0.5 | Owner: "last level the strongest one (sometime one fighter sometimes two)"; beaten by coming back with upgrades |
| Losing | Each loss on a level makes its rivals a little weaker, up to 6 times, until it is beaten. First they lose skill, then hits: down to 3, or 1 each for two rivals. A champion eases once: power only, never hearts | Nobody is stuck for ever on levels 1 to 9; upgrades are the way past a champion |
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
