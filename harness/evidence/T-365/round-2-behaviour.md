# T-365, round 2, behaviour review

Result: **pass** (0 blockers, 0 majors, 5 minors). Behaviour score **4.6 of 5**.
Reviewed: HEAD 3712fd6 with the uncommitted fixes in `src/scenes/MenuScene.js`, `src/ui/lobbyParts.js`, `tests/home.test.js`.

## Findings of round 1, checked again
| Finding | Now |
|---|---|
| One long stop eats the reward show | Fixed. A stop of 0.35, 0.9 and 1.7 s right after the first frame: the next frame still says 27 stars and 240 coins and the show is still to come. The hop follows the same clock |
| The hero blinks when a sheet closes | Fixed for the still picture. One case is left, see finding 2 |
| After PLAY the usual way home shows no reward | Open, see finding 1. The show is now a part another page can use, and a test proves that it is paid once |
| Cause of the long stops | Found for the cold start, see finding 3 |
| The bubble can say one thing and lead to another | Unchanged, accepted as minor, see finding 4 |

## What was checked
In the running game at 844x390 with real touches and keys; matches ended through the match's own finish code with a set score.
- Free duel won, then MENU: 27 to 30 stars, 240 to 255 coins, only rising, equal to the save at the end, over at 1.6 s.
- Two duels one after the other: the second show starts at 30 and 255 and ends at 33 and 270. Nothing is paid twice, also not on the way back from the map.
- A rematch left in the middle: the first match is paid once.
- Level won, then Escape on the Result: 27 to 31 and 240 to 300 on Home.
- The last gift of the road (238 to 241): the bar fills, the ring pops, then the count moves to the coins.
- A tap in the show on the bubble, the hero, PLAY and the gear, and Tab with Enter: true values at once, and the tap still counts.
- REDUCE FLASHING: no show, true values in the first frame.
- Refused save: Home shows the saved numbers, no show, and its controls still work.
- A friend's challenge at the end of a match, and from a link on a cold start: the sheet opens, LATER leads back to a working Home.
- Every control of Home leads to its place and BACK returns to Home (by way of the hall for the hero page). Three pokes stay on Home.
- `tests/home.test.js`, `tests/tokens.test.js`, `tests/levels.test.js`: 89 of 89 pass. No page error was seen.

## Findings

### Minor
1. **After PLAY and a won level the stars still do not fly.**
   Where: `src/scenes/LevelsScene.js:97` (`onEnter`); Result of a level, key MAP.
   What: run again: level won, MAP: 31 stars and 300 coins from the first frame, then HOME: the same, no show and no hop. The Result itself counts the stars. The brief sends a level to the map, and the map is not a file of this task, so it is no major here. But A-364 ("after a win the stars fly") is proven for a free duel, a rematch that is left and Back only, not for the main way to play. No file of this task records the handoff.
   Fix: handoff to T-366: the level map takes `beforeMatch`, runs `planReward` with a `VisitClock` when it is entered from the Result, and ends it on a touch and on exit; no show with REDUCE FLASHING. Keep A-364 open until that is built and filmed, or write the exception into A-364.
2. **Two open eyes hang in the sky when the sheet of a challenge link closes on a cold start.**
   Where: `src/scenes/MenuScene.js:1020` (`drawBrand`), with `land()` not reached while a sheet is up.
   What: open the game from a challenge link and touch LATER. While the sheet fades and for about 90 ms after it, there is no hero, only two large pale eyes on the moon; then the hero fades in. The sheet ends the brand moment, but the hero has never "landed", so the eyes of the dark are drawn open. Rare and about 0.2 s long.
   Fix: do not draw the brand eyes while `heroGone` or `heroBackAtMs` is set, or count the hero as landed when a sheet opens. Extend the new test of the closing sheet: it looks at the still only.
3. **The cold start stops for about a second while the hero is drawn for the first time. The cause is a wait for its shader.**
   Where: `src/scenes/versus/versusHeroLayer.js:209` (`isBuilt`, `compileAsync`); not owned by this task.
   What: three cold starts of three: 0.9 to 1.3 s after the first frame of Home the script waits 0.76, 1.03 and 1.34 s in one call that reads the result of a shader link (`getProgramInfoLog`). The brand moment stands still for that time. The layer already builds shaders beside the loop, yet the first draw still waits. After a match no such wait was seen on Home (0 in three returns); one of those returns had a stop of 1.1 s with no shader wait in it, so its cause stays open, and the show now waits for it. All measured on a busy computer with little free memory and the development build, so the lengths do not hold for the phone.
   Fix: handoff to T-366 or T-367: find which shader is not covered by the build ahead and build it before the hero is shown; then measure on the phone.
4. **In the show the bubble can say one thing and lead to another.**
   Where: `drawNext` in `src/scenes/MenuScene.js`.
   What: read in the code, as in round 1: while the old thing is still drawn, a touch opens the place of the new one. The bubble turns before the place opens.
   Fix: accept it, or keep the old target until the bubble turns.
5. **The hero still jumps and spins after a win with REDUCE FLASHING.**
   Where: `src/scenes/MenuScene.js:132` (`this.won`).
   What: the numbers stand still, the body does not. Older than this package, and the brief has no rule for it.
   Fix: decide it in the review of the whole menu.

## Not checked
A real phone, sound and vibration by ear or hand, midnight during the show, the whole test run and the build (the verifier's).
