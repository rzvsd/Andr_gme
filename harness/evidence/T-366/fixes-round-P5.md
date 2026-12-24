# T-366, what became of the findings of panel round 5

Round 5, the last, judged commit 3004a7f and passed in all four parts with no blocker and no major: code (2 minors, safety audit clean),
behaviour 4.7 (2 minors), visual rubric 2.9 (2 minors), product 4.6 and 4.7 (1 minor). The minors were fixed afterwards. That small change
was not judged by the panel; one fresh reviewer checked it (`review-after-P5.md`: pass, 2 minors, both fixed below).

| Finding | Fix |
|---|---|
| Behaviour 1: a gift put to use on ROAD is still called new on Home | Its ticket marks it as seen, as Result does |
| Behaviour 2: a toy that one finger moves is lost when another finger goes on to the next hero | The page lets go of it first: the toy stays on its own hero, where it was moved to |
| Visual 1: from level 1000 on the number on the last ball of STAR ROAD is weak (4.1 to 1) | The dark of the ball MORE stands behind it (the reviewer measured 8.7 to 1); dev state `road/doneFar` |
| Visual 2: NOT SAVED under the name of a toy that is saved | It stands under the name of the hero |
| Product 1: 2 LEVELS TO GO beside a lock that opens after one win | A locked level with no gift and no champion says OPENS AFTER LEVEL n. The way to a gift or a champion counts as before |
| Code 1: eight breaks that no test catches | A case each. One of them, the lines of a locked ticket, was wrongly listed as tested in `fixes-round-P4.md` |
| Code 2: two texts that say what the code does not do | ROAD reads `wayTo` too; the list at the top of `nextThing.js` names the gifts of the last match first |
| Review after P5, 1: lines without a test | A case each (the dark on the last ball; the ball MORE and the way out of the hero page while a finger holds the hero); each fails when its line is taken out |
| Review after P5, 2: three texts not quite true | Corrected (`LevelsScene.js`, `lobby.md`, `dev/screens.html`) |

The last two rows, tests and texts only, were made after that review and checked by the builder alone.

Checks on the final state: 1789 of 1789 tests, build passes, design lint 0 findings.
