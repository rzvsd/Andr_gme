# T-366, whole-menu panel, round 5: visual review

Result: **pass** (0 blockers, 0 majors, 2 minors). Rubric average **2.9** (2.3 needed), every starred row at 3, no row at 0.
One caution about the starred row A2: it holds in all 133 states, but not on one ball of STAR ROAD that a player sees only after 999 won levels (finding 1).

Judged at commit `3004a7f`. All 133 states of `dev/screens.html` at 844x390 and at 800x360, 28 at 891x411, all at deviceScaleFactor 2, and films on a
stepped clock in steps of 16 ms. Picture names are relative to the reviewer's folder `look/`; they are not in the repository.

## Verdict in words
Both findings of round 4 are gone, with the same measurements. The dark ball MORE has the rim, the gloss and the size of its neighbours and is only deeper in
colour, so it reads as one of the set that holds a number. With LESS FLASHING on, Result now melts into every menu page and back, where it was a cut. The bubble leads
to a tile that is lit in white for about a second, so the way ends at the thing it named. What is left are two small places at the edge of the game.

## The findings of round 4
| Round 4 | Now | How it was measured |
|---|---|---|
| 1 "+2" on the ball MORE of Result too weak (3.7 to 1, needed 4.5) | gone | worst tenth of the pixels behind the word **7.1** at 844x390, 800x360 and 891x411, middle 8.8 to 9.1; under the letters themselves the worst pixel has 6.9. While the ball opens (every 32 ms) never under 6.9. With LESS FLASHING ball and word fade in together and stand at full strength after about 150 ms, 7.1. The state `more` is now a won level 10 with NAP, night lights, WINDMILL and two more (`m/balls.png`, `m/open844.png`) |
| 2 With LESS FLASHING every way out of Result is a hard cut | gone | share of the change per 16 ms frame: 0.20, 0.38, 0.54, 0.67, 0.78, 0.86, 0.92, 0.96, so a cross-fade of about 150 ms. The same curve for Result to Home, MAP, the hero page (by PUT IT ON and by MAKE A TOY BIGGER) and the book, and for the book back to Result. No black, no frame that jumps, the hero is in both pictures (`m/calmhero-m.png`, `m/calmmap-m.png`, `m/calmbook-b.png`). Result to REMATCH stays a cut, as `lobby.md` 5 says |

## What is new in this round
| What | Seen | Pictures |
|---|---|---|
| The balls under the hero, side by side | one set: same rim of gold, gloss, size and pop. 18 px or more between their words at 800x360 (14 in the second line), 21 to the main key | `m/balls.png`, `m/open844.png` |
| n LEVELS TO GO on a locked ticket | every kind of level (eight kinds, with none, one and two gifts, far levels up to 110) at three sizes: 12 px, 28 px or more to each side, 14 px or more to the line over it, 16 px or more to PLAY; nothing cut, nothing touches. The same number as the bubble in the states with the same way (ZIGZAG: 6 from level 45, 3 from level 48) | `m/kinds800.png`, `m/tick844.jpg` |
| The tile that the bubble lights | MOON: white frame and light veil from the first frame of the page, about 1.2 s, then it fades; the green frame of the toy in use stays apart from it. Words on it 11 to 1. With LESS FLASHING it comes with the cross-fade | `m/bubmoon-o.png`, `m/bubmoon-lit.png`, `m/bubmoonr.png` |
| NOT SAVED on the hero page after PUT IT ON on ROAD | two lines between the arrows, clear of both at all sizes, there from the first frame; but the name over them is the wrong one, finding 2 | `m/ns.jpg`, `m/lit8.jpg` |
| The bubble after PUT IT ON | the new line (NEW CARD, TWO TOWERS) stands from the first frame; the toy is on the hero | `m/puton.png` |

## The whole again
| What | Seen | Pictures |
|---|---|---|
| Contrast of every word over its real pixels, about 6700 words | all at 4.5 (small) or 3 (large) or more; the lowest is 4.7. Words behind an open card, ticket or dialog do not count | `con844.txt`, `con800.txt`, `con891.txt` |
| Smallest word, touch areas, overlaps | 12.0 real px; no area under 56, none closer than 8; no two words touch | same |
| All states as sheets, 844x390, 800x360, samples at 891x411 | no state is cut, empty or out of the set | `m/home-a.jpg`, `m/home-b.jpg`, `m/duel.jpg`, `m/hall.jpg`, `m/ws.jpg`, `m/levels.jpg`, `m/road.jpg`, `m/book.jpg`, `m/res-a.jpg`, `m/res-b.jpg`, `m/h800a.jpg` to `m/h800d.jpg`, `m/s891.jpg` |
| Cold start | eyes, name, blink, lights, hero lands wide, rail, cards, PLAY last | `m/cold.png` |
| Travel open and close (HEROES) | the circle grows from the disc and closes into it; the hero lands when it has passed | `m/travel-o.png`, `m/travel-b.png` |
| Tab slide (STAR ROAD to TODAY) | even, no jump | `m/tab.png` |
| A gift opens | falls, lands wide, shakes, ducks, pops with sparks | `m/gift.png` |
| Reward show on Home | stars fly, the count rises 27 to 30, coins 0 to 15, the hero cheers and spins, the bubble turns once; with LESS FLASHING the new values stand at once and only the hero's cheer stays | `m/reward.png`, `m/rewardr.png` |
| Keyboard ring on the new parts | clear on the ball MORE, on a page with a locked ticket, on the hero page, on Home | `m/focus.jpg` |
| `npm run lint:design` | 0 findings in 20 files | - |

Not measured again, because the code did not change since round 4: long shelves, scrolling, the hand-over of ZIP, NOVA and GULP, the coast of the islands, the switch of the night lights.

## Majors
None.

## Minors
1. **The number of the next level on the last ball of STAR ROAD is as weak as "+2" was, from level 1000 on.** `src/scenes/RoadScene.js:724` (the ball under it: `src/ui/roadWorld.js:315`).
   Up to 999 the number is 24 px, where 3 to 1 is enough (level 104: 3.9). From 1000 on it is 16 px, where 4.5 is needed, on the same lit blue ball: worst tenth **4.2** at 844x390 and 4.1 at 800x360 and
   891x411, middle 5.2; a third of the letters' own pixels lies under 4.5 (`m/road1013.png`).
   Who sees it: only a player with 999 won levels, every gift of the road and every gift of the levels. The tag right under the ball says LEVEL 1013 at 12.6 to 1, so nothing is lost. That is why A2 keeps its 3.
   Who reads the row to the letter, for every state the game allows, must write 2; the fix is small enough not to argue about it.
   How to see it: `road/doneAll` with 1012 won levels in the save. No dev state shows it, `doneAll` stops at 104.
   Fix: the disc `ROAD_LOOK.moreShade` on the ball before the number, as on MORE. Let `doneAll` or a new state stand at level 1013, so that it is measured with the others.
2. **NOT SAVED stands under the name of a toy that is saved.** `src/scenes/WorkshopScene.js:573` (the name), `:583` (the two lines).
   PUT IT ON for LIGHTHOUSE while the phone refuses the save: the tile of LIGHTHOUSE is lit, and under the hero stands TREE, NOT SAVED ON THIS PHONE. TREE is the toy the buttons are for, and it is saved.
   The same after a tap on the tile LIGHTHOUSE itself (`m/ns.jpg`, `m/tilesave.jpg`). That tap is older than this round; the way from ROAD is new. Rare, but the one line that has to be exact then is not.
   How to see it: `road/ticketYours`, let `Storage.prototype.setItem` throw, tap PUT IT ON.
   Fix: while `notSaved` holds, show the name of the thing that was refused on TOYS, or the name of the hero as on the other tabs.

## Rubric
Same rows as round 4.
| Row | Round 4 | Now | Why |
|---|---|---|---|
| T1 ★ tokens | 3 | 3 | lint 0; the new shade is a token |
| T2 type | 3 | 3 | one size in every pair of keys |
| T3 colour | 3 | 3 | |
| T4 layout, rhythm | 3 | 3 | |
| V1 coherence | 3 | 3 | bubble, ticket and Result count the same way with the same words |
| V2 one set of parts | 3 | 3 | the ball MORE belongs to its neighbours |
| V3 density | 3 | 3 | |
| M1 motion is there | 3 | 3 | |
| M2 motion quality | 3 | 3 | |
| M3 ★ reduced motion | 3 | 3 | the last hard cut between menu places is gone |
| A1 ★ touch | 3 | 3 | measured |
| A2 ★ contrast | 2 | 3 | "+2" at 7.1; every word of all states at its limit or over it. Exception beyond level 999: finding 1 |
| A3 ★ keyboard and focus | 3 | 3 | |
| A4 ★ three sizes, longest numbers | 3 | 3 | nothing cut at any size |
| C1 words | 3 | 2 | finding 2 |

Sum 44 of 15 rows: 2.9. Round 4: 44, 2.9.

## The two weakest pages
1. **Result on a very good day** (`result/more`). It reads, and its last weak word is gone, but it still holds the most: three columns, two heroes, a card, three balls, five rows and four keys want to be seen at once.
2. **FREE DUEL.** It is correct and clear, but the only place of play without any hero, and the flattest: three pictures and a row of small robots with 12 px words. Next to the islands one tab away it looks like a form.

## An idea, not a finding
On Result the two small gifts wait as wrapped balls; the place of MORE is empty until sparks burst there and the ball pops out of nothing (`m/open844.png`). A wrapped ball there too would make three of a kind from the start.

## Not verified
Colours and brightness on a real screen, and smoothness: this machine has no graphics card, and no phone was used (that is T-367).
`npm test` and `npm run build` were not run here.
