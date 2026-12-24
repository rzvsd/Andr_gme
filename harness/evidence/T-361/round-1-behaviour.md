# T-361, round 1, behaviour review

Result: **fail** (0 blockers, 3 majors, 7 minors). Behaviour score **4.2 of 5**.
Reviewed: HEAD 84fffeb, in the running development build, with real touches and keys and a stepped clock (frames of 16 ms).
Not seen: the owner's phone. How smooth it runs there is not verified. This computer was busy, so no frame time is reported.

## What was checked
| Check | Seen | |
|---|---|---|
| BACK on every page | HOME on levels, duel, hall, road (both tabs), book (three tabs) and settings; HALL on the hero page; RESULT on the book opened from a result, also after two tab changes. Each leads where it says | pass |
| Two taps to Home, no dead end | One tap from every page, also from the hero page (HOME); only the book opened from a result goes back to the result first. Escape goes one level up, also in the middle of a tab change | pass |
| Stars and coins on the same pixels | The rects of both counts are equal on all 11 pages at 844x390, 800x360 and 891x411. The hero page leaves the stars out, as the brief says | pass |
| Bar in a tab slide | The part with the counts does not change by one grey value in seven slides (MAP, ROAD, BOOK), also with REDUCE FLASHING | pass |
| Travels, 22 filmed (open, close, slide, carry, iris) | No black frame, no cut, no flash. The circle moves in every frame and closes into its control | pass |
| Text over text | Only in the cross-fade of a slide, about 0.1 s, as the brief describes it | pass |
| BACK in a travel | MAP then BACK after 120 to 260 ms: Home, clean. Before the switch (60 ms) the second tap is ignored | pass |
| Double tap | Finding 1 | **fail** |
| Swipe, arrows, TO LEVEL | A long swipe sails one island, a short one springs back, three fast taps sail three. TO LEVEL 5 comes back from island 5. A second finger on BACK works in a swipe | pass |
| Tickets | Open, done (2 of 3 flames), locked, champion and two robots read well. Findings 2 and 3 | **fail** |
| After a level (won 5, won 10, lost 5) | Started with PLAY on the map; the match was not played out, its result was written with the game's own `recordMatch`. 27 to 32 stars and 240 to 290 coins; 67 to 72 and 240 to 350; 27 to 30 and 240 to 245. Equal to the save, once, inside 1.6 s; Home does not pay again. A touch at 0.8 s shows the true values at once. The hero hops from 5 to 6 | pass |
| PLAY | The dark circle closes on the PLAY key, then the match fades in. The travel table of the brief says "on the hero"; a test wants the key, so this is not counted | pass |
| REDUCE FLASHING | Every travel is a cross-fade of about 150 ms. At rest only the heroes move on the map, and nothing on FREE DUEL and in SETTINGS. Findings 9 and 10 | pass |
| Large numbers | 1234 stars and 12850 coins: nothing overlaps; at 800x360 only 1 px is left between them | pass |
| `tests/levels.test.js` | 16 of 16 pass. No page error was seen | pass |

Look: the bar is calm, and the same everywhere. The map is the best page of the menu: a child sees where the hero stands, what is
done and what comes next. What pulls the score down is what happens at a second tap, and a ticket that is not finished.

## Findings

### Major
1. **A double tap does two things, and one of them changes the hero in use.**
   Where: `src/core/Game.js:779` (`routePointerEvent`): from the switch on, the new page takes every touch, also while the old
   picture still covers it. Not a file of this task.
   What: two quick taps on the hero's name on Home open the hero page and also press its arrow (`WorkshopScene.js:201`), which
   stands under the finger. The hero in use changes from DOT to CLUNK and is saved. 18 of 18 tries, at three sizes, with 100, 180 and
   280 ms between the taps, also with REDUCE FLASHING. At the second tap the picture can still be Home. The same cause:
   - HOME on the hero page, tapped twice, opens SETTINGS, because the gear stands on the same place (3 of 3);
   - HEROES tapped twice picks DOT, so the new hero that was to be shown is not;
   - the bubble of a new toy tapped twice picks another toy (HOUSE).
   See it: middle save, Home, tap the name twice 0.2 s apart.
   Fix: remember the place of the touch that started a travel. Until about 350 ms after it, ignore a touch that starts within one
   touch size (56) of that place, unless it hits BACK. A fast BACK and taps elsewhere stay as they are. Add a test for name and HOME.

2. **"+10 FOR EACH NEW FLAME" runs out of the ticket.**
   Where: `src/scenes/LevelsScene.js:413`.
   What: at 800x360 the line ends 12.6 px outside the ticket, on the sea. At 844x390 it ends 2.7 px before the edge, where all other
   text keeps 12. It shows on every level that was won with one or two flames. At 891x411 the save had no such level.
   See it: 800x360, levels "2332", MAP, tap stop 1.
   Fix: shorter words, for example "+10 PER NEW FLAME", or the flame glyph in place of the word; and a test that measures every
   line of the ticket against its inner width at 800x360.

3. **The big LOCKED key of the ticket is dead.**
   Where: `src/scenes/LevelsScene.js:172` (`disabled: !this.open`).
   What: a tap gives no shake, no sound and no vibration; no event leaves the page. The brief (section 4) says "Locked: the shake, the
   lock sound, no action". The other tab does it: SPIRE shakes, sounds and ticks.
   See it: MAP, stop 7, tap LOCKED. Then FREE DUEL, tap SPIRE.
   Fix: `locked: !this.open` in place of `disabled`, and draw the locked panel through `kitPress`, so it shakes.

### Minor
4. **The hero covers the arrow on the first stop of an island.** `src/scenes/LevelsScene.js:52` and `:260`. On level 11 (21, 31 ...)
   DOT stands on half of the left arrow, and a tap on his head sails to the island before. See it: ten levels won, MAP.
   Fix: move the left arrow up or down, clear of a hero of 47 px on stop 1.
5. **The round windows and the castle do not answer.** `src/scenes/LevelsScene.js:173` and `:361`. The window of HOOP over stop 6, the
   window of NAP and the castle look like the things to tap, and nothing happens. Fix: they pick their level (6 and 10).
6. **The last island that can be looked at is half finished.** `src/scenes/LevelsScene.js:119`. At level 5 it says LEVELS 101-110, but
   only stops 101 to 105 are there; the way goes on empty and the castle has no stop. See it: tap the right arrow ten times.
   Fix: round `last` up to the end of its island.
7. **Stops take touches while the island still sails.** `src/scenes/LevelsScene.js:174` lists them where they will stand. 0.12 s after
   the arrow a tap on the picture of DOT picked level 12. Fix: test the stops at `this.at`, or take none until the island has landed.
8. **With two robots the blaster of the first one lies over the plan of the map.** `src/scenes/LevelsScene.js:57`. See it: stop 6.
   Fix: a narrower plan or a smaller gap for two.
9. **REDUCE FLASHING: another island is a cut.** `src/scenes/LevelsScene.js:223`. The whole island changes in one frame, also when a
   swipe is let go half way (0.375 to 1 in one frame). Fix: the 150 ms cross-fade the tabs have.
10. **REDUCE FLASHING: the lit tab is ahead of its page on the first visit.** `src/core/Game.js:270`. FREE DUEL is lit for four frames
    while the islands still stand there; the wait for a page that was never drawn is left out for a slide, not for its calm form.
    Fix: leave it out also when the travel has a `region`.

## Order for the builder
1. Finding 3, then 2, in `LevelsScene.js`, with a test each. 2. Finding 1 in `Game.js`, by the owner of that file.
3. Findings 4 to 7 while the file is open. 4. Findings 8 to 10 when there is time.
