# T-202 round 4: code review

Result: **pass**. 0 blockers, 0 majors, 4 minors.

What I checked
- All of `motion.js` and `rigState.js`, the diff of `tests/versusHeroLayer.test.js`, `buildLantern.js` from the geometry
  cache to the end, and DDC 3.1, 4 and 11.
- `npx vitest run tests/versusHeroLayer.test.js`: 50 passed. `npm test`: 23 files, 380 passed. I did not run the build; the
  verifier did (`try-4-build.log`).
- My own random fights (scratch folder): 4 creatures, reduce off and on, 6 seeds, 1,500 ticks each, with `hitDir`, ladders,
  wins, knockouts and respawns. They use a script, not the real world.
- 15 wrong versions of `motion.js`, changed in memory only. 11 fail a test. The other 4 are in finding 2.

Random fights
| Check | Result |
|---|---|
| NaN | none |
| Body over the side of the hit box | 4.01 px at most (limit 4; the 0.01 is rounding) |
| Body over the top while it fights | 4.00 px at most |
| Body under the floor, on the ground | none |
| Body under the floor, in the air | 4.9 px, only Taper (finding 1). The others: 0.2 px or less |
| Knockout travel | 4.51 px at most (limit 6) |

## Round 3 findings

| # | Finding | Now |
|---|---|---|
| 1 | Hit lean the wrong way at a full stop | Fixed. `hitDir` goes from the fighter to the state to the motion, with a default of 0, and a test covers it. T-203 must set it |
| 2 | Bonkle drops at the end of its light show | Fixed. The lift stops after three whole bounces, and a test covers it |
| 3 | Four parts of the contract have no test | Fixed. Respawn in a win, recoil dust, landing dust and the squash limits each have a test that fails on the wrong code (`try-4-verify-mutations.log`) |
| 4 | Numbers that differ from the DDC without a log line | Open. Finding 3 |
| 5 | Network addresses in `vite.log` | See "Safety" below |

## Findings

### 1. Minor: Taper dips into the floor when the winner jumps
- Where: `src/hero/lantern/motion.js:869` (the height limit works only in `play`) and `:916` (the push down in the air).
- What: in a win the height is not limited. In the air the body is then pushed down to fit the box, with no check of the
  floor. I started a win, then a jump 0 to 87 ticks later. Every jump put Taper under the floor, for 1 or 2 ticks, up to
  4.6 px. In the jump tick the body also moves down by up to 8.9 px, while the fighter moves up.
- Reach: only Taper, only the drawing, 1 or 2 ticks. Round 3 behaviour finding 3 saw it for a win that starts in the jump
  tick. It is wider than that: it happens on each jump of a Taper winner, and a happy winner may jump.
- Fix: use the `stretchAir` limit in the air in a win too, or push down by no more than the height over the floor.

### 2. Minor: four lines have no test
- Where: `tests/versusHeroLayer.test.js`, "lantern motion".
- What: these wrong versions pass all 31 motion cases:
  - `:735`, no new flare hold when a reduced tint starts;
  - `:721`, a shot does not finish the turn;
  - `:712`, `fired` is not cleared at a win, so a second win with no reset between them has no thud for Lug;
  - `:92`, the hand draws back from the glass straight to the camera, so the player does not see the gap.
- The code is right in all four, by reading.
- Fix: the third is the useful one, because the menu and the Result screen can play a win twice: play two wins on one
  motion and check that Lug's dust comes both times. The others can stay as they are.

### 3. Minor: numbers that differ from the DDC are still not in its decisions log
- Where: DDC section 11 (last entry A-6). The list of five is in `round-4-rubric.md`, finding 3.
- Fix: no code change. The orchestrator adds the lines.

### 4. Minor: `step` still makes temporary numbers
- Where: `src/hero/lantern/motion.js`, `step`; `try-4-verify-alloc.log`, about 107 to 201 bytes per call.
- What: the deliverable says no allocation in `step`. It makes no object or array, but the engine boxes some numbers. For two
  fighters at 60 Hz that is about 24 KB per second at most. Round 2 accepted this.
- Fix: none needed now. Add it to the same log entry, so T-216 does not read it as a miss.

## Safety
`vite.log` has no network address any more. Something outside my review changed the file at 21:51, after the round 4 rubric
review. So the blocker of `round-2-safety.md` looks fixed. The safety review must confirm it. Three old logs in
`harness/evidence/T-67/` changed in the same way while I worked. I did not change them.

## WP rules (swarm.md section 5)

| Rule | Result |
|---|---|
| Owned files only | Pass. T-202 work is in its three files and its evidence folder. The other changed files belong to other WPs or the orchestrator |
| Hot spots untouched | Pass. No file in `src/` outside the lantern folder imports the new modules |
| New parameters have defaults | Pass. `options = {}`, `alpha = 1`; a missing `ev` or `hitDir` gives 0 |
| Lint zero | The repo has no lint script. By reading: no unused import and no hex colour |
| Tests added | Pass. 850 lines added, 0 removed, in the file the WP owns. No new test file |

## Notes for T-203
- `hit(g, dir)` has dir 0 for the trap. Then `hitDir` is 0 and the motion falls back to "from the front". That works.
- Set `hitDir` in the same tick as the hit bit. The motion reads it only in that tick, so an old value does no harm.
- The notes of `round-3-code.md` on the respawn bit at a new round and on `motion.reset()` are still true.

## Not checked
- The game itself: no scene uses the motion yet (T-203).
- Renders: see `round-4-rubric.md`.
- 120 Hz drawing (T-205) and the owner's phone.
