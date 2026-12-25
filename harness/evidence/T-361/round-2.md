# T-361, round 2, behaviour and code review

Result: **pass** (0 blockers, 0 majors, 7 minors). Behaviour score **4.6 of 5**.
Reviewed: commit 6f98fb9, in the running development build, with real touches and keys and a stepped clock (frames of 16 ms).
Times between taps are from finger down to finger down. Not verified: the owner's phone, how smooth it runs and how it feels there.

## Round 1, checked again
| Finding | Seen | |
|---|---|---|
| 1 double tap | Name x2 (100, 180, 280 ms; 844x390, and 800x360 with REDUCE FLASHING): DOT stays. HOME on the hero page x2: Home, no Settings. HEROES, TODAY and the bubble x2: only the place opens. MAP and MENU on the Result x2: no match starts, and the reward show now plays to its end | fixed, see 1 to 3 |
| 2 line out of the ticket | "+10 PER NEW FLAME" ends inside at 800x360. The text audit finds nothing in 8 states of the map at 800x360 and 3 at 891x411 | fixed |
| 3 LOCKED | It shakes, sends `pod_locked` and the light vibration, and goes nowhere | fixed, see 6 |
| 4 hero over the arrow | Levels 11 and 41: the arrow is clear of the hero | fixed |
| 5 windows and castle | Gate, roof, left tower and all three windows pick their level at three sizes, also with a finger that shakes 5 px or holds 1.2 s | fixed |
| 6 half island | Next level 1, 5 and 100: the last island is whole | fixed |
| 7 touches in a sail | No wrong stop is picked any more | fixed, see 4 |
| 8 blaster over the plan | Clear at stop 6, at 800x360 and 844x390 | fixed |
| 9 REDUCE FLASHING, island | Cross-fade for arrow, swipe and TO LEVEL, the bar stands. Three fast arrows sail three | fixed |
| 10 lit tab ahead | One frame at most | fixed |
| Code 1 | `backButton`, `iconPill` and `BACK_RECT` are gone from `src` and `tests` | fixed |

## What else was checked
| Check | Seen |
|---|---|
| Fast tour of 14 taps through MAP, HEROES, ROAD, BOOK, SETTINGS, TODAY and back, then PLAY; 250, 350 and 500 ms between taps | Every tap counts when it lands on the middle of its control |
| Tabs there and back, five arrows at 120 ms, four stops at 150 ms, stop then PLAY at 150 ms, BACK in a sail | All count |
| Swipes that start on the castle, its window or a stop | They sail and pick nothing. A drag straight up or down from the castle picks nothing |
| Short swipe, then a stop 100 or 300 ms later | Springs back, the stop is picked |
| After a level (level 5 won, a second tap on MAP) | 27 to 30 stars and 240 to 290 coins, equal to the save; the hero hops from 5 to 6 |
| BACK tapped twice | HALL x2 ends on Home, BOOK x2 with a card open too. The brief leaves BACK out of the guard, so this is not counted |
| Saves at level 1, 5, 11, 41, 100 and 10000; three sizes; arrow keys, Tab, Enter, Escape; mouse | Finding 5 and 6; no page error |
| The six named test files | 278 of 278 pass |
| 12 faults put into a copy of the code, one by one | The tests caught 8, see 7 |

**As a player.** A child sees where the hero stands, what is done and what comes next, and now everything that looks like a toy
answers. The sail, the hop to the next stop and the stars that fly to the bar feel like a good mobile game. What keeps it from
more: now and then a fast tap gets no answer at all, and the ticket is still the most wordy part of a page made for children.

## Findings (all minor)
1. **The guard drops taps that are meant.** `src/core/Game.js:138` and `:782`. The tap gets no press, no sound, nothing.
   - HOME at (84,54), then the upper part of the MAP disc at (84,108), 400 ms later: Home stays. The two controls are 20 apart, the
     guard reaches 56. The same at the near edges of ISLANDS and FREE DUEL (300 ms). On the middle of the controls it works.
   - Any switch within a second of any touch counts as made by that touch. Tap MAP, Android Back 400 ms later, tap MAP again
     300 ms after that: nothing. Also tap stop 1, Android Back, tap ROAD 250 ms later: nothing.
   Fix: set the guard only when the action of a control started the travel (`scene.fired`), and drop a touch only when it is
   also inside the `touch` rect of that control. Android Back and Escape then set none.

2. **The guard ends too early for a child who taps three times, and is off after QUIT.** `src/core/Game.js:138` and `:804`.
   Three taps on the name, 250 ms apart, or four, 180 ms apart: DOT becomes CLUNK and is saved. The hero page is fully open by then.
   QUIT TO MENU tapped twice at its lower right corner (590,292): a new match starts, because PLAY lies there.
   Fix: each dropped touch starts the 350 ms again; and leave out only the way into a match and the Result after it, not `versus` to `menu`.

3. **A card that opens on the same page has no guard.** `src/ui/uiKit.js:1429` (scrim), `src/scenes/LanternBookScene.js:254`.
   A double tap (180 or 300 ms) on a gift of STAR ROAD, on a card of the book or on ABOUT opens the card and closes it at once: the
   child sees a flash and nothing. Not new, and nothing is lost; the cause is that of finding 1 of round 1.
   Fix: the scrim takes no touch near the tap that opened the card, for the same 350 ms.

4. **For half a second after an arrow a stop does not answer.** `src/scenes/LevelsScene.js:201`. Arrow, then stop 13: ignored at 450 and
   550 ms, picked at 650 ms. At 550 ms the island is only about 25 px from its place, so the finger is on the stop.
   Fix: test the stops, windows and castle where they are drawn (`nodeAt(n, this.at)`), as round 1 proposed first.

5. **Long numbers do not fit.** `src/scenes/LevelsScene.js:436`. On a level that was won the title runs into the flames: at 800x360
   it touches the first one from LEVEL 200 on (4 px) and covers it at LEVEL 1000 (20 px); at 844x390 from LEVEL 1000 on (6 px).
   With four digits "TO LEVEL 10000" fills its key from edge to edge, and 9999 stars touch the coin, at 800x360.
   The audit does not see it: it compares texts, not glyphs. See it: a save with 9999 levels, stop 1000.
   Fix: give the title the width that is left as `fit` and a smaller size when it is still too long, or put the flames on the line of the kind.

6. **Enter on a locked level does nothing.** `src/scenes/LevelsScene.js:106` and `:176`. With no focus the key calls `play()`, which
   returns in silence: no shake, no sound. A tap does both. Keyboard only.
   Fix: press the control `play` in place of calling `play()`.

7. **Four fixes are not held by a test.** Taken out one by one, all of `levels`, `gameCore`, `travel` and `kitTouch` still pass:
   the guard off after a match and the limit of one second (`Game.js:138`), no wait for a calm tab (`Game.js:276`), and the shorter line
   of the ticket (only the audit script sees it, and `npm test` does not run it).
   Fix: a test for each; for the ticket, measure every line against its inner width at 800x360.

## Order for the builder
Findings 1 to 3 together (one guard, with their tests), then 4 and 5 in `LevelsScene.js`, then 6 and 7.
