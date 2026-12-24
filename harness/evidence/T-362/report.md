## Try 1
harness:verifier · 2026-12-24 09:31 · branch claude/project-thread-68to8e · HEAD d7ec5d5 (tests, build and stills began on 200db6d) · changed: none (`git status --short` is empty)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `tests/road.test.js` (with `tests/placeCache.test.js`) | `npx vitest run` on the two files | pass | `try-1-road-test.log`: 52 passed, 0 failed, exit 0 |
| Stills for three saves | new, middle and full save, 9 states of ROAD and TODAY, at 844x390, 800x360, 891x411 | pass | `try-1-stills-road-*.png`, `try-1-stills-today-*.png`: nothing cut or overlapping; the partial gifts at the screen edges are the road going on |
| A-362, ROAD and TODAY part: each number equals the save | the texts drawn on the canvas of the real game against the saved progress, 10 readings (0, 27, 33, 250 stars) | pass | `try-1-numbers-vs-save.log`: missing in all: 0. RECORDS is proved by T-364, not here |
| Strip: open | Home, tap ROAD, frames of 34 ms; after 15 s on Home and 2.5 s after the start | pass | `try-1-strip-idleopen.png`, `try-1-strip-open.png`: circle from the disc, lights come on after it stands (see note 1) |
| Strip: swipe | finger -260 px, then the run-on; four long swipes to the end; the goal line | pass | `try-1-strip-swipe.png`, `try-1-strip-far4.png`, `try-1-journeys.log`: camera 417 -> 1041; stops at 2033; the goal line leads back to 420, then opens the ticket |
| Strip: ticket | next gift, won toy, far map, won map | pass | `try-1-strip-ticket.png`, `try-1-strip-wonticket.png`, `try-1-strip-toworkshop.png`, `try-1-shot-ticket-map-won.png`: cross closes it; SEE IN WORKSHOP opens TOYS, SEE THE MAPS opens free duel, PLAY ON IT starts a duel on that map |
| Strip: tab | STAR ROAD to TODAY and back | pass | `try-1-strip-idletab.png`, `try-1-strip-tab.png`: slide in about 200 ms, bar stands still (see note 1) |
| Strip: close | BACK from ROAD to Home | pass | `try-1-strip-close.png`: the place closes into the ROAD disc, the hero lands |
| Strip: PLAY DAILY | TODAY, PLAY DAILY; also PLAY on the road | pass | `try-1-strip-daily.png`, `try-1-strip-play.png`: iris on the rival (on the hero), then `versus {"daily":true}` with DAILY #24 (`versus {"level":5}`) |
| REDUCE FLASHING | open, tab, close | pass | `try-1-strip-calmopen.png`, `try-1-strip-calmtab.png`, `try-1-strip-calmclose.png`: cross-fade, no circle |
| `npm run build`, `npm run lint:design` | as written | pass | `try-1-build.log`: built in 52.18s, exit 0; `try-1-lint-design.log`: 0 finding(s) |
| `npm test`, all files | run twice | pass (second run) | `try-1-npm-test-second-run.log`: 1362 passed, 0 failed. The first run failed: 2 failed, 1360 passed (`try-1-npm-test.log`), see note 2 |

Notes, no fail of this task's check:
1. A tap on ROAD about 2.5 s after the start shows the hero of the road as a black shape for about 270 ms and gifts as grey stars; TODAY opened as early shows its window without the rival until about 530 ms (`try-1-strip-open.png`, `try-1-strip-earlytoday.png`). After 15 s on Home both are there from the first frame. A swipe soon after opening shows stars in place of the far gifts (`try-1-strip-swipe.png`).
2. First full run, first error lines: `tests/hall.test.js:106` "expected 0 to be greater than 0"; `tests/starBook.test.js:354` "expected 10.936103203120453 to be greater than or equal to 11". Likely a timing effect of the slow machine (not proven). The two files passed alone (`try-1-rerun-two-files.log`: 48 passed) and in the second full run. They belong to T-363 and T-364; the machine was slow in the first run (235 s).
3. Known open points seen again: BACK on the hero page after a ticket leads to the HALL, not to the road (`try-1-journeys.log`, block G: `["hall",...]`); on a done road LEVEL 38 stands three times and the lit road ends in a straight cut (`try-1-stills-road-844.png`).
4. My film copy pauses the page clock 1.5 s ahead instead of 20 ms, because the machine was slow. Twice the page did not start within 30 s; both journeys were run again and passed.
5. Not checked here: the phone (T-367), frame times (T-366), SHARE pressed on a device.

## Try 2
harness:verifier · 2026-12-24 10:02 · branch claude/project-thread-68to8e · HEAD d7ec5d5 · changed: src/scenes/RoadScene.js, src/theme/tokens.js, src/ui/roadWorld.js, tests/road.test.js (the round 1 fixes, not committed)

| Check | How run | Result | Evidence |
|---|---|---|---|
| `tests/road.test.js` (with `tests/placeCache.test.js`) | `npx vitest run` on the two files | pass | `try-2-road-test.log`: 59 passed, 0 failed, exit 0 |
| Stills for three saves | first, middle and full save (and 130 stars), 9 states of ROAD and TODAY, at 844x390, 800x360, 891x411 | pass | `try-2-stills-road-*.png`, `try-2-stills-today-*.png`, `try-2-stills.log`: 27 stills, no words over each other or over the rival |
| A-362, ROAD and TODAY part: each number equals the save | texts drawn in the running game against the saved progress, 10 readings (0, 27, 33, 250 stars) | pass | `try-2-numbers-vs-save.log`: missing in all: 0. RECORDS is proved by T-364, not here |
| Strip: open | Home, tap ROAD, frames of 34 ms; also TODAY from its card | pass | `try-2-strip-open.png`, `try-2-strip-opentoday.png`: circle from the control, no black |
| Strip: swipe | finger -260 px, then the run-on; the goal line leads back | pass | `try-2-strip-swipe.png`, `try-2-journeys.log`: camera 417 -> 1043, the goal line back to 418 (see note 2) |
| Strip: ticket | next gift, cross, won toy to the hero page, two map tickets | pass | `try-2-strip-ticket.png`, `try-2-strip-ticketclose.png`, `try-2-strip-toworkshop.png`, `try-2-journeys.log` |
| Strip: tab | STAR ROAD to TODAY and back | pass | `try-2-strip-tab.png`, `try-2-strip-tabback.png`: slide, the bar stands still |
| Strip: close | BACK from ROAD to Home | pass | `try-2-strip-close.png`: closes into the ROAD disc, the hero lands |
| Strip: PLAY DAILY | TODAY, PLAY DAILY; also PLAY on the road | pass | `try-2-strip-daily.png`, `try-2-strip-play.png`: iris on the rival (on the hero), then `versus {"daily":true}` (`versus {"level":5}`) |
| REDUCE FLASHING | open, tab, close | pass | `try-2-strip-calmopen.png`, `try-2-strip-calmtab.png`, `try-2-strip-calmclose.png`: cross-fade, no circle |
| `npm test`, `npm run build`, `npm run lint:design` | as written | pass | `try-2-npm-test.log`: 1369 passed, 0 failed, first run; `try-2-build.log`: built in 11.55s, exit 0; `try-2-lint-design.log`: 0 finding(s) |
| Round 1 major: the headline of the Daily is clear of the rival | the page clock set to 2026-12-25, 12-26 and 12-28; 12-26 also at 800x360, 12-28 at 891x411 | pass | `try-2-days-of-the-daily.png`: SHORT LAMPS, BOOMER BRAWL (Dot and Zip) in two lines, free of the rival. WHISPER ONLY and the other pairs by the unit test only |
| Round 1 minors in the running game | refused save, older save with a gift past its stars, cut gift, sprites in a match, end of the road | pass | `try-2-fixes.log`, `try-2-fixes-second-probe.log`, `try-2-road-ends-and-older-save.png`: PLAY ON IT starts a duel on `warehouse`; CORAL is YOURS and ROCKET is next; a tap on the cut MINT brings it in, the next tap opens it; sprites 36 -> 0; the light ends in a fade; LEVEL 38 stands twice, not three times |

Notes, no fail of this task's check:
1. SEE IN WORKSHOP hands over the gift now (`{"tab":"thing","item":"light"}`), but the hero page does not read it: TREE is still picked (`try-2-shot-workshop-after-ticket.png`). Needs the owner of T-363.
2. A swipe about 2.5 s after opening shows plain stars in place of the gifts at 96, 114 and 134 until the end of the film (756 ms). As in try 1.
3. The older save (70 stars, CORAL already owned): Home still shows CORAL as the next gift beside the stars (`try-2-shot-older-save-home.png`), ROAD says ROCKET. Home, its bar and the bubble use `roadProgress`, which does not look at owned gifts. Not a file of this task; only such older saves show it.
4. BACK on the hero page after a ticket leads to the HALL (known, follows the menu tree of the brief).
5. In `try-2-fixes.log` the lines "NO CONTROL goal", "goal opens null" and "next tap opens null" come from a wrong probe of the script (it asked for a field that does not exist); the second probe reads `rocket` and `mint`.
6. Not checked here: the phone (T-367), frame times (T-366), SHARE pressed on a device. No verify file was named, so no break attempts from a list.
