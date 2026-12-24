# T-366, panel round 3, product review (a child, a parent, a maker of mobile games)

Result: **fail** (0 blockers, 1 major, 6 minors)

- Would a child like and understand it: **4.4 of 5** (round 2: 4.3). It always knows what comes next. One announced gift does not arrive (1).
- Does it look like a professional game: **4.6 of 5** (round 2: 4.5).

Both scores are high enough. The one major keeps the round from passing. It is new: since round 2 Result announces the night lights as NEXT GIFT.

Judged at commit 282014e in the running game at 844x390 with real touches; the fullest Result and TODAY also at 800x360 and 891x411. Matches were ended through the
match's own `finish()`, so the score was set by hand and all that follows is real. Later days were made with `recordMatch` and `buyUpgrade`: six matches a day, one of
them the Daily, 65 of 100 won. The names in brackets are pictures in the reviewer's folder; they are not in the repository.

## The findings of round 2
| Round 2 | Now | Seen |
|---|---|---|
| 1 (major) NEXT GIFT hides the hero | gone | Level 9 won, 40 stars: Result and Home both say "1 LEVEL TO GO, HERO · NAP" [x6-4, x6-5]. 2096 saves (0 to 130 levels, 0 to 700 stars): both pages always say the same, and never a prize that is farther than another gift |
| 2 The new map leads to another map | gone | Bubble DEPOT: the tile is chosen and says NEW, PLAY says "DEPOT · FIRST TO 3", DEPOT starts [c4-05, x11] |
| 3 A line that never goes away | gone | A child that never taps: the same line 3 times at most in four weeks (3 runs). It costs a little, see 4 |
| 4 Nothing but stars after the road | gone as asked | "A WIN GIVES 40 COINS", "41 DONE SO FAR" [d-t14-3]. Goals still pay stars only, which open nothing then: a choice for the owner (idea 2) |
| 5 Two ROCKETs | gone | HONEY ROCKET, GALAXY VOLCANO |
| 6 NEW MAP means two things | gone | The gift is a DUEL MAP on Home, Result and ROAD |
| 7 The champion is a ROOKIE | gone | "CHAMPION, 6 HEARTS · SPIRE" [x11-b] |
| 8 The answer to a friend is the smallest line | gone | YOU BEAT IT, NOT BEATEN YET, JUST AS GOOD, large and in gold; after a better score the green key is CHALLENGE, SEND IT BACK and sends the new score [x1-844-beat, x1-844-lost] |
| 9 The lightning means three things | gone | Now only the level of a hero |
| 10 Leftovers | gone | PLAY LEVEL n is green after a lost Daily; LEVEL 1 under PLAY; MAKE A TOY BIGGER opens the toys; UPGRADE NAP is a look, DOT stays in use |

## Major
**1. The night lights are announced as the next gift, and when they are won nothing gives them.** `src/scenes/GameOverScene.js` 204 (the gifts of a match are only `unlocked`), `src/config/marks.js` 18-25 (no leaf for them),
`src/config/nextThing.js` 139-146 (the promise), `src/scenes/LanternBookScene.js` 291 (the night card has no key).
- Result, in its largest place, with the hero in lights in a ring that is nearly full: "NEXT GIFT, 1 WIN TO GO, NIGHT LIGHTS" [x4-1].
- The next win, DOT with real matches: YOU GOT has WIN and COINS. The large card is "10 WINS, WIN 10 MATCHES". Under the hero stands "NEW, 1 CARD". DOT looks as before, and the words NIGHT LIGHTS are nowhere [x10-1].
- Home: HEROES has no dot, the bubble says "1 LEVEL TO GO, HERO · NAP" [x10-2]. On the hero page no tab has a dot. Under COLOURS stands "NIGHT LIGHTS, OFF" in grey, without NEW [x10-4].
- Even when the card ZIP AT NIGHT is the large one, it speaks of a card. A tap opens the book, where it has no key (the card of a hero has USE) [x4-2, x5-2, x5-3].
- Not rare: 200 simulated runs of four weeks opened the lights 299 times. In 230 of them they were the nearest prize just before that win; in 132 the night card lay behind another gift or card. For the first hero of a child
  that does not change its hero the night card never lies on top, because the card "10 WINS" comes with the same win. The bubble names the card later (4 matches in the middle, 105 at most), again as a card.

Why a major: it is the only prize that the page calls a gift and then does not give. The brief says of Result: the gift comes wrapped, lands and pops open. A child counts "1 WIN TO GO", wins, and sees the same hero. It must think that
the game did not keep its word, and most will never find the switch. The night lights are one of the ways to change a hero, which the owner asks for.

Fix: treat them as every other gift.
- `recordMatch`: when the lights of the hero in use open, add them to `summary.unlocked` as a kind of their own; Result gives them the wrapped ball, "NEW LOOK, NIGHT LIGHTS" and the key TURN ON (`switchGlowUp` is there).
- A leaf `night:<hero>` in `marks.js`, seen at the switch: a dot on HEROES and COLOURS, NEW on the switch, "NEW, NIGHT LIGHTS" in the bubble with the way to COLOURS. An old save lights nothing, as with the other kinds.
- The card AT NIGHT stays a card in the stack.
Smallest step that ends the major: the large place on Result with TURN ON, and the dot. See it: a save with 9 wins with DOT, then win.

## Minors
**2. The ticket of a level with a gift promises coins that a win may not give.** Level 10 won 3-2: the ticket says "+120" beside "A WIN GIVES", Home says "UP TO +120", paid are 100 [x11-b]. It holds for levels 3, 6, 10, 15, 20, 30, 50, 70 and 100, the
ones a child looks at most. `src/scenes/LevelsScene.js` 473. Fix: "UP TO +120" here too; the line has room.

**3. NEXT GIFT has two answers again, now between Result and ROAD.** 9 levels, 40 stars: Result "NEXT GIFT, 1 LEVEL TO GO, HERO · NAP", ROAD "NEXT GIFT, 12 STARS TO GO, DUEL MAP · SPIRE" [x6-4, x6-6]. With the road and the levels done: Result "NEXT GIFT,
3 WINS TO GO, NIGHT LIGHTS", ROAD "EVERY GIFT IS YOURS" [x6-1, x6-3]. Both are true on their own page, the words are not. `src/scenes/RoadScene.js` 763, 766. Fix: "NEXT ON THE ROAD" and "THE ROAD IS DONE".

**4. The bubble can be silent about a hero that was won a moment ago.** Level 6 won as the ninth match, HOOP is new: Home says "UPGRADE, POWER · 60" [x12-4]; "NEW HERO, HOOP" comes one match later. 214 of 1200 heroes in the simulation. `src/config/nextThing.js` 153.
Fix: what the last match gave is never left out on the first visit after it (Home gets the gifts of that match with its reward); the rule of the third match holds for older things.

**5. Two of the bubble's lines in seven end at a locked key.** "3 LEVELS TO GO, HERO · GULP" opens the ticket of level 30: LOCKED, BEAT LEVEL 28 FIRST, and no green key on the page [x9-d7-bubble, d-t28-1]. From day 3 on 412 of 1456 lines lead there, and the ball on Result too.
The hall does it better for the same hero: the bar, and PLAY, LEVEL 28. `src/scenes/LevelsScene.js` 480-490. Fix: the ticket of a locked level says "LOCKED, 2 LEVELS BEFORE IT" as a line, and its key is PLAY, LEVEL 28. (The brief asks for the shake of the locked key, so its line has to change too.)

**6. MAKE A TOY BIGGER leads a hero without a toy to a page with nothing to press.** NAP: "BIGGER 0 / 5", no + and no word why [x12-2]. `src/scenes/WorkshopScene.js` 581. Fix: "PUT A TOY ON FIRST" in place of the count while the hero has none.

**7. The card ROCKY FAMILY shows ZIP, who is of the SHINY family.** A family card draws the hero in use [x7-800-2-more]. `src/ui/lanternCard.js` 496. Fix: the hero in use when it is one of `card.heroes`, else the first of them.

## The first evening
| Step | The child sees first | It wants next | Does the page answer |
|---|---|---|---|
| First start | A big smiling planet, PLAY, "4 STARS TO GO, TOY · MOON" | To play | Yes. The Daily says AFTER 1 MATCH |
| Match 1 lost 1-3 | The moon in a ring, 3 stars away | The moon | Yes, TRY AGAIN |
| Match 2 won 3-2 | NEW TOY, MOON | To put it on | Yes, one tap; the + for the size is lit |
| Home | "PLAY 3 MATCHES, 2 OF 3" | One more, or the Daily | Yes; one try and no upgrades are said before |
| Daily lost 0-3 | NEW COLOUR, MINT, a gift after a loss | Mint, or level 2 | Yes, PLAY is the green key |
| Level 2 | NEW DUEL MAP, DEPOT, PLAY ON IT | To see it | Yes, from Result and from the bubble |
| First upgrade | POWER 60, "2 S > 2.4 S" | The next step, 140 | Yes, the price is there |
| Level 3 | COMET DASH in its card, ZIP beside DOT | To play as ZIP | Yes, PLAY AS ZIP |
| Level 4 lost four times in a row | 1 star, 5 coins, then LIGHTHOUSE | Another try | Yes; no word blames |
| Levels 5 to 9 | HOOP, WINDMILL; "3, 2, 1 LEVELS TO GO, HERO · NAP" | NAP | Yes, the same on three pages |
| Level 10 | MOON SLEEP, STRIPES, coins, a bigger toy | To play as NAP, the sand island | Yes. Around here the tenth win with one hero: no (1) |

## The later days
| Day | Level, stars, coins | What is there to want | Verdict |
|---|---|---|---|
| 3 | 13, 80, 440 | NOVA in 3 levels, three upgrades | rich |
| 7 | 28, 180, 325 | GULP in 3 levels, CANDY, the last step of DOT | rich |
| 14 | 50, 365, 120 | ZIGZAG in 1 level, NAP to upgrade, champions | enough |
| 28 | 101, 715, 120 | A champion in 10 levels, night lights, upgrades, the trophies and secrets | enough; the large promise moves with every win now |

Compared and equal on all pages that show them: stars, coins, hero levels, next level, heroes 8 / 8, wins (118 in RECORDS = the sum of the heroes), robot rank, the stars and coins of a Daily. Not equal: the coins in 2 and the words in 3.

## The owner's wishes
| Wish | Reached | Missing |
|---|---|---|
| Not simple, not overloaded | One hero, one key, one card, one bubble on Home. The fullest win (new power, five rows, three gifts, four keys) is the upper limit and still in order at all three sizes | - |
| A hall like the suit hall of Iron Man | Eight glasses in perspective, light, the sign of each power, locked heroes in their own colours behind dimmed glass | - |
| Superpowers seen but locked | Name, sign, what it does, "BEAT LEVEL 10, 9 / 10" and the key that plays that level | - |
| A place to improve the heroes | Four upgrades with before and after, toys, colours, designs | The night lights are not handed over (1) |
| The level map | Islands, castle, flames, gifts over their level | The way to a far gift ends at a lock (5) |
| Come back | A Daily, three goals, always a next prize that moves | Stars after day 10 (idea 2) |
| Share | Result, challenge, answer to a challenge | The hero the child built is not in it (idea 1) |
| Guided by successful games | Wrapped gifts, a star road, tickets with rewards, a living lobby | - |
| Smooth and elegant | Lobby to hall and back filmed: one circle, no cut, no black, DOT lands softly | The phone (T-367) |

## The parent
No ads, no shop, no account, no countdown, no lost streak. "ONE TRY A DAY" is said before and "NEW TOMORROW" after; neither presses. After a loss there is always something in YOU GOT. The privacy text is true: the texts caught from the share
call hold the match, the score and a link, no name. START OVER says what is lost. Nothing found to object to.

## Ideas, not findings (the best first)
1. **Show my hero.** A picture of the hero with its toys and its level for the share sheet, without a name of the child.
2. **Stars go on after the road.** From about day 10 every match still counts stars that open nothing. Every 30 stars a small gift with coins, the amount said before.
3. **An island closes with a feast.** Level 10 looks like any other win on the map; the flag could go up and the friends hop.
4. **Try a hero** for one round from its glass.
5. The words GOLD and GLOW at the foot of a card are said nowhere else. "10 WINS WITH IT" would tell a child what they stand for.

## Not verified
The phone, a real child, sound, frame times. How hard the matches are: scores were set by hand.
