# T-366, what became of the findings of panel round 4

Round 4 judged commit 1149146: code passed (4 minors, safety audit clean), behaviour passed with 4.8 (1 minor), product passed with 4.5
and 4.7 (2 minors), the visual rubric had an average of 2.9 but failed by one star row (text size and contrast, 2 of 3: the "+2" on the
ball MORE of Result, 3.7 to 1; 2 minors).

| Finding | Fix |
|---|---|
| Visual 1 (the row that failed): "+n" on the ball MORE | A dark ball behind the number: 7.6 to 1 or more behind the number at 844x390. The dev state `result/more` is now a match that can happen: the tenth win with DOT, on level 10, at 29 stars |
| Visual 2: with LESS FLASHING the way out of Result is a hard cut | The 150 ms cross-fade between Result and a menu page, both ways (filmed: Result to Home, to the map, to the book and back). Around a match it stays a cut; `lobby.md` 5 and `DESIGN.md` say so |
| Product 1: the bubble names an old gift before the one just won | What the last match gave comes first, then older things. It is known until the app closes and is not kept in the save, on purpose |
| Product 2: two numbers for the same way (3 LEVELS TO GO, 2 LEVELS BEFORE IT) | The ticket says LEVELS TO GO too, from the same function as the bubble and Result |
| Behaviour 1: after PUT IT ON the bubble of Home still counts to that gift | It says the new line from its first frame |
| Code 1: a finger that rests on the hero while another opens a tab | The page lets go of it |
| Code 2: PUT IT ON of a ticket on ROAD, and the phone refuses the save | The hero page opens and says NOT SAVED ON THIS PHONE |
| Code 3: four rules without a test | A test each: a touch while an action waits, the size of the words on the two small keys, the lines on a locked ticket (not true: round 5 found this one missing, see `fixes-round-P5.md`), what the bubble says before it turns |
| Code 4: two rules written twice | `wayTo` lives in `config/gifts.js` and is read by the bubble, Result and its tests; NOT SENT is one constant of the kit |

A gain of that last one: the bubble now leads to the tile of the new toy, colour or design and lights it, as Result and ROAD do.

Checks: 1778 of 1778 tests, build passes, design lint 0 findings, text fit at 800x360 on the changed states 0 findings, the changed pages
looked at in 800x360, 844x390 and 891x411, a level won in the running game with PUT IT ON and the way home.
