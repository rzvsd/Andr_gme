# T-364 and the last part of T-366 (hero layer), round 2, behaviour and code review

Result: **fail** (0 blockers, 2 majors, 7 minors). Behaviour score **4.4 of 5** (4.5 needed).

Both majors are texts in Settings that run out of their place. They are new: they came with the fixes of findings 8 and 9 of round 1.
Each is a small change. The four behaviour majors and the code major of round 1 are closed. The book now moves like STAR ROAD.

Commit 6f98fb9. Tests of the task (7 files): 237 of 237 pass. `npm run lint:design`: 0 findings. No page error in any run.
Not run here: the full test run and the build. Nothing was tried on a phone, so the feel there, the vibration and the sound are
not verified.

## Round 1 findings, seen in the running game
| Finding | Now |
|---|---|
| Behaviour 1 (major), BACK with an open card | **Fixed.** BOOK closes the card. A card opened from the Result says RESULT and goes straight there, also with Escape. After a tap beside it the shelves say RESULT, and that is where BACK goes |
| 2 (major), refused save on FREE DUEL and USE | **Fixed.** TOWER stays lit, the key says TOWER, the panel says NOT SAVED ON THIS PHONE, the match runs on TOWER. In the book USE stays USE; once the phone saves again it turns to ON |
| 3 (major), no soft scrolling | **Fixed**, see the next table |
| 4 (major), dead arrows | **Fixed**: six cards or up to the end, with a click. A quick second tap spoils it (finding 3) |
| 5, new card under the screen | Fixed. The tab opens at its shelf; with one above and one below, an arrow with a dot leads on. One corner case (finding 5) |
| 6, USE and the hall | Fixed. HOOP and then ZIP stood in front with PLAY AS |
| 7, RING WORLD | Fixed at all three sizes, also in the gold frame |
| 8, Settings not stored | It says so now, but over the title (finding 2) |
| 9, START OVER | Levels, stars and coins are named, but the line runs out of the panel (finding 1) |
| 10, words over words in the book | Fixed |
| Code 1 (major), REPLAY TUTORIAL on FREE DUEL | **Fixed**: VS ROOKIE, THE TUTORIAL AGAIN, and the match is that one. The word NOW is open (finding 6) |
| Code 2, second finger | Fixed for a finger that drags. The other way round it got worse (finding 4) |
| Code 3, missing tests | Fixed |
| T-366 4, lost context | Fixed. The hero is back 1.4 s after the context (2.6 s in round 1), 0 warnings (about 250 in round 1). With `fenceSync` giving null while lost, the layer lives on |
| T-366 5, behind a challenge | Fixed. All eight heroes are asked for while the sheet stands, none after PLAY |
| T-366 6, missing tests | Fixed |

## Scrolling, measured with a stepped clock at 844x390
| Case | Seen |
|---|---|
| Flick of a shelf, 120 px in 80 ms | 96 px at release, then 142, 181, 214 and on to 400, slower and slower, on a whole card |
| Slow drag; fast drag, then held still | No run. It rests on the nearest card |
| Small flick back | One card back, never against the finger |
| Both ends, shelf and page | They give way about 40 px and come back in about 0.3 s. A flick that reaches an end stops there softly |
| Catch | The page or shelf stops under the finger, nothing opens. A second flick goes on from there |
| Card opened while another shelf runs; tab or BACK in a run | The shelf ends its way behind the card; the new tab starts at rest; BACK leaves. Nothing sticks |
| Cancelled touch, also past an end | It comes back to a whole card |
| REDUCE FLASHING | Flick, end, arrow and card are at rest in the same frame |
| STAR ROAD | Four of five kinds of swipe run the same way as the old code, gap 0.0 px. Only a finger faster than 4 px per ms is capped now (rest at 1160 and not 1390). Catch and keys as before |

## Findings
### Major
1. **The line of START OVER? runs out of its panel.**
   Where: `src/scenes/SettingsScene.js:49` (`resetDialogSpec`).
   What: the panel ends at x 704, its inner edge is 672. With 37 levels, 253 stars and 955 coins the line ends at 710 at 844x390 and at 749 at
   800x360. At 800x360 even a save with 4 levels, 27 stars and 95 coins runs out (716). At 844x390 a middle save (12 levels) ends 6 px before the
   edge. The last word stands on the dark page beside the panel. This needs no rare state, only a player who taps RESET PROGRESS.
   `audit.cjs` did not find it: its state `settings/reset` has no levels and no coins, so its line is short.
   See it: a rich save at 800x360, Settings, RESET PROGRESS.
   Fix: two lines, "You lose 37 levels, 253 stars, 955 coins" and "and all you unlocked. This cannot be undone." About 53 letters fit at 800x360.
   Give the state in `dev/screens.html` levels and coins, so that the audit sees it.
2. **In Settings the words NOT SAVED ON THIS PHONE are printed over the title.**
   Where: `src/scenes/SettingsScene.js:184`.
   What: the words end before the stars and are too long for the gap. At 844x390 they start 16 px inside the title, at 800x360 45 px
   inside it ("NO" lies on "NG"), at 891x411 they touch it. Title and message are both hard to read there.
   Overlapping text is what the owner named when he called an earlier build not ready (`harness/PRD.md`, 2026-10-30), so it is a major
   although few phones refuse a save. The test passes because it looks only for the words, and `audit.cjs` has no such state.
   See it: let `localStorage.setItem` throw, open Settings, tap SOUND EFFECTS.
   Fix: say NOT SAVED there, as the hero page does. The long line does not fit beside the title at 800x360 (183 px free, 216 needed).
   Add a check that its rect stays clear of the title at the three sizes.

### Minor
3. **Two quick taps on the arrow of a shelf bring you less far than one.**
   Where: `src/scenes/LanternBookScene.js:338-342` (the catch), against `leap` at `:314`, which wants to add up.
   What: the second tap counts as a catch. On MOMENTS one tap goes to the end (500). With 160 ms between the taps the shelf stood at 406 and
   went back to 400, with 200 ms at 446 and back to 400. The second tap makes no sound.
   See it: book, MOMENTS, two quick taps on the right arrow.
   Fix: a touch on an arrow (`arrowAt`) catches nothing, so that `leap` adds to the way that still runs.
4. **A thumb that rests on the screen stops all scrolling in the book. New with this change.**
   Where: `src/scenes/LanternBookScene.js:336`.
   What: finger 1 rests at the left edge, finger 2 flicks a shelf by 180 px: it stays at 0. The old code went to 200. The page and the
   arrows are dead too; cards still open. The road has the same rule, but it had it before.
   See it: hold a finger on the names of the shelves and swipe a shelf with another one.
   Fix: only a finger that already drags keeps the shelf. While `this.drag.axis` is null, let the new finger take over. The same in
   `RoadScene.js:410`.
5. **The arrow up to a new card can move the wrong shelf.**
   Where: `src/scenes/LanternBookScene.js:378-379` (the shelf arrow is asked first).
   What: LEGEND is new and off to the right on MOMENTS, ROAD stands at its end, the page is scrolled down. The arrow with the dot and the left
   arrow of ROAD lie on each other at x 134 to 150, and a tap moves ROAD. A second tap goes up.
   Fix: ask `newsEdges` first, and do not draw a shelf arrow within one touch size of it.
6. **After REPLAY TUTORIAL two pages name two ranks.**
   Where: `src/scenes/DuelScene.js:101` and `:128`.
   What: with the rank STALKER in the save, FREE DUEL has NOW under ROOKIE, and RECORDS says ROBOT STALKER. After the tutorial is won the rank is
   STALKER, so nothing was lost, but the page looks as if. A-362 says that a shown number equals the save.
   See it: rank 3, best 4, nine matches, tutorial open; FREE DUEL, then RECORDS.
   Fix: keep VS ROOKIE and THE TUTORIAL AGAIN, and give `rankLine` the rank of the save.
7. **A double tap on a card opens it and shuts it at once.**
   Where: `src/scenes/LanternBookScene.js:225` (the `close` area takes a touch as soon as the card opens). Older than this task.
   What: two taps on DOT with 120 or 200 ms between them: the card flashes and is gone. On a card in the middle the second tap turns it round.
   Travels already guard against this (`Game.isEcho`), the card does not.
   Fix: drop a touch on `close` and `open` within 350 ms and one touch size of the tap that opened the card.
8. **The book is the only menu page that answers no key but Escape.**
   Where: `src/scenes/LanternBookScene.js` (no key listener). Older than this task.
   What: Tab, the arrow keys and Enter do nothing. Home, map, free duel, hall, hero page, road, Settings and Result all answer. It matters only for
   the game in a browser.
   Fix: Tab and Enter as in `DuelScene.js:49-51`; the left and right arrow keys move the shelf that holds the focus.
9. **Some new guards of the scrolling have no test.**
   Faults put one by one into a copy of the code, all tests of the page stay green: the dots clear while a shelf still runs (`:180`, this is A-363);
   a run goes on after a change of tab (`:197`); a cancelled touch leaves a pulled shelf where it is (`:393`); a flick may turn back
   (`src/ui/softScroll.js`, `round` in `runOn`); no arrow to a card over the screen (`:402`). The code itself is right today.
   Fix: one short test each. The first one matters most.

## As a player
- **Would a kid like it?** Yes. Cards that light up, spin and then wave are the best toy of the menu. The shelves now glide and give way like
  the rest, and that was the gap in round 1. RECORDS reads at a glance for a new, a middle and a rich save.
- **Does it feel like a good mobile game?** On these pages yes. BACK always tells the truth now. What still feels rough is quick tapping
  (findings 3 and 7), and kids tap quickly.
- **New player**: HEROES shows two bright heroes and what the others need (0 / 3, 0 / 6). MOMENTS is all dark, but the numbers say why.
- **Stills**: apart from the two majors nothing is cut at 844x390, 800x360 and 891x411 (20 states through `audit.cjs`; it lists only the words
  behind an open dialog, which the panel covers).
- **First pictures of the book right after a cold start**: about 1.4 s for all 14, and about 3 s without the new pause between first draws, on the
  same machine. The pause helps.
