# T-364 and T-366, round 1, code review

- T-364: **fail** (0 blockers, 1 major, 2 minors)
- T-366: **pass** (0 blockers, 0 majors, 3 minors)

Commit 84fffeb. Named tests (10 files): 339 of 339 pass. `npm run lint:design`: 0 findings. Not run here: the full test
run and the build (not part of this review). Nothing was tried on a phone.

# T-364: book, records, settings, free duel

## What was checked
| Point | Seen |
|---|---|
| Settings and the book as callers | The caller stays through tabs and fast double taps. Escape closes the card first, then goes back. No console error |
| Two fingers in the book | A crash never; a shelf is lost (finding 2) |
| REPLAY TUTORIAL, then FREE DUEL | False rank (finding 1) |
| Stills at 800x360 of the map, free duel, book and records | Numbers and marks fit the save, nothing overlaps |
| Result | The card and the faces are touch controls; a face is 48x64 |
| Do the tests prove something | Faults were put one by one into a copy of the code. Caught: dots in a scroll, under the edge or on a locked map, BACK with an open card, the bar under a card, "since", the 28 days, NOW and BEST changed over, NOT SENT, a closed share sheet, a silent share. Not caught: finding 3 |

## Findings
### Major
1. **After REPLAY TUTORIAL, FREE DUEL names the wrong robot and promises something that does not happen.**
   Where: `src/scenes/DuelScene.js:111-115`. The match decides at `src/scenes/TowerScene.js:121`, the rank at
   `src/config/progress.js:486`.
   What: the page says "VS STALKER", NOW at STALKER and "WIN AND IT GETS STRONGER". The match that PLAY starts is the
   tutorial against ROOKIE, and a win leaves the rank at STALKER. Home says ROOKIE in the same state
   (`src/scenes/MenuScene.js:1021`). The lobby brief says that nothing shown may be false. The path is rare and the state
   ends with the first finished match, so this is a major and not a blocker. The fault is older than this task (it came
   with T-350 and T-361), but the page belongs to T-364.
   See it: a save with rank STALKER, Settings, REPLAY TUTORIAL, pause, QUIT, MAP, FREE DUEL. Then PLAY: the match has
   rank 0 and the tutorial on. `recordMatch` with that save and a win: STALKER stays STALKER; without the replay it
   becomes SHADOW.
   Fix: when `!p.tutorialDone`, show ROOKIE after VS, as Home does. When `p.matches > 0` too, put a true line in the
   place of "WIN AND IT GETS STRONGER" (for example "THE TUTORIAL AGAIN") and do not let NOW point at the opponent.
   Add this save to the table in `tests/duel.test.js:21`.

### Minor
2. **A second finger on the book takes the shelf from the first one.**
   Where: `src/scenes/LanternBookScene.js:280`.
   What: every new touch replaces the running drag. The first finger then moves nothing, and the shelf runs back to its
   start. A thumb that rests on the edge of the phone is enough. The map guards against this with `!this.drag`. The line
   is older than this task.
   See it: drag a shelf with one finger, put a second one elsewhere, go on dragging. The shelf went from 270 to 16 to 0.
   Fix: start a drag only when none is running (it already ends only with its own finger).
3. **No test holds the heads of the robot line, nor the wait for the travel on FREE DUEL.**
   Where: `src/ui/robotRanks.js:97` and `:111`, `src/ui/recordsPage.js:262`, `src/scenes/DuelScene.js:81`.
   What: these faults pass every test that touches the files: the star on the rank now and not on the best one; ranks
   that were never reached are lit; the rank now and the best one changed over on RECORDS; a new map on FREE DUEL counts
   as seen while the page still travels (A-363 asks for tests with real scenes). The code itself is right today.
   Fix: one test of `rankLine` with now 1 and best 3 (which heads are lit, where ring and star are), one of RECORDS with
   the two ranks different, and one of `DuelScene` with `game.travelling` true for longer than 400 ms.

# T-366: cold start and the last handoffs

## What was checked
| Point | Seen |
|---|---|
| Does the match share the hero layer | No. The match has its own renderer (`src/tower/towerWorld.js:67`) |
| Memory of the kept samples, all 8 heroes | 48 meshes on 10 shared shapes, 1195 KB (1040 KB before), 10 shader programs as before. Fine |
| Opening | Lights wait in the dark for the hero and then go on; a tap ends it and the hero lands when it is built; a resize in the dark does not stop it. A hidden page and REDUCE FLASHING are held by tests, not tried in the browser |
| Lost graphics context during the first unseen draw | Finding 4 |
| Cold start from a friend's challenge link | Finding 5 |
| Do the tests prove something | Caught: the picture stays 4 px small, a still while the chip works, two shaders at once, an opening that waits for ever, a landing that a stop does not move, the two road states. Not caught: finding 6 |

## Findings
### Minor
4. **A context lost while a hero waits for its first draw keeps the hero away for seconds, and maybe for the session.**
   Where: `src/scenes/versus/versusHeroLayer.js:251-279` (`#isWarm`, `#isWarming`).
   What, seen in the browser: when the context comes back, the mark of the old one never reports ready. The hero shows
   2.6 s after the return (0.7 s before this task) and the console gets about 250 WebGL warnings, one per frame.
   What, only simulated: if `fenceSync` gives null on a lost context, the next frame calls `getSyncParameter(null)`. That
   throws in the real browser, and `safeRender` turns the layer off: no hero in the hall and on Home until a restart. The
   interface allows null, but the browser used here gave an object. Whether a phone gives null is a guess. Such a loss at
   just this moment is rare, so this is a minor.
   See it: ask for a hero that is built and never drawn, lose the context with `WEBGL_lose_context`, restore it after
   0.7 s. For the second part let `fenceSync` return null while the context is lost.
   Fix: draw and set no mark while `gl.isContextLost()`. In `#isWarming`, when the context is lost, the mark is null or
   `!gl.isSync(fence)`, set `this.warming` to null, leave `kept.warm` false and try again in a later frame. Add a test.
5. **Behind a friend's challenge the other heroes are not made ready.**
   Where: `src/scenes/MenuScene.js:532-539` returns before `:557-560`.
   What: while the sheet stands, `heroLayer.prepare` is never called. After 6 s only two heroes are kept; without a
   link it is all eight. So the shader of the rival (CLUNK in the test) is first asked for after PLAY. Before this task
   the heroes were loaded behind the sheet. No difference was seen on the screen here, so the gain on a phone is a guess.
   See it: open the game with a challenge link and read `heroLayer.kept` after 6 s.
   Fix: before the return, when a dialog is open and `prepared` is false, call `prepare` once, with the rival of the link
   first.
6. **Two new guards of the hero layer have no test.**
   Where: `src/scenes/versus/versusHeroLayer.js:239` and `:450`.
   What: the tests stay green when a hero waits for ever for shapes that never load (the guard for offline), and when
   `toy()` leaves the live picture wiped after the unseen draw. The code itself is right today.
   Fix: one test with a `loaded` that never ends and a stepped clock; one that asks `toy()` for a still while the first
   draw runs, and expects the live picture to be drawn last.
