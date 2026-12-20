# T-204 round 1, behaviour review

Result: **pass**. Score: **4.8 out of 5**. Blockers 0, majors 0, minors 2. Both minors are handoffs: the fix is in a file that T-204 does not own.

`harness/research/` does not exist, so there is no audit list. I used the match flow in `src/scenes/TowerScene.js` as the list of actions.

## What I ran
I wrote two scripts of my own and kept them out of the repo.

| Check | Result |
|---|---|
| `npm test`, full | 557 of 557 pass |
| 360 seeded rounds in the real world code with a stub renderer: 3 maps, bot ranks 0 to 5, every pickup weapon, one match in five with old fighters, one in three with reduceFlashing | 0 errors, 0 bad numbers in the poses |
| Each replayed frame against its live tick, lantern pairs, the first 100 frames left out | 31,912 compared, 72 differ, see below |
| The same rounds on the code before T-204 | double knockouts 10 before, 11 now: the standing bot is not hit more often |
| The winning bot after its knockout | moved more than 1 unit in 95 of 112 wins before, in 0 of 116 now; 0 shots now |
| Real page, headless Chrome, scripted clock, `?fighters=taper,bonkle` | 0 page errors, 35 shader programs linked, 0 bad |

The 72 differences are not a defect. 66 are in reduceFlashing rounds. The sample I read was a light that rose before the recording starts and is still held. The other 6 are the last digit of a rounded squash number.

## Flows on the real page
| Flow | Result |
|---|---|
| Pause in a replay with Escape (Android Back), then resume | the replay stands still, then goes on |
| Tap SKIP | next round starts, score kept, both creatures idle at their start points, no dust left |
| The bot wins, full replay | 249 draws, its win shows in 51 of them, then the next round |
| Quit to the menu from a paused replay | menu opens, the match world is freed |
| Whole match, with and without SKIP | Result screen, 3 to 0, right winner |
| A new match after the Result screen | starts at 0 |
| Lights and programs before and after the rounds | 5 and 13, no change |

I also read the knockout crops of the old fighters (`none-sheet.png`). The loser tips over and stays down.

Failed save, failed network call and empty data: T-204 does not touch saving or loading. An empty replay ends at once (`replayStep` returns false).

## Findings
1. **minor, handoff.** `project overview/BUGS.md:109` (BUG-042). The text still says that the recorder builds new arrays and objects every tick. That is no longer true.
   Fix: in the description, replace "the replay recorder builds new arrays and objects every tick (`recorder.push` in `src/tower/towerWorld.js`), `botInput` makes" with "`botInput` makes". In the last column, replace "T-204 replaces the recorder arrays with a ring buffer. The other two are open" with "T-204 replaced the recorder arrays with a ring buffer. These two are open".
2. **minor, handoff.** `src/tower/mapEvents.js:335`. `replayState()` still makes a small object per tick while a map surprise runs, so a recorded tick is not fully free of garbage then. The builder notes say this too. The T-204 check covers `push` only, and `push` passes.
   Fix: add it to BUG-042 as a known small cost, or fill one kept object per frame when a task owns `mapEvents.js`.
