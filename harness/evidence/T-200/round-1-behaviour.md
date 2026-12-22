# T-200 round 1: behaviour review

Result: pass. Score 4.6 out of 5. Blockers 0, majors 0, minors 4.

## What I checked
I ran the code before T-200 (HEAD) and the new code side by side in the real tower world with a stub renderer. No
project file was changed. I did not run the browser check again: I read the logs of the builder and the verifier.

| Check | Before | After |
|---|---|---|
| `npm test` | 380 pass (baseline) | 494 pass |
| 108 bot runs of 150 s each way (6 ranks, 3 maps, 6 seeds, scripted player): stays over 8 s with no hit on the player | 38, longest 30.0 s | 2, longest 9.1 s |
| Same runs: a position or speed that is not a number, or a fighter below the floor | 0 | 0 |
| Still rival near a crate, 624 cases (4 weapons, both sides, all maps, rank 4): not hit in 15 s | 208 | 3 (finding 1) |
| Same-level gaps crossed | set A | set A (probe logs, test) |

Read and found correct:
- Coyote and turn state are cleared on the ladder, on landing and on respawn. A ladder hop gives no second jump.
- The jump event fires once. A locker exit, a knock-out and the replay do not run the new physics in a wrong state.
- The bot jump point uses `RUN * dt`, so it follows the tick length.
- There is no saving and no network call in this task, so those failure paths do not apply.

## Findings

### 1. minor: the bot often cannot reach a rival pressed against a 2-crate stack
- Where: `src/tower/towerWorld.js`, `botInput`, the branch `} else if (Math.abs(tx - f.x) < 0.6) {`.
- What: a player who walks into a stack stops 1.0 from its middle. The bot jumps on the stack and comes within 0.6 of
  the goal x while it is still 2.2 above it. It then drops the goal, turns round and walks off the wrong side. It
  repeats this or goes away. Rival at 1.0, 16 runs per map: no hit in 10 s in 2 (TOWER), 6 (DEPOT) and 9 (SPIRE);
  no hit in 30 s in 0, 4 and 7. At 1.5 from the middle, the distance of the new test, all 48 runs hit in 10 s.
- Not a regression: before T-200 the bot never hit in any of these runs. But the builder notes do not list this case
  as open.
- Fix (tried on a copy: 48 of 48 runs hit in 10 s, no new stall in 72 runs): keep the goal while the bot is above it
  and not yet past the crate top:
  `} else if (Math.abs(tx - f.x) < 0.6 && !(dy < -1 && (!seg || tx > seg.x1 + EDGE_HELP || tx < seg.x0 - EDGE_HELP))) {`
  Add the distance 1.0 to the case "goes over the crate and hits it".

### 2. minor, handoff: DDC 5 still says the bot jumps at `x1 - 0.05`
- Where: `harness/DESIGN-DIRECTION-CHARACTERS.md`, the gap rule in section 5; `harness/TASKS.md`, T-200 deliverables.
- What: the code jumps at `x1 + 0.35 - RUN * dt` (about `x1 + 0.23`). The change is right: from `x1 - 0.05` the bot
  crosses 0 of 20 on each 6 u gap, from the new point 20 of 20 (probe logs). The text is wrong, not the code.
- Fix (orchestrator): write "The bot jumps on its last tick on the floor (`x1 + 0.35 - RUN * dt`)", and log the decision.

### 3. minor, handoff: BUG-046 needs its new status
- Where: `project overview/BUGS.md`, row BUG-046.
- Fix (orchestrator): main case fixed in T-200. Open: SPIRE level 3 between the crate and the wall with WHISPER, and
  finding 1 if it is not fixed.

### 4. minor, for the play check: the bot is stronger
- Where: `src/tower/towerWorld.js`, `botInput` (no more shots into crates, no more waiting under a ladder).
- What: in the runs above the bot hits the scripted player more often at every rank. Hits per minute: rank 0 3.2 to 4.0,
  rank 2 4.3 to 5.3, rank 5 4.9 to 7.3. The sample is small (18 matches per rank), and the player is a script.
- Fix: no code change now. BUG-046 asks for a play check of its own. Do it at T-216 and look at ROOKIE first.
