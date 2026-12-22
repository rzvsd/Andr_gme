# T-200 round 1, code review

Result: pass. 0 blockers, 0 majors, 4 minors (2 are handoffs).

## Checks
| Check | Result |
|---|---|
| `npm test`, run once here | 23 files, 494 tests pass |
| `npx vitest run tests/towerMaps.test.js` | 194 of 194 pass |
| Build | not run again here; `try-1-verify-build.log` shows a pass |
| Owned files | T-200 changes `movement.js`, `towerWorld.js`, `towerMaps.test.js` only. The other changed files belong to T-212 or the orchestrator |
| Purity | `movement.js` has no imports, scene, sound or random use |
| State | `coyote` and `turn` are set in `makeFighter`, `respawn` and on a ladder; a ladder jump gives no second jump |
| DDC 5 numbers | all constants match; each measured row is inside its limit (builder and verifier logs) |
| No hard-coded `JUMP_GAP` | gone; the test reach comes from the constants |
| Lint | the project has no lint script; no unused import found by reading; no long dashes |

## Own probes (scripts outside the project, old code = commit 98d7eff)
| Probe | Old code | New code |
|---|---|---|
| Bot run at 6 u gaps, 300 start places each (tower y 13.5, warehouse y 13.5, spire y 27): falls | 171, 171, 166 | 0, 0, 0 |
| Bot run at a 5 u gap (tower y 4.5), 300 start places: falls | 0 | 0 |
| Lit, still rival on the same floor, random places, 6 weapons, 748 cases: no hit in 20 s | 40 | 14, all PLUMB |
| Mean time to the first hit in those cases | 2.27 s | 1.64 s |

In the old code the bot often stands still behind a crate with a level weapon. The new code has no such case.
PLUMB shoots only up and down at this rank, so a rival on the same floor is not its target. This is older than T-200.

DEPOT seed 12 (11.8 s without a hit, rank 0): I put both fighters in that place with 200 seeds. Median 1.0 s, 95 % in
6.5 s, longest 13.8 s, and the bot always hits. This agrees with the builder: it is the ROOKIE hesitation, not a stall.

## The bot jump point
The task says `x1 - 0.05`. The code jumps on the last tick on the floor, about `x1 + 0.23` to `x1 + 0.35`. I accept it.
The gap rule of DDC 5 needs a start at `x1 + 0.35` (5.37 + 2 x 0.35 = 6.07). From `x1 - 0.05` the bot falls at every 6 u
gap (`probe-bot-at-minus-0.05.log`), so the task number breaks the goal of the same row.

## Findings
1. **minor, handoff** (file not owned), `harness/DESIGN-DIRECTION-CHARACTERS.md` section 5, gap rule. The text "The bot
   jumps at the edge (`x1 - 0.05`), not at `x1 - 0.2`" is wrong. Replace it with: "The bot jumps on its last tick on the
   floor (past `x1 + 0.35` minus one tick of run), not at `x1 - 0.2`." Add a decision row with the reason. The same row
   can say that places use the mean of the old and the new speed (this gives the apex of 2.60).
2. **minor, handoff** (file not owned), `project overview/BUGS.md:113`, BUG-046. The status is still "Open". Change it to:
   "Main case fixed in T-200: behind a crate the bot holds its fire, goes to the rival and jumps over the crate. Test:
   'bot and a still rival behind a crate' in `tests/towerMaps.test.js`. Open: the second place (SPIRE level 3, between
   the crate and the arena wall, WHISPER)."
3. **minor**, `tests/towerMaps.test.js:1183`, case "the bot crosses each of them, both ways" on TOWER. It makes a new world for
   each of 24 starts. It takes 0.68 s on a free machine, but 1.3 s in the verifier run and 1.4 s here. The limit is 1 s per
   case. Fix: make one world per case and call `world.resetRound(0)` before each start.
4. **minor**, `harness/evidence/T-200/try-1-builder-notes.md`. Phase C-1 asks for the changed line ranges of a shared file
   (`src/tower/towerWorld.js`). The notes describe the changes but give no line ranges. Fix: add the list in the next
   notes file, or take it from the commit diff.
