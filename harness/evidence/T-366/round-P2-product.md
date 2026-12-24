# T-366, panel round 2, product review (a child, a parent, a maker of mobile games)

Result: **fail** (0 blockers, 1 major, 9 minors)

- Would a child like and understand it: **4.3 of 5** (round 1: 3.8). It is led well from match to match. One large promise is wrong too often (1).
- Does it look like a professional game: **4.5 of 5** (round 1: 4.0). Result is now one of the best pages.

Both scores are high enough. The one major keeps the round from passing; it is one rule in one function.

Judged at commit 6f2b810 in the running game at 844x390 with real touches (Result and TODAY also at 800x360 and 891x411). Matches were ended through the
match's own `finish()`, so the score was set by hand and all that follows is real. Later days were made with `recordMatch` and `buyUpgrade`: six matches a
day, one of them the Daily, 65 of 100 won. The names in brackets are pictures in the reviewer's folder; they are not in the repository.

## The findings of round 1
| Round 1 | Now | Seen |
|---|---|---|
| 1 Result hides what was won | gone | Level 10 won with 61 stars gives NAP, STRIPES, ICE and 2 cards: all named, all with a picture, each opens its page [v3-844-many]. PUT IT ON puts it on [b3-01] |
| 2 A new hero leaves a black card | gone | The sign and the name of its superpower stay there [b5-03-L3-zip]. No dark shape in the stills between |
| 3 Two texts on each other in TODAY | gone | At all three sizes [v3-800-, v3-844-, v3-891-today-done] |
| 4 The Daily hides two rules | gone | ONE TRY A DAY, UPGRADES ARE OFF; the friend's sheet says "with no upgrades" [b3-06, v2-2-friend] |
| 5 A lost Daily leads nowhere | gone on Result and Home | PLAY, LEVEL 3 is the green key [b4-06]. The TODAY page itself still offers only SHARE after a loss (10) |
| 6 The bubble says nothing new from day 10 | gone | 28 days, three runs: never the Daily, never the next level, at most 4 times the same line for a child who follows it |
| 7 Words | gone but for the few below | MATCH, ROBOT, HOME, NEW BLASTERS, TO GET IT, PUT IT ON |
| 8 STALKER | gone | RANGER |
| 9 Flames | gone | "WIN 3-0: ALL 3 FLAMES", "+10 PER NEW FLAME" on the ticket of a beaten level [w1-10-level2] |
| 10 The kind of a gift | gone | "COLOUR · CANDY", "TOY · MOON" on every page |
| 11 HOME and MENU | gone | |
| 12 Counts of the book | gone | 4 / 4 and 4 / 4 beside 8 / 8 in the hall; a moon counts the nights |
| 13 Robots that do nothing | gone | "BEAT SHADOW TO MEET LEGEND" [v1-robot-tapA] |
| 14 The privacy line | gone | It says match, score, link, no name. The texts caught from both share calls hold exactly that |

## Major
**1. "NEXT GIFT" on Result is often not the next gift, and it hides the hero.** `src/ui/resultParts.js` 80-93 (`nextPrize`): while the star road has a gift left, it is always that one.
- Beat level 9 with 40 stars. Result, in its largest place: "NEXT GIFT, 12 STARS TO GO, MAP · SPIRE" [x2-1-L9won]. The map one tap later: level 10 "A WIN GIVES HERO NAP, DESIGN STRIPES"
  [x2-2-map]. Home: "1 LEVEL TO GO, HERO · NAP" [x2-3-home]. Three pages, one save, two answers. The next win brings the hero, the map is four wins away.
- It is not rare. In four simulated runs of 60 matches, 10 to 22 of about 40 results without a gift name a gift of the road although a hero or a design comes in fewer wins. In the run
  printed in full HOOP, NAP, NOVA, RAY and GULP were all hidden like this in the matches just before they came.
- One level before each hero, the rule of Result and the rule of the bubble called side by side: 5 levels beaten, "18 STARS TO GO, SPIRE" and "1 LEVEL TO GO, HOOP"; 14 beaten, LAVA and NOVA; 19 beaten, HONEY and RAY; 29 beaten, CANDY and GULP.
- The other end of the same rule: after the road, Result shows "BEAT LEVEL 100, DESIGN · STARS" 34 to 45 times with the same picture, and after level 100 the ball only repeats the level of the
  green key, and after a loss the head says it a third time [r-t28-2-won, r-t28-1-lost]. On Home the bubble has a champion, night lights and other heroes to upgrade at that moment.

Why a major: the goal of the run is that a player "always knows what comes next", the brief says that Result shows "the next one", and nothing shown may be false. A child looks at this picture after every match, and it is
told to want a map while a hero stands behind the next door.
Fix: one rule for both pages. Export `nearestPrize` of `src/config/nextThing.js` (it counts in wins already) and let `nextPrize` use it: "1 LEVEL TO GO", "HERO · NAP", its shape in its own colour, the way to the level map. The
bar of the stars beside it keeps showing the road with its small ball. After level 100 the same rule gives the champion or the night lights, never the level of the green key.
See it: `nextPrize` with 9 levels beaten and 40 stars must name NAP; tests/result.test.js 110-112 hold the old rule.

## Minors
**2. "NEW MAP, DEPOT" in the bubble leads to a page where PLAY starts TOWER.** [x1-map2, x1-map5; the match that starts is TOWER] The dot on DEPOT goes out after a moment, TOWER stays chosen, and the word NEW is nowhere, although the
hall and the colours keep it. `src/config/nextThing.js` 55, `src/scenes/DuelScene.js` 157-185. Fix: the bubble hands the map over, the page has it chosen, and the tile says NEW during the visit. PLAY ON IT on Result does that already.

**3. A line of the bubble that is not followed never goes away.** Real play: "NEW TOY, LIGHTHOUSE" stood on every visit from level 5 to level 9, while 365 coins lay there and nothing said UPGRADE [b7-03-home, b7-06-home]. Simulated: a child that never
taps reads "NEW HERO, ZIP" for four weeks. And a child that does tap gets its old cards one by one: "NEW CARD, FIRST WIN" on day 4; 19 of the 35 lines of day 4 to 8 are cards. `nextThing.js` 145.
Fix: after every third match skip the steps `gift` and `card` (their dots stay); of several cards say the newest.

**4. After day 10 stars open nothing, and TODAY pays only in stars.** With 365 stars: "A WIN GIVES 8 STARS", "+2 STARS EACH" [d-t14-3-today]. The Daily gives 40 coins too, but no page says so. `src/scenes/RoadScene.js` 834, 883.
Fix: when the road is done the key says "A WIN GIVES 40 COINS". Better, as a rule for later: a goal then pays 10 coins.

**5. One name, two numbers: ROCKET and VOLCANO.** The toy ROCKET comes at 114 stars, the trophy ROCKET at 134; with 120 stars the toy is there and the trophy says "TO GET IT: REACH 134 STARS" [w1-1-toys, w1-4-card]. VOLCANO: 156 and 180.
`src/hero/lantern/cards.js` 21-22. Fix: name the trophies after their last gift, HONEY and GALAXY, or both, as ICE AND LAVA does. The ids stay.

**6. NEW MAP means two things.** Level 8 is "NEW MAP" and is played on SPIRE; its Result says "LEVEL 8 · NEW MAP" and beside it "NEXT GIFT, 15 STARS TO GO, MAP · SPIRE" [b7-04-L8won]. A child thinks: I was just there. The gift is the map for a free duel. Fix: the kind of
that gift is "DUEL MAP" (`src/ui/itemNames.js` 7); "DUEL MAP · SPIRE" fits the 16 letters.

**7. The first champion is a ROOKIE.** Ticket of level 10: "CHAMPION", "ROOKIE · 6 HEARTS" [w1-10-level10]. The champion of level 30 is a SCOUT, but the robot of level 23 was a HUNTER. Fix: a champion shows its hearts only, "6 HEARTS · SPIRE". `src/config/levels.js` 178.

**8. The answer to a friend's challenge is the smallest line.** "YOU BEAT IT · THEIRS 3-1" stands in the small grey words over YOU WIN, and the green key still says TRY AGAIN [x4-beat]. It is the one moment sharing is for. `src/scenes/GameOverScene.js` 441 and `drawKeys`.
Fix: this line in mint and larger; after "YOU BEAT IT" the green key is "CHALLENGE, SEND IT BACK".

**9. The lightning stands for three things:** the level of a hero (Home, hall), the upgrade POWER in the bubble, the best streak in RECORDS. On the hero page POWER has the sign of the superpower instead [b5-06-home, b6-00-upgrade, d-t14-9-records]. Fix: the bubble
shows the sign of the superpower, a streak gets another picture.

**10. Small leftovers.**
- TODAY after a lost Daily: SHARE is the only key; add "PLAY, LEVEL 3" [b4-08-today-lost].
- TODAY before the first match: a green PLAY inside the card FLARE NIGHT starts level 1. Say "LEVEL 1" under it, as the hall does [b1-02-today].
- "MAKE A TOY BIGGER +1" on Result has no picture and leads nowhere; the place is the + under TOYS. Fix: the picture of a toy, and a tap opens TOYS.
- "UPGRADE NAP" on the page of a full DOT puts NAP in use before anything is bought. The next match is level 50 with a hero of level 2; PLAY says "AS NAP", nothing else does. The bubble leaves DOT in use until a purchase; do the same here.

## The first evening
| Step | The child sees first | It wants next | Does the page answer |
|---|---|---|---|
| First start | A big blue smiling planet and a green PLAY | To play | Yes |
| Match 1 lost 1-3 | ROBOT WINS, a hero that still smiles, a moon in a ring | The moon, 3 stars away | Yes, TRY AGAIN |
| Match 2 won 3-2 | A wrapped ball that pops: NEW TOY, MOON | To put it on | Yes, one tap, and it circles the hero |
| Home | "PLAY 3 MATCHES, 2 OF 3" | One more match | Yes |
| Level 2 | NEW COLOUR, MINT; two goals done | Mint on Dot, or the next level | Yes |
| Daily lost 0-3 | NEW MAP, DEPOT, a gift even after a loss | To try DEPOT | From Result yes, from the bubble not quite (2) |
| Upgrade | POWER 60, "2 S > 2.4 S"; Dot cheers | The next one | Yes, clear prices |
| Level 3 | ZIP hops onto the stage, COMET DASH stays in its card | To play as ZIP | Yes, PLAY AS ZIP |
| Level 5 lost 2-3 | WINDMILL, 6 stars to go | Another try | Yes |
| Level 9 | "12 STARS TO GO, MAP · SPIRE" | A map | No: NAP waits at the next level (1) |
| Level 10 | NAP, STRIPES, 110 coins | The sand island, 11 | Yes, the map opens it; the first island closes without a word (idea 5) |

## The later days
| Day | Level, stars, coins | What is there to want | Verdict |
|---|---|---|---|
| 3 | 13, 80, 160 | NOVA, ROCKET, two upgrades | rich |
| 7 | 28, 180, 325 | GULP at level 30, CANDY, the last step of DOT | rich |
| 14 | 50, 365, 120 | ZIGZAG at level 50, seven heroes to upgrade, nights, champions | enough; stars are dead (4) |
| 28 | 101, 715, 120 | Upgrades, champions, nights, trophies, secrets | Home still tells it, Result does not (1) |

The bubble day by day: new things on day 1 and 2, upgrades and heroes to day 8, then every second match an upgrade of another hero and between them the next design or champion with a number that falls. No false line found.
Result on the hundredth match is still good to look at (the hero, the lights of the rounds, the place of the map); only its large promise stands still.
Compared and equal on all pages that show them: stars, coins, hero levels, next level, UP TO coins and coins paid, wins, flames, heroes 8 / 8, levels and stars that open things (but for 5).

## The owner's wishes
| Wish | Reached | Missing |
|---|---|---|
| Not simple, not overloaded | Home has one hero, one key, one card, one bubble. Result shows more, but in order | A win with five rows, a card and three gifts is the upper limit |
| Smoothness | Lobby to hall and back filmed: one circle, no cut, no black; Dot lands softly | The phone (T-367) |
| Elegancy | One light, one main key, quiet glass, calm words | - |
| Guided by successful games | Wrapped gifts, a star road, a daily card, a lobby with a hero, tickets with rewards | Trying a hero, a ladder for each hero, a calendar (ideas) |
| A hall like the Iron Man suite | Yes: eight glasses, light, the sign of each power, locked heroes in colour with the power in words, "BEAT LEVEL 10, 9 / 10" and the key that starts it | - |
| Improve a hero | Four clear upgrades, toys, colours, designs, night lights; a full hero leads on | - |
| Come back | Three goals, one Daily, always a next thing | Stars after day 10 (4) |
| Share | A result and a challenge with a link; the friend plays the same match | The hero the child built is not in it (idea 1); the answer is small (8) |
| Change a hero | Two taps, or one on Result | - |

## The parent
No ads, no shop, no account, no timer, no lost streak. The one try a day is said before. After a loss there are a star, coins, a hero that smiles and TRY AGAIN; no word blames. The privacy text is true. START OVER says what is lost, and the
large green key keeps it. Nothing found to object to.

## Ideas, not findings (the best first)
1. **Show my hero.** A picture of the hero with its toys, name and level for the share sheet, no name of the child. The hero is what a child is proud of; today it can only send a score.
2. **Try a hero.** One round with a locked hero from its glass.
3. **A small road for each hero.** At 10, 25 and 50 wins with it: a pose, a win dance, a golden glass.
4. **Stars go on after the road.** Every 30 stars a small wrapped gift with coins, the amount said before.
5. **An island closes with a feast.** After level 10, 20, 30: the flag goes up, all friends hop at the castle, one line "GREEN ISLE IS YOURS". The most important win of a week looks like the others now.

## Not verified
The phone, a real child, sound, frame times. How hard the matches are: scores were set by hand.
