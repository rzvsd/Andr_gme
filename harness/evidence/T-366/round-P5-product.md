# T-366, panel round 5, product review (a child, a parent, a maker of mobile games)

Result: **pass** (0 blockers, 0 majors, 1 minor)

- Would a child like and understand it: **4.6 of 5** (round 4: 4.5). The bubble now follows the last win gift by gift, and the way to a hero has one number everywhere.
- Does it look and feel like a professional game: **4.7 of 5** (round 4: 4.7). The menu parts that changed hold the level; nothing new lifts it.

What keeps both from 5: the number beside the lock on a level that gives nothing (1), and from about day 10 the stars open nothing (a choice for the owner, idea 2).

Judged at commit 3004a7f in the running game with real touches at 844x390; the long save, the settings, a first win and a free duel at 800x360. Matches were ended through the
match's own `finish()`, so the score was set by hand and all that follows is real. The first evening and the second day were played one after another from an empty save; days 3, 7, 11
and 28 are saves of round 4, made with `recordMatch` and `buyUpgrade`. The names in brackets are pictures in the reviewer's folder; they are not in the repository.
Not measured again, because their code did not change since round 4: the texts of Settings, the answer to a friend's challenge, one share sheet at a time. 891x411 was not looked at in this part.

## The findings of round 4
| Round 4 | Now | Seen |
|---|---|---|
| 1 The bubble names an old gift before the one just won | gone | First evening, level 10: NEW HERO, NAP; then NEW LOOK, NIGHT LIGHTS; then NEW DESIGN, STRIPES; only then the older LIGHTHOUSE, then an upgrade. Each tap led to its place [e4-07 to e4-09-4] |
| The same, a child that never looked at ZIP | gone | The tenth win: Home says NEW LOOK, NIGHT LIGHTS, not ZIP. ZIP comes back after the next match, which gave nothing [b1-0, b1-2] |
| The same, over two matches | gone | PLAY AS NAP on the Result of level 10, that match lost, then Home: NIGHT LIGHTS, then STRIPES [me-2, me-5] |
| The same, the app closed on Result | as decided | The next day begins with NEW HERO, NAP [y2-00]. No finding |
| 2 Two numbers for one way | gone | GULP: Result 2 LEVELS TO GO, ticket 2 LEVELS TO GO [c9-1, c9-2]. NOVA: bubble 3, ticket 3 [tk-0, tk-2]. The champion of 110: bubble 10, ticket 10 [x-t28-00, 01]. ROAD gives stars to go for its own gifts, as Result does, and BEAT LEVEL 50 for a level: no second number. What is left on levels without a gift: see 1 |

Counted over 200 simulated lives of 60 matches: after 3,478 matches that gave a hero, a toy, a colour, a map, a design or the lights, the bubble named a gift of that match 3,478 times (round 4: an older one in up to 57 %).
702 of 702 lines "LEVELS TO GO" had the number of their ticket. No line stood for more than three matches in a row, also for a child that never follows one.

## Minor
**1. On a locked level without a gift, the number beside the lock is one too high for what a lock means.** `src/scenes/LevelsScene.js` 498; `harness/design/lobby.md` section 4.
With level 13 next, a tap on the grey stone 14 shows a lock and "2 LEVELS TO GO" [tk-1]. One win later level 14 is open [lt-10]. The number counts level 14 itself, which is right for a gift or a
champion ("two more wins and NOVA is mine"), but level 14 gives nothing to go for: there a child reads the lock, "it opens after 2". Grey stones are what a child taps first on a map, and most of them give nothing.
Minor, because it opens sooner than said, never later, and the green key below starts the right level. See it: MAP, tap the stone after the one the hero stands on.
Fix: on a locked level without a gift and without a champion say what the lock waits for, without a count: "OPENS AFTER LEVEL 13". With a gift or a champion the line stays as it is, one number with the bubble and Result.

## The first evening
| Step | The child sees first | It wants next | Does the page answer |
|---|---|---|---|
| First start | A big smiling planet, PLAY, "4 STARS TO GO, TOY · MOON" | To play | Yes. The Daily says AFTER 1 MATCH |
| Match 1 (the tutorial), lost 1-3 | The moon in its ring, 3 stars away | The moon | Yes, TRY AGAIN |
| Match 2, won | NEW TOY, MOON | To put it on | Yes, one tap; the moon flies round DOT on Home |
| The Daily, lost 0-3 | NEW COLOUR, MINT: a gift after a loss | Mint, or level 2 | Yes, both keys are there |
| Level 2, first upgrade | NEW DUEL MAP, DEPOT; POWER, 2.4 S > 2.8 S | To see the map; the next step | Yes, the price is there |
| Level 3 | COMET DASH in its card, ZIP beside DOT | To play as ZIP | Yes, PLAY AS ZIP |
| Level 4, lost, then won | "1 STAR TO GO", then LIGHTHOUSE | Another try | Yes, no word blames |
| Levels 5 to 9 | HOOP with RING THROW, WINDMILL, then "3, 2, 1 LEVELS TO GO, HERO · NAP" | NAP | Yes, the same on Result, Home and the map |
| Level 10, the tenth win with DOT | MOON SLEEP, NIGHT LIGHTS, STRIPES, coins, a bigger toy | To play as NAP, to light DOT up | Yes, each has its own key |
| After it | NAP, NIGHT LIGHTS, STRIPES, one after another in the bubble | Exactly these | Yes, new in this round |

## The later days
| Day | What a child finds | Why it comes back | Verdict |
|---|---|---|---|
| 2 | A new Daily (LAMPS GO OUT), three new goals, NEW HERO, NAP. The Daily won: SPIRE, PLAY ON IT | ICE in 13, 12, 7 stars; NOVA at level 15 | rich |
| 3 | NOVA in 3 levels, LAVA in 16 stars, stripes not yet looked at | A hero in reach | rich |
| 11 | DOT is full and the page says UPGRADE HOOP; the champion RAY in 1 level; lost: COMING NEXT with his face, no "gift" | The champion, ZIGZAG in 10, then 9 levels, other heroes to grow | enough; stars give nothing more |
| 28 | GULP is full, UPGRADE DOT; a champion in 10 levels; 43 matches won 3-0, 209 of 300 flames, secrets 0 of 6 | Champion, night lights of the others, trophies | enough, the thinnest day |

**Promises checked, all kept:** a win of the Daily gives 8 stars and 40 coins (paid 8 and 40); UP TO on levels (50 for 3-1, 60 for 3-0, 120 for a champion 3-0); PLAY ON IT starts on that map; WIN AND IT GETS STRONGER (SCOUT to HUNTER);
MAKE A TOY BIGGER leads to a plus that works; 1 CARD opens that card and BACK says RESULT; PUT IT ON is on the hero, on Home at once, and the bubble no longer counts to that gift; the bubble's new design is lit for a moment on its tab.
Stars, coins, wins and levels were equal on every page of days 2, 11 and 28 that was opened.

## At every page
| Page | Where am I | What can I do | What comes next | Fullness |
|---|---|---|---|---|
| Home | One hero, one roof | One green key | The bubble, the Daily | right |
| MAP | The hero stands on the level | PLAY | Gifts over their stones | right; see 1 |
| FREE DUEL | Three pictures | PLAY | The robot row, WIN AND IT GETS STRONGER | right |
| HEROES | Eight glasses, 5 / 8 | PLAY AS, UPGRADE | BEAT LEVEL 15, 10 / 15 | right |
| Hero page | Four tabs, the hero on its stage | One key a tile | Locks with their number | full, in order |
| ROAD, TODAY | The hero walks on it | PLAY | 13 TO GO | right |
| BOOK | Shelves | A tap opens a card | Counts on the shapes | the fullest page, still calm |
| Result | Who won, in large words | One green key | NEXT GIFT or the gift | the win of level 10 is the limit, and stays in order; the ball "+2 MORE" is easy to read |

Words: the only new one for the child is LEVELS TO GO on the ticket, known from Home. NOT SAVED ON THIS PHONE is clear. Nothing else changed.

## The owner's words
| Words | Answered | Missing |
|---|---|---|
| "Is too simplistic" | Yes. A living roof with the hero, its friends, a bubble that leads on, four painted places | - |
| "Menu hierarchy" | Yes. Four places, tabs, one bar; BACK names its target everywhere | - |
| "Smoothness" | Yes in what can be seen here: a circle from the finger, the glass that grows, counts that fly | The phone decides (T-367) |
| "Elegancy" | Yes. One green key a page, few words, calm dark panels | - |
| "Still not professional enough" | Yes. Wrapped gifts, tickets, eight heroes with their own power and face, the same numbers everywhere | - |
| "Guided by the design of other successful games" | Yes, in principle and not by copy: star road, daily, level islands, collection book | - |
| The hero hall "like Iron man suite" | Yes. Eight lit glasses in a hall in perspective, a sign for each power, the open glass shows it | - |
| No real money | Yes. No shop, no price in money, no paid chance | - |

## What a parent wants to know
- **Money:** none. No ads, nothing to buy; coins come from play only.
- **Data:** none leaves the phone. In a round over the first match, Settings, the book and a free duel the game asked no other address than its own. No account, no name asked. The Android app keeps its save out of the phone's cloud backup.
- **Strangers:** no chat, no list of players, no ranking with others. SHARE and CHALLENGE open the phone's own share sheet: the child picks who gets the match, the score and a link, without a name. A friend's link opens a match against robots.
- **Pressure:** nothing is lost on a missed day; the Daily is one try, and a lost one still gives stars.
- PRIVACY in Settings says this in four short lines.

## Ideas, not findings (the best first; the owner chooses later)
1. **Show my hero.** A picture of the hero with its toys, its colour and its lights for the share sheet, without a name of the child.
2. **Stars go on after the road.** Every 30 stars a small gift with coins, the amount said before.
3. **An island closes with a feast** after its champion: the flag goes up, the friends hop.
4. **A row for the night lights** of all eight heroes in the hall: small lamps that light up one by one, a goal for the days after 20.
5. **The hero lights up on Result** at TURN ON, where it stands, before its page opens.

## Not verified
The phone, a real child, sound, frame times, 891x411 and the cross-fade of LESS FLASHING in this part (the other parts of the panel look at those). How hard the matches are: scores were set by hand.
