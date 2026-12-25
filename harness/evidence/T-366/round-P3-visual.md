# T-366, whole-menu panel, round 3: visual review

Result: **pass** (0 blockers, 0 majors, 3 minors). Rubric average **2.9** (2.3 needed), every starred row at 3, no row at 0.

Judged at commit `282014e`. All 123 states of `dev/screens.html` at 844x390 and at 800x360, 24 at 891x411, all of them at deviceScaleFactor 2,
and films on a stepped clock in steps of 16 ms. Picture names are relative to the reviewer's folder `look/`; they are not in the repository.

## Verdict in words
Both majors of round 2 are gone, with numbers to prove it, and nothing new of that weight came in. The page of the largest reward is now also the one
that reads best: the name of the power stands on a dark foot, the hero comes alive exactly where its picture stood. The nearest prize in its own colours,
the answer to a friend's challenge on a line of its own and the two keys of a played Daily make the pages say what comes next with one look.
The bar is one bar on every page and at every size. What is left are three small places.

## The findings of round 2
| Round 2 | Now | How it was measured |
|---|---|---|
| 1 (major) Name of a new superpower unreadable | gone | worst tenth of the pixels behind the word, NEW POWER / name: HOOP 8.6 / 11.0, ZIP 9.9 / 9.8, NAP 10.6 / 10.8, NOVA 8.8 / 9.1, RAY 7.6 / 10.4, GULP 7.9 / 8.4. Needed 4.5 / 3. All six heroes that open |
| 2 (major) Tabs of BOOK in another type at 800x360 | gone | every tab and way back on every page: 16.0 px in the display font, at 800x360 and at 844x390 |
| 3 Weak counts in the book | gone | shelf counts 6.3 or more (were 4.0), numbers under the heroes 5.7 or more (were 3.7). Lowest word of the book now 4.9 |
| 4 New hero jumps once | gone | at the hand-over the picture changes by 0.5 of 255 grey levels, same pose and size, for ZIP, NOVA and GULP; NEW fades over about 150 ms (`m/s16-hero.png`, `m/s16-nova.png`, `m/s16-gulp.png`) |
| 5 Next hero black on two pages | gone | NOVA on the road, NAP on Result in their own colours (`m/h5.jpg`, `m/h7.jpg`) |
| 6 Clock hands out of the rival's head | gone | SPIRE day: a plain window, no hands and no marks (`m/h5.jpg`) |
| 7 Water of two islands cut | gone | longest straight edge left of SNOW ISLE 36 device px, was 124; round on all islands seen (`m/isl2.png`) |
| 8 Stars read as the count of RECORDS | gone | 124 px from RECORDS to the star, 62 px from the stars to the coins |
| 9 Edges in the book | gone | cards end at 840; a card fades out at the shelf end (`m/shelfd.png`); arrows and tags stand clear (`m/h6.jpg`) |
| 10 New hero out of black, LESS FLASHING | gone | ZIP and GULP at 1.03 of their final brightness from their first frame (`m/calmhero.png`) |
| Idea: hero laughs after a loss | gone | it stands and looks (`m/h8.jpg`) |

## What else was checked
| What | Seen | Pictures |
|---|---|---|
| Contrast of every word over its real pixels, 272 pages, about 6100 words | all at 4.5 (small) or 3 (large) or more. Words behind an open card or dialog do not count. One exception that no player can reach, see below | `con844.txt`, `con800.txt` |
| Smallest word | 12.0 real px at all three sizes | same |
| Touch areas | none under 56, none closer than 8, all inside x 48 to 840 | same |
| Longest numbers and names: 9999 stars with 99999 coins, LEVEL 10000, BACK TO COPPER LIGHTHOUSE, five rows in YOU GOT | nothing cut, nothing on top of another word | `m/h4.jpg`, `m/tight.png`, `m/h7.jpg` |
| Cold start | eyes, name, lights, hero lands and squashes, rail, cards, PLAY, one shine; no jump | `m/cold5.png` |
| Travels: open, close, into a match | the circle grows and closes evenly; the hero lands as the circle passes | `m/open1.png`, `m/close1.png`, `m/play.png` |
| Tab slides on BOOK and ROAD | the line glides and the words change their light with it | `m/tabs16.png`, `m/rtab1.png` |
| Result with ZIP, NOVA, GULP and a wrapped gift | falls long, lands wide, shakes twice, ducks, pops; the hero shrinks into its sign and lands on the stage | `m/l-hero.png`, `m/gift.png` |
| Reward flight after a real match | stars, then coins, each count rises on landing, 27 to 31 and 0 to 60, done after about 1.6 s | `m/match.png` |
| LESS FLASHING: start, travel, tab, Result, way back | one plain cross-fade of about 150 ms, nothing flies or falls | `m/rt-o.png`, `m/rc.png`, `m/calmhero.png` |
| Keyboard ring, eight pages | visible on each, also on TRY AGAIN and PLAY of TODAY | `m/focus.jpg` |
| `npm run lint:design`; tests of Result and of the bar | 0 findings in 20 files; 163 of 163 pass | - |

## Majors
None.

## Minors
1. **Sky stars sit on two words of the bar on ROAD.** `src/ui/roadWorld.js:95-99` (`paintEvening`). One star touches the foot of the R of STAR ROAD, another the top of the O of
   TODAY, so they read as "STAṚ ROAD" and "TȮDAY". Bright dots of about 2 real px (206 of 255 on a ground of 28), at the same letters at all three sizes and on both tabs (`m/dots.png`).
   Fix: leave out the stars that fall into the band of the words (y 32 to 62, x 172 to 420), as `DARK_Y` does for the windows under the words of the page.
2. **Two keys side by side have words of 12 and 16 px.** `src/ui/uiKit.js:1137` (`plainButton`). After a beaten challenge TRY AGAIN has 12 px and HOME beside it 16 px; CHALLENGE beside
   HOME is the same on most Result pages (`m/h7.jpg`, result `challenge`). Both keys are 110 wide, so the long word has 75 real px of room at 800x360 and HOME has 20 too many.
   Fix: widths by their words, as the tabs have now: 124 and 96 let TRY AGAIN stand at 14 px. Or write both words of the row in the smaller size.
3. **CLUNK AT NIGHT stands 2 to 4 px from the arrow keys on the hero page.** `src/scenes/WorkshopScene.js:567`. At 800x360 3.4 px left and 2.8 px right, at 844x390 4.3 and 1.8 (`m/tight.png`,
   state workshop `night`). Nothing is cut, but the next longest line there (REACH 96 STARS) has 13.8 or more. Fix: a `fit` for this line that leaves 8 px on each side, or NIGHT LIGHTS as its title.

Not counted: the "+2" on the ball MORE of Result (`GameOverScene.js:714`) has 3.7 where 4.5 is needed. It shows only with four or more places under the hero. In 8640 saves run through `recordMatch`
that took 21 stars or fewer at level 10, 20 or 30, and nine beaten levels alone give 27. So a player does not see it. A darker middle of that ball settles it; white letters alone give 4.4.

## Rubric
Same rows as round 2.
| Row | Round 2 | Now | Why |
|---|---|---|---|
| T1 ★ tokens | 3 | 3 | lint 0, now with the book |
| T2 type | 2 | 2 | one bar type everywhere; finding 2 |
| T3 colour | 2 | 3 | one mint key per page, words on paint readable |
| T4 layout, rhythm | 2 | 2 | findings 1, 3 |
| V1 coherence | 2 | 3 | a thing looks the same on all pages, also the next hero |
| V2 one set of parts | 3 | 3 | |
| V3 density | 3 | 3 | RECORDS and the five rows of YOU GOT are the fullest and still read |
| M1 motion is there | 3 | 3 | |
| M2 motion quality | 2 | 3 | no jump left in any film at 16 ms steps |
| M3 ★ reduced motion | 3 | 3 | |
| A1 ★ touch | 3 | 3 | measured |
| A2 ★ contrast | 1 | 3 | measured |
| A3 ★ keyboard and focus | 3 | 3 | |
| A4 ★ three sizes, longest numbers | 2 | 3 | nothing cut, one type of bar |
| C1 words | 3 | 3 | |

Sum 43 of 15 rows: 2.9. Round 2: 37, 2.5.

## The two weakest pages
1. **Result without a new hero, at 800x360.** Good, but the two small keys have words of different size (finding 2), and it holds the most in the least room.
2. **ROAD.** The most beautiful sky of the menu, with two of its stars on the words (finding 1).

## Not verified
Colours and brightness on a real screen, and smoothness: this machine has no graphics card, and no phone was used (that is T-367).
The whole `npm test` and `npm run build` were not run here, only the two test files of the fixed majors.
