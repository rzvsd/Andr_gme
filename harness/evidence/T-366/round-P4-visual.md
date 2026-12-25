# T-366, whole-menu panel, round 4: visual review

Result: **fail** (0 blockers, 0 majors, 2 minors), only because the starred row A2 stands at 2. Rubric average **2.9** (2.3 needed), no row at 0, every other row at 3.

Judged at commit `1149146`. All 133 states of `dev/screens.html` at 844x390 and at 800x360, 27 at 891x411, all at deviceScaleFactor 2, and films on a
stepped clock in steps of 16 ms. Picture names are relative to the reviewer's folder `look/`; they are not in the repository.

## Verdict in words
The three findings of round 3 are gone, with the same measurements. The new parts fit: the night lights come as a wrapped gift that falls, squashes, shakes and
pops, and their dots, the word NEW and the switch look like those of every other gift. The ticket of a locked level says one thing after the other and has air.
One small place stops the pass. Round 3 did not count the weak "+2" on the ball MORE of Result, because no player could reach it. The night lights are now one gift more, so
players do reach it, and it still has the contrast of round 3. The fix is one dark disc.

## The findings of round 3
| Round 3 | Now | How it was measured |
|---|---|---|
| 1 Sky stars on two words of the bar on ROAD | gone | brightest pixel behind HOME, STAR ROAD, TODAY and the counts: at most 15 of 255 over the ground (was 206 on 28), twelve pages at both sizes. Home and Settings have no fixed star there either (`m/bars.png`); what still passes is moving dust |
| 2 Two sizes of words on the small keys of Result | gone | both keys of a pair have one size on all 27 Result states: 16 px at 844x390 and 891x411; at 800x360 16, but 15.5 for TRY AGAIN with HOME and 14.5 for CHALLENGE with HOME. Room beside the words 9 px or more |
| 3 CLUNK AT NIGHT touches the arrows | gone | 9.4 and 8.8 px at 844x390, 8.5 and 8.9 at 800x360, 9.8 and 8.8 at 891x411 (were 1.8 to 4.3) |
| Not counted then: "+2" on the ball MORE | **still there, and now a player sees it** | finding 1 |

## What else was checked
| What | Seen | Pictures |
|---|---|---|
| Contrast of every word over its real pixels, about 6700 words | all at 4.5 (small) or 3 (large) or more, but for finding 1. Words behind an open card, ticket or dialog do not count | `con844.txt`, `con800.txt` |
| Smallest word, touch areas | 12.0 real px; no area under 56, none closer than 8 | same |
| Locked tickets (levels locked, lockedNear, lockedAgain, two, design), third, level 100 | nothing cut, nothing touches: at 800x360, the tightest, 7 px or more from the line of the lock to the key, between LEVEL 30 and UP TO, and between STRONGER ROBOT and its coin | `m/ticket844.png`, `m/ticket800.png`, `m/tick800b.png` |
| Result with the night lights, alone and beside a new hero | NIGHT LIGHTS in the large place under the ball, in two lines in a small one; 11 px or more to the main key at 800x360 | `m/res.jpg`, `m/res2.jpg`, `m/res8.jpg` |
| Dots: HEROES, the glass of DOT and of ZIP, COLOURS, the switch | the same mint dot everywhere; the dots of COLOURS and of the switch go once the switch was seen, the word NEW stays until it is used | `m/sw3.png` |
| A hero without a toy, the line of ROAD, the card ROCKY FAMILY | PUT A TOY ON FIRST stands alone and clear; NEXT ON THE ROAD, NEXT FROM THE LEVELS and THE ROAD IS DONE fit; the family card draws DOT | `m/ws.jpg`, `m/road.jpg`, `m/book.jpg` |
| The gift opens (16 ms steps) | falls, lands wide, shakes twice, ducks, pops with sparks; words and key fade in after it; no jump | `m/gift16.png`, `m/gift-over.png` |
| TURN ON to the hero page | the scene fade out of black, about 150 ms, the lights are on in its first frame | `m/turn.png` |
| The switch on the hero page | the hero ducks, spins and comes up lit; the prettiest move of the page | `m/sw2.png` |
| LESS FLASHING | Result fades in as a whole in about 150 ms, nothing falls; a tab fades in 150 ms; leaving Result see finding 2 | `m/lightsr.png`, `m/turnr2.png` |
| One sample each: cold start, travel by the bubble and back, tab slide | eyes, name, lights, hero, rail, cards, PLAY; the circle grows and closes evenly; no black, no jump | `m/cold.png`, `m/bubo.png`, `m/bubb.png`, `m/sw1.png` |
| Keyboard ring on six pages | visible on each, also on the small keys with their new widths | `m/focus.jpg` |
| `npm run lint:design`; tests of result, workshop, levels, road, hall | 0 findings in 20 files; 380 of 380 pass | - |

Not measured again, because the code did not change since round 3: long shelves, scrolling, the reward flight, the hand-over of ZIP, NOVA and GULP, the coast of the islands.

## Majors
None.

## Minors
1. **The "+2" on the ball MORE of Result is too weak, and players now meet it.** `src/scenes/GameOverScene.js:719` (the word), `:718` (the ball under it).
   White 16 px letters stand on the lit part of the blue ball. The worst tenth of the pixels behind them has **3.7 to 1 at both sizes, the limit is 4.5**; the worst pixel has 3.1, the middle 5.3
   (`m/plus2.png`). So the word can be read, but a quarter of it lies under the limit.
   Who sees it: ten levels won with DOT, one a day, 3-1 each, put through the game's own `recordMatch`, give NAP, STRIPES, WINDMILL, the night lights and five cards at level 10. The page then
   shows NIGHT LIGHTS, WINDMILL and MORE +2 (`more/result-real-844x390.png`). In 1350 made-up players up to level 30, 128 saw it at least once, at level 10, 20 or 30.
   How to see it: `dev/screens.html?screen=result&state=more` draws the same ball.
   Fix: a dark disc (black at 0.25) over the ball of MORE before its word is drawn. Computed on the real pixels: worst tenth 5.8, worst pixel 5.0. White letters alone are not enough (4.4 in round 3). Give the
   state `more` a match that really happens, so that this place is measured with the others.
2. **With LESS FLASHING on, every way out of Result is a hard cut.** `src/core/travel.js:47` (`resolveKind` leaves "fade" as it is), `src/core/nav.js:84`.
   TURN ON to the hero page and MAP to the islands change the whole page in one frame of 16 ms; MAP jumps from a mean light of 71 to 112 of 255 (`m/turnr2.png`, `m/calmmap.png`). A tab, a much smaller change, fades
   over 150 ms on the same setting. The rules disagree: `harness/design/lobby.md:137` says "every kind becomes a 150 ms cross-fade from the copy", and "fade" is one of the kinds in the table over it;
   `DESIGN.md:44` and `lobby.md:208` allow a cut, and a test holds it. It is as old as the travel itself, and TURN ON is a new road over it. No star was taken for it, because
   nothing moves, grows or flickers and two of the three rules allow it.
   How to see it: `result/lights` with `&reduce=1`, then TURN ON or MAP.
   Fix: with LESS FLASHING, let "fade" become "calm" when the way starts at Result and leads to a menu page. Or write in `lobby.md` that Result is left with a cut.

## Rubric
Same rows as round 3.
| Row | Round 3 | Now | Why |
|---|---|---|---|
| T1 ★ tokens | 3 | 3 | lint 0 |
| T2 type | 2 | 3 | one size in every pair of keys |
| T3 colour | 3 | 3 | |
| T4 layout, rhythm | 2 | 3 | no star on the bar, no name at the arrows |
| V1 coherence | 3 | 3 | the night lights look the same in the bubble, on Result, on the switch and in the book |
| V2 one set of parts | 3 | 3 | |
| V3 density | 3 | 3 | the locked ticket with two gifts is the fullest and still reads |
| M1 motion is there | 3 | 3 | |
| M2 motion quality | 3 | 3 | |
| M3 ★ reduced motion | 3 | 3 | finding 2 is a cut, not a movement; see there |
| A1 ★ touch | 3 | 3 | measured |
| A2 ★ contrast | 3 | **2** | finding 1: 3.7 where 4.5 is needed, on a page that players reach |
| A3 ★ keyboard and focus | 3 | 3 | |
| A4 ★ three sizes, longest numbers | 3 | 3 | nothing cut at any size |
| C1 words | 3 | 3 | |

Sum 44 of 15 rows: 2.9. Round 3: 43, 2.9.

## The two weakest pages
1. **Result on a very good day** (a new hero and four more things). It holds the most, and its smallest ball has the weakest word (finding 1).
2. **MAP with the ticket of a locked champion at 800x360.** Nothing touches, but title, coins, plan, rival, two lines, two gifts, the lock and the key share 210 by 280 px.

## An idea, not a finding
TURN ON leads to a page where the lights are on already. The duck and spin that the switch plays there (`m/sw2.png`) would be the better moment for the player who has just won them.

## Not verified
Colours and brightness on a real screen, and smoothness: this machine has no graphics card, and no phone was used (that is T-367).
The whole `npm test` and `npm run build` were not run here, only the five test files named above.
