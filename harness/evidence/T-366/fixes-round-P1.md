# T-366, what became of the findings of panel round 1

Round 1 judged commit 50a3960: code 1 major, behaviour 4.4 with 2 majors, visual rubric 2.2 with 5 majors, product 3.8
with 8 majors. Five builders fixed them at the same time, one part of the menu each; the parts were joined afterwards.

| Finding | Fix |
|---|---|
| Product 1, visual 1: Result lists gifts as words, blank panels | A page of the rewards: YOU GOT with stars and coins on rows of their own, every gift as a picture with its name, the first one wrapped and popping open, the others under the hero; without a gift the next one in its ring (`ui/resultParts.js`) |
| Product 2, visual 1c: the new hero leaves a black card | It shrinks into the sign of its superpower, which stays there with its name, and pops up on the stage; no dark shape at any moment |
| Visual 2, 9: cut title, guest on the panel | The title fits its column at all three sizes; the pair stands further left |
| Product 5: a lost Daily leads nowhere | PLAY goes on with the next level, SHARE is small; Home says DAILY PLAYED / NEW TOMORROW |
| Product 3, 4, 9, 10 and visual 3 on TODAY and the map | ALL GOALS DONE and NEW TOMORROW apart; ONE TRY A DAY and UPGRADES ARE OFF; WIN 3-0: ALL 3 FLAMES; every gift with its kind; small words at 5:1 or more on real pixels; the picture ends where the words begin |
| Product 6: the bubble repeats itself from day ten | It never says what TODAY or PLAY says; the nearest prize counted in wins, always one; four simulated weeks (6 seeds): no line stands longer than 6 matches for a child who follows it |
| Product 6: designs were named nowhere | The tickets of levels 10, 20, 30, 50, 70 and 100, their round windows on the map, the end of the road and Result name them (`config/gifts.js`, one list for all) |
| Product 7, 11: words | MATCH, ROBOT, HOME, TROPHIES, TO GET IT, PUT IT ON, LESS FLASHING, MAKE A TOY BIGGER; every rule of the cards and all eight powers read again |
| Product 8 and visual 4, 12: the book is small, dark and half empty | A lit bookcase, six cards of 104 px on a shelf, every word 12 real px or more, cards not won yet in the colour of their hero with a count |
| Product 12, 13: counts of heroes, robots that do nothing | The shelf counts as the hall does, a moon counts the nights; a tap on a robot answers |
| Visual 3 in the hall, 6, 7: grey names, two kinds of main key, five green keys | 5.27:1 at the worst spot; one main key for all pages (`ui/mainKey.js`); prices are soft, one green key per page |
| Visual 8, 10, 11 | NOW and BEST inside their panel; stand-ins in the tint of the hero; full from the first frame with LESS FLASHING |
| Behaviour 1, code 3: PLAY in the hall starts a hidden mode | Always the next level, and the key says which: LEVEL 5 · AS DOT |
| Behaviour 2: the music of Result stays in the menu | Every place of the menu tree plays the menu music, by one rule, with a test over all places |
| Behaviour 3 to 7 | THE TUTORIAL AGAIN; the date is read once a minute; what no page has paid is paid on Home; PLAY AS ZIP counts as seen; no hero on black outside the closing circle |
| Code 1: heroes of an old save announced as won | The migration gives them without a word; test with a save of the released build |
| Code 2, 4, 5, 6 | Every save is a change to the stored save; dead code and `cardGlyph.js` gone; one large light kept; one rule each for the coins of a level, the order of the heroes, the next gift of the levels and putting a gift on |
| Code 7, 8 | Folder paths, dates and times out of the public evidence of this run; the docs say what the game does |

Kept on purpose: ROOKIE and CHARGE as words. Left for later (ideas, not faults): a picture of "my hero" to share, trying a
locked hero, a small road for each hero.

Checks after joining: 43 files, 1596 tests pass; build passes; `lint:design` 0 findings (three files more are read);
text fit at 800x360 on 52 page states: only the known kinds (a road that runs out of the screen, dialogs over a dimmed page).
Not checked: a phone, a graphics card, frame times.
