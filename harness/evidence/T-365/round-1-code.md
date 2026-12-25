# T-365, round 1, code review

Result: **fail** (0 blockers, 1 major, 5 minors).

## What was checked
- Read in full: `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`; the changes of `src/ui/menuWorld.js`,
  `src/theme/tokens.js`, `tests/home.test.js`, `tests/tokens.test.js`. Read against them: `Game.js` (order of the switch
  event), `motion.js`, `topBar.js`, `nextThing.js`, `lanternCard.js`, `placeCache.js`, the hero layer, `GameOverScene.js`.
- Run here: `tests/home.test.js`: 52 of 52 pass. `npm run lint:design`: 0 findings. The full test run and the build are
  the verifier's (`try-1-*.log`).
- In the running game at 844x390, density 2: six matches won on three maps, each followed by Home; a friend's challenge
  on Home closed with Back. No page error.
- Package rules: tests were added for the show, the save before the match, the tap and the places of the friends. No
  hot spot was changed by this package. Tokens were added, none was changed.
- The plan of the show holds: the counts never fall, the end is the save, all is inside 1.6 s for 1 to 40 stars, and a
  tap ends it. A rematch is paid once. The numbers of before are read when the match starts, so spent coins do not count.

## Findings

### Major
1. **The key PLAY never leads to the reward show.**
   Where: `src/scenes/MenuScene.js:119`, `:126`, `:149`; `src/scenes/GameOverScene.js:224`; `try-1-strip-level-win-home.png`
   and the "level" lines of `try-1-reward-show.log`.
   What: PLAY on Home always starts a level. The Result of a level has MAP in the place of MENU. Home entered from
   `levels` counts as no return from a match: it drops `this.before` and plans no show. The map shows the final numbers
   at once too. So by the keys on the screen the stars fly after a free duel or a Daily only, never after the main way
   to play. A-364 says "after a win the stars fly". Section 2 of the brief does send a level to the map, but it does not
   say that its stars are then paid without a show.
   Fix: let the bar of the level map count up and take the flying stars when it is entered from the Result (the plan and
   the flights in `lobbyParts.js` can be used as they are; the map is not owned here: handoff to T-366). Do not start the
   show on Home after the map has shown the new total: the count would go back. If the owner of the brief wants no show
   on the map, write that down in A-364. Add a test: level won, MAP, the counts go from the old to the new numbers.

### Minor
2. **The hero blinks when a sheet on Home closes.**
   Where: `src/scenes/MenuScene.js:539`, `:713` (`drawWaiting`).
   What: measured after closing a friend's challenge. In the first frame the still of the hero is painted at full
   strength; in the next frame nothing is there; then the hero fades in from 0. While a sheet is up the rig is taken
   away, so the first frame after it looks like "the rig is not built yet".
   Fix: do not draw the stand-in while `this.heroGone` or `this.heroBackAtMs` is set. Add a test.
3. **A late frame eats the show.**
   Where: `src/scenes/MenuScene.js:509`, `drawFlights`.
   What: the show follows the plain clock, so one stop of 0.9 s after the first frame hides the flight of the stars. The
   numbers stay true. The behaviour review found the same.
   Fix: move the clock of the step on by the part of a late frame over two frames, and read the flights and the hop with
   the same clock.
4. **The measured stops of "Home after match" are at least partly the measuring tool.**
   Where: `try-1-frame-gaps.log`, note 2 of `report.md`.
   What: that script starts a CPU profile just before the key is pressed. The trace of the behaviour review shows the
   start of the profile itself taking 107, 240 and 467 ms in that same frame. Measured here without a profile, six
   returns: the first frame took 4 to 25 ms of script and no gap over 50 ms fell inside the 1.6 s of the show. The one
   gap near it was 67 ms at 2.2 s; the last run had 52 to 166 ms from 3.0 s on, at rest, with script work of 22 to
   129 ms. That is after the show and fits the work done ahead (`warmOne`, `src/ui/placeCache.js`) or the stills of the
   friends; it was not traced to one piece. The gaps of the cold start were measured without a profile and stay open.
   Fix: measure again without a profile, and on the phone in T-367. Handoff: log the time of each piece of work ahead.
5. **The full win jump and turn also play with REDUCE FLASHING.**
   Where: `src/scenes/MenuScene.js:137`, `:591`; `try-1-strip-calm-mode.png`, 654 to 1640 ms.
   What: the counts stand still as they should, but the hero hops, spins once round and squashes. The brief names no
   rule for this hop in calm mode, and it is older than this package.
   Fix: decide it in the whole-menu review; if it should go, leave `won` false when `calm()` is true.
6. **One commit of the branch does not run.**
   Where: commit 0de693e (T-361).
   What: its `MenuScene.js` already imports `rewardPlan`, `flyPicture` and others from `lobbyParts.js`, which has them
   only from 200db6d on. HEAD is fine. A search through the history for a fault would stop there.
   Fix: none now (no rewriting of history). Commit the files of a package together.

## Seen, not a finding
- After a match on another map Home fades from that map's world to the own one. It costs one more painted picture in the
  first frame (17 and 25 ms of script in two of three runs), and no stop.
- A press on the bubble during the show opens the place of the new thing: the behaviour review has it.
- Not checked here: a real phone, sound and vibration.
