# T-365, round 3, code review

Result: **pass** (0 blockers, 0 majors, 7 minors, 2 of them handoffs).
Reviewed: HEAD 3712fd6 with the uncommitted changes in `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`,
`src/scenes/LevelsScene.js`, `tests/home.test.js` and `tests/levels.test.js`.

## Findings of round 2, checked again
| Finding | Now |
|---|---|
| The stars of a level do not fly | Fixed: the map, entered from the Result, takes the save of before the match, plans, ticks and draws the show. Home gets nothing to pay again |
| The test does not check the hop and the goal lights | Fixed: both, put back on the plain clock, now fail the test |
| The eyes of the dark after a sheet on a cold start | Fixed, with a test that fails without the fix |
| Cold start: the long wait at the first draw of the hero | Open, handoff, finding 6 |
| Three tests of other tasks depend on the speed of the computer | Open, handoff, finding 7. The full run of try 3 passed |
| The bubble says one thing and leads to another | Unchanged, finding 5 |

## What was checked
- The whole diff read against `topBar.js`, `motion.js`, `Game.js`, `nav.js`, `uiKit.js`, `placeCache.js` and `GameOverScene.js`.
  Ways followed in the code: Result to MAP, NEXT LEVEL and then MAP, the book and back to Result, Escape to Home, a level that
  is left, the map opened from Home or a tab, BACK in the show. Each win is paid once; no way shows a wrong total.
- Package rules: only files the task owns are changed (`LevelsScene.js` and its test are in the row now), no hot spot, no
  changed token. Files under `harness/` were changed by the orchestrator.
- `tests/home.test.js`, `tests/levels.test.js`, `tests/tokens.test.js`: 92 of 92 pass. `npm run lint:design`: 0 findings.
- Ten small faults put in while the tests load (no file changed): seven are caught, three are not (finding 2).
- The show on the map in real time in the browser, three runs, with the painting of the islands timed.
- `try-3-strip-level-win-map.png` looked at.

## Findings

### Minor
1. **The map paints the next island in the middle of the show.**
   Where: `src/scenes/LevelsScene.js:320` (`paintAhead`).
   What: 0.7 s after the map opens it paints a neighbour island, while stars and coins are in the air. Seen in three of three
   runs, at 678 to 730 ms, and in one of them a second island at 1400 ms. The painting call took 3 to 8 ms here; the drawing
   that the graphics process does later is not in that number. Home does no work ahead in its show. No visible stop was
   proven: the computer was busy and had gaps of 40 to 145 ms all the time.
   Fix: return from `paintAhead` while `this.reward` is set.
2. **Three parts of the show on the map have no test.**
   Where: `tests/levels.test.js:167`.
   What: all tests still pass when no star and no coin is drawn (`reward.draw` left out, so no sound either), when the map
   uses the plain clock and not the one that waits, and when the show may start from any place. The helper has a parameter
   `from` that no test uses.
   Fix: count the pictures drawn in the air, or listen for the sounds; jump the clock by 900 ms after the first frame and expect
   27 again; enter once from `menu` and expect the memory to be untouched. The comment "Travel ..." at line 166 belongs to the
   block after the new one: move it down.
3. **The place of the coin is worked out by hand in two scenes.**
   Where: `src/scenes/LevelsScene.js:273`, `src/scenes/MenuScene.js:772`.
   What: both repeat the private numbers of `topBar.js` (4 from the edge, 6 to the count, the size of the word). When the bar
   changes, the coins land beside their count and no test or lint tells. The stars have `starsPlace` for this.
   Fix: handoff to T-366: a `coinsPlace` in `src/ui/topBar.js`, used by `paintCoins` and both scenes.
4. **Coins cross the words of the ticket, and the walk does not wait with the show.**
   Where: `src/scenes/LevelsScene.js:250` (drawn after the ticket), `:292` (`walkSpot` reads the plain clock).
   What: confirmed in the strip (coins over LEVEL 6 and TWO RIVALS from 1020 to 1156 ms) and in the code. After a stop the hero
   has walked, while the coins still start where it stood at the first frame of the show. Same as findings 3 and 4 of the behaviour review.
   Fix: draw the reward before the ticket; give the walk `visit.ms`.
5. **In the show the bubble says one thing and leads to another.**
   Where: `src/scenes/MenuScene.js`, `buildControls` and `drawNext`.
   What: as in rounds 1 and 2: the target is that of the new thing from the first frame, the words are the old ones.
   Fix: accept it, or use the target of the thing that is drawn.
6. **Handoff: the wait at the first draw of the hero on a cold start.**
   Where: `src/scenes/versus/versusHeroLayer.js`; not a file of this task.
   What: not measured again here. The behaviour review of this round saw 0.9 to 1.1 s in three of three starts, the verifier 185 ms
   at most. So the cause is likely the shader check of the 3D library on a busy computer, but it is not proven.
   Fix: turn that check off in the production build and measure on the phone (T-366, T-367).
7. **Handoff: the shared test clock follows real time.**
   Where: `tests/helpers/menuScreens.js`.
   What: a slow computer can turn tests of other tasks red (seen once in try 2). Not seen in this round.
   Fix: a clock that only the test moves.

## Not checked
A real phone, sound and vibration by ear or hand, midnight between the match and the map, the full test run and the build
(the verifier's: 1375 of 1375 and a good build in try 3).
