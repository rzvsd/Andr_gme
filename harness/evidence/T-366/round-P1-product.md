# T-366, panel round 1, product review (a child, a parent, a maker of mobile games)

Result: **fail** (0 blockers, 8 majors, 6 minors)

- Would a child like and understand it: **3.8 of 5**. It likes it at once. It is lost on Result, on TODAY and by some words.
- Does it look like a professional game: **4.0 of 5**. Home, the map, the hall, the hero page and the road: yes. Result: not yet.

Judged at commit 50a3960 in the running game at 844x390 with real touches (TODAY and Home also at 800x360 and 891x411). Matches were
ended through the match's own `finish()`, so the score was set by hand and all that follows (save, stars, gifts, pages) is real. The
saves of a later day were made by the game's own rules (`recordMatch`, `buyUpgrade`): six matches a day, one of them the Daily, 65 of
100 won; the coins of some saves and the numbers of the save with 999 levels were set by hand. The names in brackets are pictures in the reviewer's folder; they are not in the repository.

## What was checked
| Part | Seen | Verdict |
|---|---|---|
| First start with an empty save, all four places, every control of Home | PLAY is clear, every place opens and comes back, nothing dead | good |
| First match lost, then won, the map, Home, TODAY, the second match | The way on is clear after a level. Result itself is not (1, 7). After a lost Daily there is no way on (5) | fail |
| Saves after 0, 3, 7, 15, 40, 200 and 999 levels, coins 0 to 38000, everything owned | Prices, levels, stars and conditions agree on Home, map, hall, hero page, road, book and records. No false number found | good |
| Is there always a next thing to want | Yes until about day 10. After that it exists and is not shown (6) | fail |
| Upgrades | Prices are fair (one level pays the first step), and "2 S > 2.4 S" is easy to read. They are off in the Daily and nobody says so (4) | fail |
| The hero hall | Yes, it feels like a suite: big glass, the light, the power of each hero. A locked hero shows its power, "BEAT LEVEL 30", 3 / 30 and a key that starts the next level. A locked toy is tried on at a tap: very good | good |
| Change a hero and show it to a friend | Change: yes. Show: no. SHARE and CHALLENGE send text and a link; the hero the child built is not in them (idea 3) | partly |
| Parent's look | No ads, no shop, no account, a kind question before START OVER. One word that does not belong (8), one line that is not exact (14) | nearly |

## Majors
**1. Result does not show what the child has won.** The whole menu promises gifts with pictures; the page that gives them does not.
`src/scenes/GameOverScene.js` 529, 570-581, 597-612.
- A gift is not named (the save has it): with 63 stars and 9 levels beaten, win level 10. The save gets the colour ICE, the design STRIPES and the hero NAP.
  Result names STRIPES and NAP; the word ICE was never drawn in six seconds [a13-00-level10-won].
- A gift has no picture: "NEW TOY: MOON" is one small line on the very first win [a3-03-won-first]; ROCKET is a word in a box [a14-01-gift-no-card].
- That box looks like a button, and a tap does nothing.
- It says "IT IS IN THE WORKSHOP". No page of the menu is called WORKSHOP. The key of the road says "SEE IN WORKSHOP" too (`RoadScene.js` 84).
- The list has the title STARS and right beside it a coin with "+50". A child reads "stars +50".

Fix: every gift of the match as a round picture with its name, the first one large, "+1 MORE" when there are more. A tap opens the hero page at
that item, like the bubble does. Words: "PUT IT ON" in place of "IT IS IN THE WORKSHOP" and, for an owned gift, of "SEE IN WORKSHOP"; "TRY IT ON" for a gift that is
still far (the page really does that). Title "YOU GOT", with a row "COINS +50" like the other rows.

**2. A new hero comes with an empty picture.** Win level 3: the largest thing on the page, a quarter of the screen, is a black card with no
picture, and it stays so (13 seconds watched) [a6-won-5000, a5-02-won-zip]. In the code it is meant ("the glass stays empty while it is on the stage",
line 484), but it reads as a picture that did not load, at the best moment of the game. The new hero is also so far right that its blaster lies in
the list and touches the first letter of "TOYS CAN GROW" [crop-overlaps].
Fix: when the hero has stepped out, leave its light and a soft shape in the hero's colour in the card, or put the big sign of its superpower there with
the name of the power. Move the pair about 20 px to the left.

**3. Two texts lie on each other when all goals are done.** "ALL GOALS DONE" and "NEW TOMORROW" run into each other at 844x390, more at 800x360,
and still touch at 891x411 [cap-L3-6-today, a15-today-800, a15-today-891]. Every child who does everything right sees this. `src/scenes/RoadScene.js` 810-811.
See it: a save of today with all three goals done, then the TODAY card.
Fix: "ALL DONE" as the title. "NEW TOMORROW" stands on the same page a second time, so one of them can also go.

**4. The Daily hides two rules.** With a full hero a level starts with 6 hearts, a shield of 3.2 s, the power ready in 10 s and speed 1.12. The Daily starts the same
hero with 5 hearts, 2 s, 16 s and speed 1 (read in the running match) [a11-level, a11-daily]. No page says it: not TODAY, not the hero page, not the
start of the match. A friend's challenge does the same. A child who paid 200 coins for a heart loses it in the match that pays best, and thinks the game
is broken. TODAY also does not say that there is one try; the child finds out after it has lost.
`src/config/powers.js` (`kitOf`, plain), `src/scenes/RoadScene.js` 820-853.
Fix: one line on the TODAY card under the rival: "ONE TRY A DAY · NO UPGRADES". In the sheet of a friend's challenge: "Same match for both: no upgrades."

**5. After a lost Daily the big green key is SHARE.** First day, Home points at the Daily, the child loses 0-3. Result then offers only SHARE "YOUR DAILY CARD" and
MENU: the main thing to do is to show friends a 0-3, and there is no way to play on [a13-03-daily-lost]. Home says "LOST 0-3" for the rest of the day [a13-04-after-daily].
`src/scenes/GameOverScene.js` 413, `src/scenes/MenuScene.js` 905.
Fix: after a loss the green key is "PLAY", "LEVEL 2", and SHARE is the small one. After a win SHARE may stay green, with "PLAY" beside it. On Home after a
loss: "PLAYED" and "NEW TOMORROW"; the score stays on the TODAY page.

**6. In the second week the game stops saying what to want, though there is a lot.** In the simulated weeks the hero in use is full on day 7, all 8 heroes and all 14 gifts are
there on day 10. From day 11 to 28 the bubble spoke 126 times: 70 times "DAILY DUEL, NOT PLAYED", which the card right under it says with the same picture, and 50 times
"LEVEL 41, NEW MAP", which the PLAY key says. In week one it is the Daily in 17 of 49 cases, even with "1 STAR TO MOON" waiting [a4-02-home, a8-00-home]. At the same time:
- 1120 coins lie there and seven heroes are at 1 / 11. The bubble looks only at the hero in use (`src/config/nextThing.js` 52).
- The full hero has the key UPGRADE in the hall and "LEVELS GIVE MORE COINS" on its page, with 38000 coins and nothing to buy [cap-full-3-hall, cap-full-4-page].
- Champions give designs at levels 50, 70 and 100. The ticket of level 50 says only "UP TO +120" [a8-02-level50]; that of level 10 names NAP and not STRIPES.
- After 240 stars the end of the road still says "A WIN GIVES 3 STARS", and stars buy nothing any more [cap-L40-5-road].

Fix, no new save state needed:
- The bubble never says what the TODAY card or PLAY says: drop the steps `daily` and `level`. Let `road` ("1 STAR TO MOON") speak there.
- Step `upgrade`: when the hero in use has nothing to buy, the first other hero that has: "UPGRADE" / "ZIP · 60".
- Step `ahead`: after the last hero the next design: "AT LEVEL 50" / "ZIGZAG", with its picture.
- Ticket of levels 10, 20, 30, 50, 70, 100: the design as a gift, "GIVES ZIGZAG".
- Full hero: "DOT IS FULL. UPGRADE ZIP" in place of the coin line, and the hall key says "DRESS UP".

**7. Words that a child of nine with English as its second language does not get, in the first two matches.** The list is below. The worst, all on Result or on the
key to level 2: "BETTER ARMS" (arms are the blue things on Dot), "LIGHT ALL OF THE ROCKY FAMILY" (on the first Result of every player), "TOYS CAN GROW +1", "PLAY IT". And one thing has three
names: PLAY starts a LEVEL, the lock says "AFTER 1 DUEL", the goals say "WIN 2 DUELS", RECORDS says MATCHES; a level does count as a duel, but nobody says so. The rival
is a BOT, a ROBOT and a RIVAL [a1-01-first-start, a3-01-lost-first, a3-03-won-first, a5-02-won-zip].
Fix: the table; one word for one thing: MATCH, and ROBOT. DAILY DUEL and FREE DUEL stay as names.

**8. "STALKER" is the wrong word in a game for children.** On day one the TODAY page says "VS HOOP · STALKER" beside a smiling pink hero [a4-03-bubble]. It is also a robot rank on FREE DUEL and
RECORDS and a card of the book. A stalker is a person who follows and frightens somebody; a parent who looks over the shoulder will stop there. (The severity is my judgement; the word is a fact.)
Fix: "RANGER" in `BOT_RANKS` (`src/config/progress.js` 29) and `RANK_NAMES` (`src/hero/lantern/cards.js` 26). Saves and links hold the number, not the name.

## Minors
**9. Flames are never explained.** They stand under every level, the ticket says "+10 PER NEW FLAME", RECORDS counts them. No page says how to get one [a12-00-level2].
Fix, on the ticket of a beaten level: "WIN 3-0: ALL 3 FLAMES". `src/scenes/LevelsScene.js` 465.

**10. The kind of a gift is missing.** "6 STARS TO ICE", "14 STARS TO SPIRE", "NEXT GIFT: HONEY", "10 TO GO: SPIRE" [cap-L7-0-home, cap-L15-5-road]. Fix: "NEW COLOUR IN 6 STARS", "NEXT GIFT: COLOUR · HONEY",
"10 STARS TO THE MAP SPIRE" (`nextThing.js` 85, `RoadScene.js` 732, `GameOverScene.js` 579).

**11. Home has two names.** Every page says HOME; Result after a Daily, a free duel or a challenge says MENU [a10-02-friend-lost]. Fix: "HOME" (`GameOverScene.js` 427).

**12. The book seems to miss heroes.** With all heroes the hall says 8 / 8 and the book tab HEROES says ROCKY 5 / 8 and SHINY 4 / 8, because the night cards count [cap-L40-7-book].
Fix: "4 HEROES · 1 NIGHT CARD", or a shelf of its own for the night cards.

**13. The row of robots looks like a choice.** On FREE DUEL a tap on SCOUT does nothing at all, no shake, no word [a12-03-tap-rank]. Fix: the usual shake, and "WIN TO MEET SCOUT" for a moment.

**14. The privacy line is not exact.** "Share sends only the result text you see." The game does not show the text before, and it carries a web link; CHALLENGE sends one too (caught from the share call).
Fix: "Share and Challenge send your score and a link to the game. No name." (`SettingsScene.js` 68).

## Words to change
| On the screen | Better |
|---|---|
| BETTER ARMS / MORE ARMS | NEW BLASTERS / MORE BLASTERS |
| LIGHT ALL OF THE ROCKY FAMILY | OPEN HOOP AND NAP (the heroes that are missing) |
| LIGHT IT UP: BEAT LEVEL 10 | TO GET IT: BEAT LEVEL 10 |
| TOYS CAN GROW +1 | MAKE A TOY BIGGER: +1 |
| GROWN 1 / 2 | BIGGER 1 / 2 |
| PLAY IT | PLAY AS ZIP |
| FLAWLESS | WON 3-0 |
| DUEL (goals, lock, cards) | MATCH |
| BOT, BOT RANK, RIVAL | ROBOT, ROBOT RANK, ROBOT |
| STALKER | RANGER |
| ROOKIE | BEGINNER |
| SHORT FUSE | LIGHTS ON SOON |
| WHISPER ONLY | QUIET BLASTERS |
| BOOMER BRAWL | BIG BLASTERS |
| SHORT LAMPS | LAMPS GO OUT |
| CHARGE | FASTER POWER |
| OWN (first colour and design) | DOT'S |
| BEACON | LIGHTHOUSE |
| MOMENTS | MY BEST |
| 7 DAILIES | 7 DAILY DUELS |
| REDUCE FLASHING | LESS FLASHING |
| HIDES FROM: queues / vacuum cleaners; HABIT | HIDES FROM: waiting lines / loud machines; ALWAYS |
| STEEPLE, BELFRY, TURRET, OBELISK, ATRIUM, TERRACE (names of made maps) | TOWER TOP, BELL TOWER, CASTLE, STONE, HALL, ROOF |

MOON is a toy, the kind of NAP in the book and part of a map's line; ICE and STARS are a colour and a design. With the kind beside the name (10) this is no problem.

## Ideas, not findings (in the order of worth)
The web was closed to this review, so this rests on the study in `harness/evidence/T-360/study/` and on general knowledge of these games, not on fresh pictures. All five work on the phone alone, with no
money, no chance and no pressure.
1. **A gift is opened, not listed.** Clash Royale and Brawl Stars make a small show of every reward. Here: a wrapped ball falls beside the hero, the child taps it open, the toy flies onto the planet, "PUT IT ON".
   No chance in it: the road says before what is inside. It answers "too simplistic" most, and it repairs finding 1.
2. **Try a hero before you own it.** Brawl Stars lets a player try a fighter first. A key "TRY IT" at a locked glass: one round with that hero and its power, as often as the child likes. The strongest wish a hall can make.
3. **Show my hero.** Party games such as Stumble Guys and Fall Guys live from showing one's look. "SHOW A FRIEND" on the hero page: a picture of the hero with its toys, name and level for the share sheet. No name of the child.
4. **A small road for each hero.** Clash Royale and Brawl Stars give each card or fighter its own ladder. At 5, 10, 25 and 50 wins with a hero: a pose, its night lights, a win dance, a golden glass. It gives a reason to play the
   other seven after day 10 and builds on wins that are counted already.
5. **The lobby changes with the calendar.** Subway Surfers travels, Brawl Stars has seasons. Snow on the roof in December, lanterns in autumn, by the date of the phone. Only the picture changes, and nothing can be missed.

## Not verified
The game on a phone, in the hands of a real child, with sound. How hard the first Daily is for a beginner (its robot can be up to rank five of six). In this browser without a graphics card owned heroes stood as black shapes in the hall
for about 2 s on the first visit [a15-hall2x]; whether a phone shows that too is for T-367.
