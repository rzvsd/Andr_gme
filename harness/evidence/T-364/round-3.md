# T-364 round 3, with the tap guard and the map of T-361 round 2, behaviour and code review

Result: **fail** (0 blockers, 1 major, 6 minors). Behaviour score **4.4 of 5** (book 4.7, free duel 4.6, settings 4.0; 4.5 needed).

The major is one layout number: the taller START OVER? dialog puts RESET over RESET PROGRESS, so two taps on one spot erase the save.
All 9 findings of T-364 round 2 and all 7 of T-361 round 2 are closed as reported there. The major and minors 2 to 5 below come from
the fixes or from an edge they left open.

Commit b1863ca. The nine test files: 284 of 284 pass. `npm run lint:design`: 0 findings. No page error in any run.
Real touches in the running development build, with a stepped clock (16 ms a frame) unless "real time" is said. Times between taps are
from finger down to finger down. Not run here: the full test run and the build. Not verified: the owner's phone.

## The findings of the last two reviews
| Finding | Seen now | |
|---|---|---|
| T-364 1, START OVER? out of its panel | Inside at 844x390, 800x360 and 891x411 with 1, 37 and 9999 levels. Longest line ends at 631, the inner edge is 672 | fixed, but see 1 |
| 2, NOT SAVED over the title | At 800x360: title ends at 324, words 408 to 496, stars from 604 (29997 stars). Clear at the three sizes | fixed |
| 3, two quick taps on a shelf arrow | One, two (120 to 300 ms) and three taps all rest at the end of MOMENTS (500). Right, then left at once: back to 0 | fixed |
| 4, a resting thumb | Book, STAR ROAD, hall and map follow the second finger; the thumb taps nothing afterwards | fixed, see 4 |
| 5, the arrow up to a new card | It goes up to the shelf, ROAD does not move, no second arrow is drawn there | fixed |
| 6, NOW after REPLAY TUTORIAL | VS ROOKIE, THE TUTORIAL AGAIN, NOW under the rank of the save | fixed |
| 7, double tap on a card | Stays open with 2, 3 and 4 taps | fixed |
| 8, keyboard | See the next table | fixed, see 6 |
| 9, tests | Written | fixed, see 7 |
| T-361 1, meant taps dropped | QUIT, then MAP or TODAY 200 ms later: counts. PLAY 300 ms after QUIT: counts | fixed, see 3 |
| 2, three taps, QUIT | Name x3 and x4 keep DOT. QUIT x2 and x3 at (590,292) and (600,300) end on Home | fixed, see 2 and 5 |
| 3, cards on the same page | Gift, card, ABOUT, PRIVACY, RESET PROGRESS (in its middle): stay open | fixed, see 1 |
| 4, stops in a sail | 27 of 28 at 844x390, 27 of 29 at 800x360, 60 to 650 ms after an arrow. The others lay under the key TO LEVEL. Windows and castle too, at rest and in a sail | fixed |
| 5, long numbers | LEVEL 1000 with its flames, 9999 stars, 99999 coins and TO LEVEL 10000 are clear at 844x390 and 800x360 | fixed |
| 6, Enter on LOCKED | It shakes and sends the locked sound and the light vibration | fixed |

## What else was checked
| Check | Seen |
|---|---|
| The guard: 2, 3 and 4 taps, 100 to 300 ms apart, on 20 controls (name, rail, TODAY, bubble, gear, hero, both PLAY keys, HOME, cards, gifts, dialogs), some also at 800x360 with REDUCE FLASHING | Always the same end as after one tap |
| Keys inside dialogs twice (CLOSE, KEEP PROGRESS, the ticket of a gift), 100 to 320 ms | Nothing behind them is hit |
| PAUSE x2 and x3, RESUME x2, a finger on the place of PLAY in the first frame of a match, stick and SHOOT at once | A match takes every touch |
| Result: MENU and the small card, 2 and 3 taps, real time | Home, and the book with the card open |
| Keyboard in the book: four arrows (also held, also with REDUCE FLASHING), Tab, Enter, Escape on HEROES, MOMENTS and RECORDS, with an open card, with a card opened from the hall | The ring goes from card to card, shelf and page follow, USE works with Tab and Enter, Escape closes the card and then leaves. After a card closes the ring is on that card. On RECORDS the arrows do nothing and Tab goes round the bar |
| Walk with touch at 844x390 and 800x360: book, card, USE, swipes, RECORDS, free duel, settings, all three dialogs, REPLAY TUTORIAL | All right. Nothing cut, every BACK true, the switches are stored |

## Findings
### Major
1. **Two taps on one spot of RESET PROGRESS erase the whole save. New with this change.**
   Where: `src/scenes/SettingsScene.js:47` (`height: 288`); the place of the buttons comes from `dialogLayout`, `src/ui/uiKit.js:1518`.
   What: the panel grew by 24 px, so RESET now stands at y 276 to 340. RESET PROGRESS starts at y 328. They share 12 px in height, x 216 to 344.
   Before, RESET ended exactly at 328. The guard covers only the first 350 ms.
   - Tap (280,334), tap the same spot 460, 500 or 700 ms later: 37 levels, 250 stars and 940 coins are 0. All tries, at the three sizes.
   - Tap (280,332), then 6 px higher after 120 or 200 ms: also erased. The guard lets it through, because it is outside the first control.
   In the middle of the key (y 345 and lower) nothing happens. It is a small strip, but it is the only loss in the game that cannot be
   undone, and `harness/DESIGN-DIRECTION.md` asks for "two actions in two places".
   See it: a rich save, Settings, two taps at (280,334) half a second apart.
   Fix: the three lines fit a panel of 264 with `bodyTop: 88` (lines at 88, 114 and 140, buttons from 168). RESET must also end at least one
   gap (10) above RESET PROGRESS: move this panel 12 px up, or make room between the lines. Add a test: the touch rect of RESET, grown by 10 px,
   does not meet the one of RESET PROGRESS. Correct the table in `harness/DESIGN-DIRECTION.md`.

### Minor
2. **The guard looks at when a tap is read, not when it was made. A slow first picture lets it through.**
   Where: `src/core/Game.js:798` and `:801` (`clockMs()`).
   What: while the first frame of a new place is drawn, the second tap waits. If that takes longer than 350 ms, the guard is over when the tap is read.
   - Real time, no stop forced: start the game, one or two seconds on Home, PLAY, Result (the match was ended by its own `finish`, not played
     out), MAP twice (200 to 280 ms). In 2 of 7 tries a match started; three more were less than 40 ms from it.
   - With the Result opened straight after the start: 7 of 7. With the map warm (Home rested 7 to 8 s first): 0 of 8.
   - With 450 ms forced into the first frame: name x2 changes DOT to CLUNK and saves it, the first finding of T-361.
   Minor, because it needs a place that was not drawn yet, and this machine has no graphics card. How long a phone stands still there is
   not known. If it does on the phone, this is a major.
   Fix: compare `event.timeStamp` of the touch with `untilMs` (the same clock as `performance.now()`), and count on from it.
3. **A swipe soon after a card was closed is dropped whole.**
   Where: `src/core/Game.js:820`.
   What: tap beside an open card at (700,140), then swipe the shelf from there 250, 350 or 420 ms later: the shelf stays at 0 for the whole
   swipe. After 460 ms, or from 80 px beside, it runs. The same on STAR ROAD beside a ticket. A child who closes a card and goes on
   swiping with the same thumb gets no answer. A swipe is never the second half of a double tap.
   Fix: give the touch to the scene with a mark (`pointer.echo`). It may drag, but it presses nothing.
4. **Two fingers: now the first one can lose its swipe.**
   Where: `src/scenes/LanternBookScene.js:370`, `src/scenes/LevelsScene.js:231`; the same line in `HallScene.js:253` and `RoadScene.js:410`.
   - Finger 1 goes down, another touch lands 30 ms later, finger 1 swipes 200 px: the shelf and the map stay where they are, also when the
     other touch is gone again. By the old code finger 1 kept the page.
   - A thumb that went down on the top bar and slipped 10 px scrolls nothing (`axis` is "none"), but no other finger can scroll the book
     until it is lifted.
   Fix: remember the start of every finger that is down; the first one that moves 8 px gets the page. "none" keeps nobody out.
5. **A second tap just outside the first control gets through.**
   Where: `src/core/Game.js:798` (`inside(echo.rect, x, y)`).
   What: QUIT TO MENU at (603,301), then (608,306) after 180 ms: a new match starts, at 844x390 and 800x360. It is also the second case of finding 1.
   The rims of name, HOME, HEROES and a card were tried too and did no harm.
   Fix: grow the remembered area by 8 px. The gap between controls is 10, so the neighbour stays free.
6. **The ring of the keyboard has no left side on the first card of a shelf.** `src/scenes/LanternBookScene.js:622`.
   The shelf is cut at the left edge of its first card, and the arrow keys start on that card. Only for the game in a browser.
   Fix: cut 4 px further left.
7. **Two new rules are held by no test.** Taken out one by one in a copy of the code, the tests stay green: the resting thumb in the hall
   (`HallScene.js:253`; hall, home, marks, nav, workshop and progress were run), and in the book that no other finger taps once one drags
   (`LanternBookScene.js:389`). Eight other faults were caught. Fix: one short test each, with finding 4.

## As a player
The book is now one of the nicest places of the menu: quick taps, quick arrows, swipes and BACK all do what a child expects. Free duel says the
same as RECORDS. Settings are clear and quiet, and the text of START OVER? is easier to read than before. Only the place of its RESET key is wrong.

## Order for the builder
Finding 1 first (one number and one test). Then 2, 3 and 5 together in `Game.js`, then 4 in the four scenes with the tests of 7, then 6.
