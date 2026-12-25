# T-364 round 4, with the finger code it shares with the road, the hall and the map, behaviour and code review

Result: **pass** (0 blockers, 0 majors, 6 minors). Behaviour score **4.7 of 5** (book 4.7, free duel 4.7, settings 4.8).

Commit e29dec4 against b1863ca. All 7 findings of round 3 are gone, the major too: no way was found to erase the save by accident.
Minors 1 to 3 are new with this change. All three have a small fix that was tried in a copy: the fault is gone there and the nine test files stay green.

The nine test files: 381 of 381 pass. `npm run lint:design`: 0 findings. No page error in any run. Real touches in the running development
build with a stepped clock, unless "real time" is said. Not run here: the whole suite and the build. Not verified: the owner's phone.

## The findings of round 3
| Finding | Seen now | |
|---|---|---|
| 1, two taps on RESET PROGRESS erase the save | RESET stands at y 244 to 308, the button under it starts at 328. Three taps, 120 to 900 ms apart, with a slip of up to 18 px: 844x390 16 times, 891x411 6 times, 800x360 five series of two to four taps. The save is whole every time | gone |
| 2, a slow first picture lets the second tap through | Real time, 450 ms forced into the first frame: name, MAP, TODAY, bubble. The second tap is read about 200 ms after the guard ended, and presses nothing. DOT stays | gone |
| 3, a swipe soon after a close is dropped | Card closed at (700,140), swipe from there after 250, 350, 420, 460 ms: the shelf runs each time. The same beside a ticket of STAR ROAD | gone |
| 4, the first of two fingers loses its swipe | Finger 1 swipes beside a palm that lands 30 ms later, in all four pages. A thumb that slipped on the bar is in nobody's way | gone, but see 1 |
| 5, a second tap just outside the first control | QUIT TO MENU at (603,301), then (608,306): Home. Other controls, 5 px inside their rim, second tap 6 px further out: same end as one tap | gone |
| 6, the ring has no left side | Whole on the first card, at rest and after scrolling | gone |
| 7, two rules without a test | Both are held now | gone, but see 4 |

## What else was checked
| Check | Seen |
|---|---|
| Series of 2, 3 and 4 taps, 90 to 300 ms apart, on more than 30 controls (Home, tabs, cards, tickets, dialogs, hall, hero page), some at 800x360 with REDUCE FLASHING and at 891x411 | Nothing pressed by an echo. Switches, upgrades and a card that turns count each tap, as they should |
| Reset, end to end | RESET erases all, keeps the settings, ends on Home; then RESET PROGRESS is off, and Home, book, hall and map show a new save. KEEP PROGRESS (once, three times), Escape, a tap beside it, a finger that slides from KEEP to RESET or off RESET, a cancelled touch, Enter twice: 37 levels stay. Text and keys are inside the panel at the three sizes |
| Meant taps soon after | A pod 150 ms after HEROES, another card 150 ms after a close: they count |
| Swipes in the first half second after BOOK, ROAD, MAP, HEROES and after a card | They run, nothing opens |
| Up to three fingers in random order of down, move, up and cancel | 30 runs each on book and road, 34 on the hall, 12 on the map in the game, and 4000 on each page without a browser: always at rest at the end, no finger left. No press left in the game (without a browser: 25 of 4000 in the book, see 1) |
| Escape in the middle of a drag, on all four pages | Home; the next visit scrolls as usual |
| Keyboard in the book: arrows (also held), Tab, Enter, Escape on the three tabs | Right each time |
| Walk at the three sizes: book, card, RECORDS, free duel, settings, three dialogs, REPLAY TUTORIAL | Nothing cut, every BACK true |
| Hero page, T-363 round 4 | Squash 0.64 to 0.74 of its height again (CLUNK 0.89), stretch 1.02 at most. Upgrades 0.7 s apart or slower: a jump and a squash for each. Faster (0.35 s): only the last one lands. See 3 |
| The words of the bar there: upgrades, a tap, the habits | UPGRADES, TOYS, COLOURS and DESIGNS stay clear (upgrades with all heroes but HOOP, habits with six, a tap with four). NAP's cap swings up to y 40, not 56 as noted, and hides the foot of the last L of HALL for 0.07 s |

## Findings
1. **minor, new. Two fingers that swipe together: the map springs back, the hall runs too far.**
   Where: `src/scenes/LevelsScene.js:240`, `src/scenes/HallScene.js:262`; the cause is `fingerMoves`, `src/ui/uiKit.js:712`.
   What: a finger that moves beside the one that drags is not followed, and nobody notes that it moved. When the first one lifts, the second one
   takes the page with its whole way.
   - Map, two fingers 70 px apart swipe 180 px, the one that leads lifts 16 ms earlier: the island stays, and the ticket shows its first level
     (25 became 21). It depends on which finger lifts first. In b1863ca both ways worked.
   - Hall, the same: 5 pods in place of 2, and the hero in use changes with it.
   - Book: one finger drags a shelf, another lands on the last card of the next shelf and slips 27 px to the edge: that shelf jumps, as if its
     arrow had been tapped (`LanternBookScene.js:419` asks where the finger lifted). That way out also forgets the pressed card; in the browser the
     `pointerleave` after it lets the card go.
   Fix, tried: in `fingerMoves`, when another finger drags and this one is 8 px from its start, take it out of `fingers` and cancel its press. One place for
   all four pages. Test: two fingers swipe the map together, either one lifts first, the next island stands.
2. **minor, new. STAR ROAD walks behind an open ticket.**
   Where: `src/scenes/RoadScene.js:425`.
   See it: a thumb rests on the road at (440,290), another finger taps a gift, then the thumb moves 200 px: the road runs on behind the WINDMILL ticket
   (764 to 1014). In b1863ca it stood still. The book asks for this (`this.opened`), the road does not.
   Fix, tried: no finger is followed while `activeDialog()`.
3. **minor, new, hero page. The next upgrade cuts the twirl: DOT shows its back, and one frame later its face.**
   Where: `src/scenes/versus/versusHeroLayer.js:411`.
   See it: POWER, then CHARGE 1.05 to 1.4 s later. The turn changes by up to 139 degrees in one frame, measured at 1.2 s, and the hero drops about 10 px in the same
   frame. All heroes but ZIP twirl. With 0.35 s between upgrades it falls out of the jump each time and never lands softly before the last one.
   It is one frame, and stars burst over it, so not a major. But it is the best moment of that page, and a child that buys one upgrade a second meets it.
   Fix, tried: start the next cheer when the hero stands (`!(motion.act === "win" && motion.state.bob > 0)`), and note the number in `actor.won` only
   then. It waits 0.55 s at most. After it: no cut at any pace, and four quick upgrades give four squashes in place of two.
4. **minor. The main rule of the double tap is held by no test.**
   Where: `src/ui/uiKit.js:651` (`if (pointer.echo) return true`).
   What: with that line taken out all 381 tests stay green, and no other test file of a menu page knows the word `echo`. Before, the touch was dropped in
   `Game.js` and a test held that. Without this line a double tap presses again on Home, in the settings, in every dialog, in the hall and on the bar.
   Of 37 rules of this change taken out one at a time in a copy, 9 were noticed (some of the others matter little). Worth a test of the others: the hall and the map start from where they are
   now (with 1), a finger that slipped on the bar of the book taps nothing, `tall` and `WIN_MS` on the hero page.
   Fix: in `kitTouch.test.js`, an echo on a control and on the button of a dialog: no press, no `ui_down`, no action.
5. **minor. Two documents still tell the old rule.**
   Where: `harness/design/lobby.md:115` to `:118` ("inside the area of that control is dropped"), `docs/ARCHITECTURE.md:245`.
   What: the area is 8 px larger now, the touch is marked and may drag, and the time counts from when the finger came down. ARCHITECTURE does not name
   `pointer.echo`, though a scene with its own `handlePointerDown` must look at it. The table in `harness/DESIGN-DIRECTION.md` 5.3 is right.
   Also: the limit of the stretch now stands twice, in `src/scenes/MenuScene.js:588` (`LIMIT`) and `src/hero/dots/motion.js:209` (`TALL_RATE`). Home could give `tall` too.
6. **minor, older. TO LEVEL goes away under the finger, and a second tap can pick the stop below it.**
   Where: `src/scenes/LevelsScene.js`, control `now`.
   See it: 14 levels beaten, map at level 1, two taps at (521,356), 220 ms apart: the ticket shows 14, not 15. One of 24 spots tried.
   Fix: `this.guardTap()` in its action.

## As a player
Settings are safe now, and the book answers every tap and swipe I tried with one finger as a child would expect. What is left needs two hands or
a quick buyer.

## Order for the builder
None of them stops the pass. 3 first (two lines), then 1 with its test, 2, 4, and 5 and 6 at the end.
