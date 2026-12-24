# T-365, round 1, behaviour review

Result: **pass** (0 blockers, 0 majors, 5 minors). Behaviour score **4.6 of 5**.

## What was checked
In the running game at 844x390 with real touches and keys, and matches ended through the match's own finish code with a set score:
- Free duel won, then MENU: stars 27 to 30, coins 240 to 255. The counts only rise, end at the save, and the show is over at 1.6 s.
- The last gift of the road (238 to 241 stars): the bar fills, the ring pops, then the count moves up to the coins.
- A level won or lost, then MAP, then HOME. A level won, then Home without the map.
- A rematch that is left in the middle: the first match is paid once, with true numbers.
- A tap in the show on the bubble, the hero, PLAY and the gear, and a key: the show ends at the true values and the tap still counts.
- REDUCE FLASHING: no show, true values in the first frame.
- Refused save (storage full): Home shows the old numbers and no show, and its controls still work.
- A new screen size in the middle of the show, and coming back to the app: the show goes on.
- Every control of Home leads to its place and BACK returns to Home (by way of the hall for the hero page). Three pokes do not leave Home.
- `tests/home.test.js` and `tests/tokens.test.js`: 75 of 75 pass.
- Actions of the old Home in `harness/evidence/T-360/study/audit-hierarchy.md`: none was lost by this package.

No page error was seen.

## Findings

### Minor
1. **One long stop eats the reward show.**
   Where: `src/scenes/MenuScene.js:509` (`now - this.step.atMs`) and `drawFlights`.
   What: the show runs on the plain clock from the first frame. The known stops come right after that frame. Simulated: after a stop of 0.9 s the count already says 30 and no star was seen to fly; after 1.7 s the whole show is over in the second frame. The numbers are true, but the reward is not seen. In `try-1-frame-gaps.log` 1 of 6 returns to Home had such a stop (1.78 s), on a busy computer.
   Fix: do as the travel does (`Game.renderTravel`): when a frame comes late, move `step.atMs` on by the part over two frames. The flights have fixed times, so they must be read with the same shifted clock. The same shift is needed for the hop (`winInTime`). Add a test with a gap of 900 ms after the first frame.
2. **After PLAY, the usual way home never shows the reward.**
   Where: `MenuScene.onEnter` (`afterMatch`), `GameOverScene` (MENU is MAP after a level).
   What: PLAY on Home always starts a level. Its Result leads to MAP, and HOME from there shows the new totals at once: the level map does not count them up either. The show is seen after a free duel, a Daily, a match that is left, or Back on the phone. This follows the brief (section 2, "or MAP after a level"), so it is no breach, but most wins never show the flying stars.
   Fix: a decision for the orchestrator: keep the numbers of before until Home is reached, also through the map, or let the bar of the map count up.
3. **Cause of the stops: not found in the lobby's own code.**
   Where: first frames after a match, and the cold start.
   What: three measured returns without a stop over 0.25 s; the one of 0.25 s was the measuring tool itself. In the longest gaps seen in other runs (0.39 s here, 0.3 to 0.5 s in the cold starts of the log) the game's own drawing took 2 to 5 ms, so the time is spent outside the script: the graphics process or the busy computer. These runs were made at 100 % processor load, so they do not prove a cause for the phone.
   Fix: measure on the phone in T-367. Finding 1 removes the harm whatever the cause is.
4. **Work done ahead makes visible late frames while Home rests.**
   Where: `Game.idleWork`, `warmOne` in `src/ui/placeCache.js` (not owned by this task).
   What: about 2 s after the arrival single frames took 78 to 143 ms of script time. The likely source is one piece of the work ahead; this was not traced to a single piece.
   Fix: handoff: log the time of each piece and split those over about 30 ms.
5. **In the show the bubble can say one thing and lead to another.**
   Where: `drawNext` in `src/scenes/MenuScene.js` (`control.touch` and the target are those of the new thing while the old one is drawn).
   What: found by reading the code. A finger on "1 STAR TO WINDMILL" opens the place of the new thing. The bubble changes under the finger before the place opens, so it is honest at the end, but it is not what was touched.
   Fix: accept it, or give the drawn bubble its own target until it turns.

## Seen, not a finding here
- The win hop also plays when a rematch is left in the middle after a won match. It belongs to the win that is paid.
- Not checked: midnight during the show, a real phone, sound and vibration by ear or hand.
