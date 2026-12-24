# T-366, panel round 4, product review (a child, a parent, a maker of mobile games)

Result: **pass** (0 blockers, 0 majors, 2 minors)

- Would a child like and understand it: **4.5 of 5** (round 3: 4.4). Every gift that a page promises is now handed over, and the way to a far gift ends at a green key.
- Does it look like a professional game: **4.7 of 5** (round 3: 4.6).

What keeps both from 5: the bubble puts old news before what was won a moment ago (1), two numbers for one way (2), and from about day 10 the stars open nothing (a choice for the owner, idea 2).

Judged at commit 1149146 in the running game with real touches at 844x390; the new parts also at 800x360 and 891x411. Matches were ended through the match's own
`finish()`, so the score was set by hand and all that follows is real. Later days were made with `recordMatch` and `buyUpgrade`: six matches a day, one of them the Daily,
65 of 100 won. The names in brackets are pictures in the reviewer's folder; they are not in the repository.

## The findings of round 3
| Round 3 | Now | Seen |
|---|---|---|
| 1 (major) The night lights are announced and never given | gone | The tenth win with DOT: the wrapped ball falls, shakes, pops; NEW LOOK, NIGHT LIGHTS, TURN ON [f1-00 to 11, n1-1]. One tap: DOT in lights on its page, the switch says ON, Home shows it lit [n1-2, n1-3]. The same after a Daily and after a friend's challenge [q1-1, q1-2] |
| The same, left without a tap | gone | Dot on HEROES, on the glass of DOT and on COLOURS; the bubble says NEW LOOK, NIGHT LIGHTS and leads to the switch, which says NEW [n1-4 to n1-7]. With NAP in use the dot stands on DOT's glass only, and COLOURS of NAP has none [y1-2, y1-3]. One case is left, see 1 |
| 2 The ticket promises too many coins | gone | "UP TO, +120" on level 10; 110 paid for 3-1 [e4-03, e4-05] |
| 3 NEXT GIFT has two answers | gone | ROAD: NEXT ON THE ROAD, NEXT FROM THE LEVELS, THE ROAD IS DONE [r1-1, r1-3, r1-4]. NEXT GIFT stands only on Result |
| 4 The bubble is silent about a new hero | gone | HOOP won as the ninth match: "NEW HERO, HOOP" at once [w1-1]. See 1 for what is left |
| 5 The bubble ends at a locked key | gone | GULP: 2 LEVELS BEFORE IT, PLAY, LEVEL 28 [t1-1]; level 20 from level 4: the key starts level 4 [t1-7] |
| 6 The toys of a hero without a toy | gone | NAP: PUT A TOY ON FIRST, no dead keys; with the lighthouse on: the minus, the plus and TAKE OFF [r1-5, r1-6] |
| 7 ROCKY FAMILY shows ZIP | gone | With ZIP in use the card shows DOT [w1-2] |

**Every announced gift against what was paid**: 200 simulated runs of four weeks (33,600 matches). A page said "1 WIN" or "1 LEVEL TO GO" before 1,715 wins; all 1,715 gave that gift.
The night lights opened 300 times and were a gift 300 times: 290 in the large place, 10 under the hero beside a new hero, never behind MORE. The bubble and Result agree in 2,096 of 2,096 saves.
In the game itself: a toy, a colour, a map, a hero, a design alone (ZIGZAG, level 50) and the lights came with their picture, their name and a key that uses them.

## Minors
**1. The bubble names an old gift before the one that was won a moment ago.** `src/config/nextThing.js` 45-46 (the first new hero in the order of the hall), 53-54 (the first gift in the order of the road);
`src/scenes/MenuScene.js` 72 and 130 (what the last match gave is kept in memory only).
- The first evening: level 10 gives NAP, the night lights and STRIPES. After a look at NAP the bubble says "NEW DUEL MAP, DEPOT", which was won with level 2 [e4-05, e4-09].
- A child that never tapped "NEW HERO, ZIP": the lights are won, the next match gives SPIRE, and Home says "NEW HERO, ZIP" again [b1].
- 100 runs of 60 matches: a child that follows one line a visit reads an older gift after 61 of 1,739 matches with a gift (4 %) and is told of the night lights in 100 of 100 runs. A child that never follows a line
  reads an older one after 988 (57 %), and the bubble names the lights in 15 of 100 runs.
- The app closed on Result and opened again: when that was a third match, the bubble says "1 LEVEL TO GO, HERO · NAP" and not a word of the lights [k1-5].

Minor, because Result has handed the gift over with its key, the dots are right in every case, and all is told as soon as the child follows the line. See it: a save with a new hero not looked at, then win another gift.
Fix: look at what the last match gave first (`newHero(given) ?? newGift(given)`), then at the older things; and keep the keys of the last match in the save, so that a new start of the app knows them.

**2. The same way has two numbers, one tap apart.** The bubble and Result say "2 LEVELS TO GO, HERO · GULP"; a tap opens level 30, which says "1 LEVEL BEFORE IT" [c9-1, c9-2]. Both are true: one counts level 30, the
other does not. A child that counts down reads another number. `src/scenes/LevelsScene.js` 497-498. Fix: on a locked level with a gift the ticket says "2 LEVELS TO GO", in the words of the bubble; BEFORE IT stays for a level without a gift.

## The first evening
| Step | The child sees first | It wants next | Does the page answer |
|---|---|---|---|
| First start | A big smiling planet, PLAY, "4 STARS TO GO, TOY · MOON" | To play | Yes. The Daily says AFTER 1 MATCH |
| Match 1 (the tutorial), lost 1-3 | The moon in a ring, 3 stars away | The moon | Yes, TRY AGAIN |
| Match 2, won 3-2 | NEW TOY, MOON | To put it on | Yes, one tap |
| The Daily, lost 0-3 | NEW COLOUR, MINT, a gift after a loss | Mint, or level 2 | Yes, both keys are there |
| Level 2 | NEW DUEL MAP, DEPOT, PLAY ON IT | To see it | Yes |
| First upgrade | POWER 60, "2 S > 2.4 S", then 140 | The next step | Yes, the price is there |
| Level 3 | COMET DASH in its card, ZIP beside DOT | To play as ZIP | Yes, PLAY AS ZIP |
| Level 4, lost, then won | "1 STAR TO GO", then LIGHTHOUSE | Another try | Yes, no word blames |
| Levels 5 to 9 | HOOP, WINDMILL, "3, 2, 1 LEVELS TO GO, HERO · NAP" | NAP | Yes, the same on Home, Result and the map |
| Level 10, the tenth win with DOT | MOON SLEEP, NIGHT LIGHTS, STRIPES, coins, a bigger toy | To play as NAP, to light DOT up | Yes, each has its own key |
| After it | "NEW HERO, NAP", then "NEW DUEL MAP, DEPOT" | The lights and the stripes | By the dots; the bubble is late (1) |

## The later days
| Day | Level, stars, coins | What is there to want | Verdict |
|---|---|---|---|
| 3 | 13, 80, 440 | NOVA in 3 levels, LAVA in 16 stars, upgrades | rich |
| 7 | 28, 180, 325 | GULP in 3 levels, CANDY, upgrades | rich |
| 14 | 50, 365, 120 | ZIGZAG in 1 level, NAP to upgrade | enough |
| 28 | 101, 715, 120 | A champion in 10 levels, NAP to upgrade, trophies and secrets | enough |

Stars, coins, levels, wins and heroes were equal on all pages of days 3 and 14; on day 28 the stars, the coins and the next level on the pages that a loss, a win, a Daily and a free duel led to.

## The new words
| Words | As a child | As a parent |
|---|---|---|
| NEW LOOK, NIGHT LIGHTS, TURN ON | Short and true. The switch has the same two words as the gift | Nothing to object to |
| NEXT ON THE ROAD, NEXT FROM THE LEVELS, THE ROAD IS DONE | Clear; each says where the gift comes from | The same |
| 2 LEVELS BEFORE IT, over PLAY, LEVEL 28 | Clear, better than LOCKED; the number: 2 | Does not press |
| UP TO over the coins | True now | The same |
| PUT A TOY ON FIRST | Clear | The same |

Money, waiting, losing something, private things: none in any new word. The share text holds the match, the score and a link, no name. One double tap on CHALLENGE opened one share sheet. Settings and
its texts did not change since round 3 and were not measured again.

## The owner's wishes
| Wish | Reached | Missing |
|---|---|---|
| Not simple, not overloaded | One hero, one key, one card, one bubble on Home. The fullest win (new power, three rows, three gifts, four keys) stays in order at all three sizes | - |
| A hall like the suit hall of Iron Man | Eight glasses in perspective, light, the sign of each power; the hero in the open glass shows its power | - |
| Superpowers seen but locked | Name, sign, what it does, "BEAT LEVEL 10, 3 / 10", and the key that plays the next level | - |
| A place to improve the heroes | Four upgrades with before and after, toys, colours, designs, and the lights as a gift | - |
| The level map | Islands, castle, flames, gifts over their level; a far level leads on | The number (2) |
| Come back | A Daily, three goals, always a next prize that moves | Stars after day 10 (idea 2) |
| Share, change, improve | Result, challenge, the answer to one; every change is seen on Home at once | The hero the child built is not in what it shares (idea 1) |
| Guided by successful games | Wrapped gifts, a star road, tickets with rewards, a living lobby | - |

## Ideas, not findings (the best first)
1. **Show my hero.** A picture of the hero with its toys, its colour and its lights for the share sheet, without a name of the child.
2. **Stars go on after the road.** Every 30 stars a small gift with coins, the amount said before.
3. **The hero lights up on Result.** A tap on TURN ON could light the hero where it stands, before its page opens: the best moment of the gift.
4. **An island closes with a feast** after its champion: the flag goes up, the friends hop.
5. **Try a hero** for one round from its glass.

## Not verified
The phone, a real child, sound, frame times. How hard the matches are: scores were set by hand.
