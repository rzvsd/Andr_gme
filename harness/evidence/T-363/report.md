## Try 1
harness:verifier · 2026-12-24 13:37 · branch claude/project-thread-68to8e · HEAD 3712fd6 · changed: harness/PRD.md, harness/TASKS.md, harness/design/lobby.md, src/scenes/LevelsScene.js, src/scenes/MenuScene.js, src/ui/lobbyParts.js, tests/home.test.js, tests/levels.test.js, harness/evidence/T-365/ (all of T-365; the files of T-363 are as committed)

| Check | How run | Result | Evidence |
|---|---|---|---|
| Own tests | `npx vitest run tests/hall.test.js tests/workshop.test.js` | pass | `try-1-hall-workshop-test.log`: 56 passed, 0 failed, exit 0 (names in `try-1-hall-workshop-test-names.log`) |
| Stills of the hall and the four tabs | 5 hall states and 8 hero page states at 844x390, 800x360, 891x411 | pass | `try-1-stills-hall-*.png`, `try-1-stills-page-*.png`: bar, tiles and PLAY whole, no words over each other (see note 1 for one broken test state) |
| Strips of the walk there and back | running game, frames of 34 ms: Home, hall, page, three tabs, hall, Home; HOME from the page | pass | `try-1-strip-home-to-hall.png`, `-hall-to-page`, `-tab-toys`, `-tab-colours`, `-tab-designs`, `-back-to-hall`, `-back-to-home`, `-home-from-page`: no black, the places close into UPGRADE and HEROES, bar and hero stand still in a slide |
| The same walk with REDUCE FLASHING | frames of 34 ms | pass | `try-1-strip-calm-mode.png`: cross-fade, no circle, no hop |
| A-363 on the pages of this task: heroes, toys, colours, designs | tests with real scenes; the running game, page clock stepped 17 ms, save read after each step | pass | `try-1-marks-hall-and-page.log`: saved 425 ms (hall) and 408 ms (tabs) after the travel ended, then the dot fades; COLOURS passed in 334 ms stays new; hall left 534 ms and TOYS 454 ms after the touch (travel included): nothing saved; UPGRADES clears nothing |
| A-363 as written, for every "new" dot: star cards in the book | running game, 34 new cards on MOMENTS, tab shown 2 s, no scroll, then BACK | fail | `try-1-marks-book-and-maps.log` part C, `try-1-shot-book-moments.png`: expected only the cards that were on the screen to clear / saw all 34 cleared, 15 of them never on the screen |
| A-363, maps on free duel | running game, tab left too soon, then shown over 1 s | pass | `try-1-marks-book-and-maps.log` part D: `"seen":[]` after the short look, both maps seen after the long one |
| `npm test`, `npm run build`, `npm run lint:design` | as written | pass | `try-1-npm-test.log`: 1375 passed, 0 failed; `try-1-build.log`: built in 21.98s, exit 0; `try-1-lint-design.log`: 0 finding(s) |

The fail: `src/scenes/LanternBookScene.js:164` marks every card of a tab that stood (`lookAt(tab)`), also the shelf below the edge (9 SECRETS) and the cards to the right (SCOUT and HUNTER show, three higher ranks, two family cards and ROAD'S END do not). The file belongs to T-364. `tests/hall.test.js` ("each page clears what it showed") does not catch it: it never checks which cards were on the screen.

Notes, no fail of this task's check:
1. The test state `workshop/locked` in `dev/screens.html` asks for the colour "rose", which no longer exists, so the page stops drawing after the name. It is older than this task (from T-350) and only a test state; a locked item in the running game is right (`try-1-shots-locked-and-new-items.png`).
2. Known point seen again: tile pictures arrive after a tab slide. About 2 s after the page opened, TOYS shows dark discs in the lower row until about 480 ms after the touch; COLOURS and DESIGNS show empty dark tiles until about 410 ms. The slide itself ends at about 340 ms.
3. The hall opened about 5 s after the start shows five locked heroes as dark shapes until about 580 ms (`try-1-strip-early-hall.png`); after 15 s on Home all pictures are there from the first frame.
4. The dot on a tab goes in one frame while the dot on the tile fades (known, T-361).
5. The hero page does not read the gift that SEE IN WORKSHOP hands over (`item`), as noted in T-362, try 2.
6. Not checked here: the phone (T-367). No verify file was named, so no break attempts from a list.
