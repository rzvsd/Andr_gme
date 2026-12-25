# T-366, what became of the findings of panel round 2

Round 2 judged commit 6f2b810: code passed (5 minors), behaviour passed with 4.6 (4 minors), visual rubric 2.5 with 2
majors, product 4.3 and 4.5 with 1 major. Three builders fixed them at the same time; the parts were joined afterwards.

| Finding | Fix |
|---|---|
| Product 1 (major): NEXT GIFT on Result was not the next gift | Result and the bubble of Home ask one rule, `nearestPrize` in `config/nextThing.js`: the gift that needs the fewest wins. Beat level 9 with 41 stars: "1 LEVEL TO GO, HERO · NAP". A champion says COMING NEXT, it is no gift |
| Visual 1 (major): the name of a new superpower was nearly unreadable | The foot of the window is dark behind NEW POWER and the name; a test holds both words at 4.5 and 3 to 1 for all eight colours of the glasses |
| Visual 2 (major): the tabs of BOOK in another type at 800x360 | Every tab is as wide as its word needs, always 16 px in the display font |
| Visual 4, 10: the new hero jumps once, and comes out of black with LESS FLASHING | It comes alive in the pose and size of its picture and is lit from its first frame |
| Visual 5: the next hero black on two pages | In its own colours on Result and at the end of the road; the dark shape is gone from the code |
| Visual 6: clock hands out of the head of the rival | The picture behind the rival has no hands and no hour marks |
| Visual 3, 7, 8, 9: counts, water, stars, edges in the book | Counts 4.5 to 1 or more; the island picture holds all its water; stars beside the coins on every page but Home; soft shelf ends, six cards end at 840, arrows and tags clear |
| Visual, idea: a hero laughs after a lost match | It breathes, blinks and looks around, no more |
| Behaviour 1: a lit PLAY AS takes no tap for half a second | A tap on a lit key counts and ends the show |
| Behaviour 2: Result says LEVEL 5 and starts the tutorial | THE TUTORIAL AGAIN there too |
| Behaviour 3, code 2: PLAY ON IT does two things | It starts a free duel on the map, on Result and on the road |
| Behaviour 4: a double tap buys two steps | The second tap of a double tap buys nothing |
| Product 2: NEW MAP leads to a page with another map chosen | The bubble opens FREE DUEL with that map chosen, and it says NEW |
| Product 3: a line of the bubble never goes away | After every third match it leaves out all that is new; the dots stay |
| Product 4: nothing but stars on TODAY after the road | PLAY DAILY names stars and coins, coins alone when the road is done; the goals count how many are done |
| Product 5: two things called ROCKET | The cards are HONEY ROCKET and GALAXY VOLCANO |
| Product 6: NEW MAP means two things | The kind of a gift is DUEL MAP |
| Product 7: the first champion is a ROOKIE | A champion shows its hearts and its map, no rank |
| Product 8: the answer to a friend's challenge is the smallest line | YOU BEAT IT or NOT BEATEN YET on a line of its own; the main key is CHALLENGE · SEND IT BACK or TRY AGAIN |
| Product 9: the lightning stands for three things | The bubble shows the sign of the superpower; the best streak is steps up to a star |
| Product 10: leftovers | PLAY beside SHARE after a lost Daily; LEVEL n under PLAY; MAKE A TOY BIGGER is a key to the toys; UPGRADE of the next hero is a look |
| Code 1: a long map name leaves the ticket | Every line stays inside at all three sizes |
| Code 3, 4, 5: rests of code and documents | Gone; the design check reads the three files of the book; the handoff file is deleted, what still counts is in `PRD.md` and `TASKS.md` |

Found while joining: five rows in YOU GOT stood too close at 800x360. With many rows the words YOU GOT give them their place.

Kept on purpose: the ideas of the product review (a picture of "my hero" to share, trying a locked hero, a small road for
each hero, stars after the road, a feast at the end of an island). They are for the owner to choose.
