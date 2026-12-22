# T-202 round 3: visual rubric review

Result: **pass**. 0 blockers, 0 majors, 5 minors. Rubric average 2.83. No item at 0, all starred items at 3.

What I judged
- The present `motion.js` (20:08), `rigState.js` and the diff of `tests/versusHeroLayer.test.js`.
- New renders of the present code: `round-3-rubric-*.png` (moments, runs, ko, win, quirk2, moments-dr, win-dr, m40;
  `dr` = dark with reduceFlashing, `m40` = dark at match size). They come from a copy of `sheet.html` in a scratch folder.
  My server on 5188 is stopped.
- My own Node script: 60 random fights per creature, dark and lit, with the match rules. A second script for the end of
  a round and for the menu breathing.
- `npx vitest run tests/versusHeroLayer.test.js`: 45 passed. I did not run the full suite or the build. The verifier
  did (`try-3-test.log`, `try-3-build.log`).

## Round 2 findings

| From | Finding | Now |
|---|---|---|
| rubric 1 | Fizz's smoke ring looks like a box | Open. Finding 1 |
| rubric 2 | Bonkle's face ring is lost on the lit glass | Open. Finding 2 |
| rubric 3, code 4 | Flame level starts again at a respawn | Fixed. Two rises of the flame are 75 ticks or more apart (it was 38). The test has a `lives` script |
| rubric 4, code 3 | Numbers not in the decisions log | Open. Finding 3 |
| rubric 5 | Builder renders show the old code | Open. Finding 4 |
| code 1 | Breathing pops at a quirk | Fixed. The largest height step in one tick is 2 % or less for Taper, Bonkle and Lug. Fizz has 4.7 %, with its hop quirk in the run |
| code 2 | Fizz's hand misses the muzzle in its win | Fixed by reading, and a test covers it |
| behaviour 1 | Revealed rival is dim with reduce on | Fixed. Measured below |
| behaviour 2, 3, 4 | `reset` pose, small seeds, Bonkle over the box | Fixed by reading, and tests cover them. I did not run the real world script again |

Shell contrast on `#05060a` with reduce on, in the dark. Most common pixel colour, shot + 12:
Taper 9.4, Bonkle 9.7, Fizz 8.1. Lug: pale parts 8.5 and 9.4, frame 6.2. These are the levels of the setting off. The
face is 2.2 x the shell or more. At shot + 2 the ramp is still under way, so the shells are at 3.6 to 5.3.

## Findings

### 1. Minor: Fizz's smoke ring still looks like a rounded box (C8, V1)
- Where: `src/hero/lantern/motion.js`, `stepBeads`, the `s.ring` branch; `round-3-rubric-ko.png` row 4, ko 28 to 70.
- What: the hole is a rectangle, and at ko 70 the ring breaks into four dashes. At match size it still reads as a ring.
- Fix: thicker puffs at the corners and one fade for the whole ring. T-206 can do this.

### 2. Minor: Bonkle's face ring is lost on the lit glass during a flare (C4, C8)
- Where: `round-3-rubric-moments.png` row 2 (shot, shot+2, shot+12, hit+2), `round-3-rubric-win.png` row 2 (win 4, 12, 34, 40).
- What: ring and glass both go near white in the sheet's lit room. So the squint and the wide face do not show there. In
  the dark they are clear. DDC 2.2 measures the dark only, and the sheet's lights are not the game's lights.
- Fix: T-203 and T-206 check a lit room in the game. If it is the same there, use a lower body lift when the room is lit.

### 3. Minor: three choices differ from the DDC and are not in its decisions log (C7, C9)
- Where: `src/hero/lantern/motion.js`, `PERSONALITIES.slab.rock`, `stretchAir`, `TINT_GAP`; DDC section 11.
- What: Slab rocks 3 degrees each way on a run (mean lean 0). Taper's jump stretch is drawn at 1.135, not 1.20. With reduce
  on, a second hit inside 75 ticks shows no tint. All three choices are right.
- Fix: no code change. The orchestrator adds one log line for each.

### 4. Minor: the builder renders still show the old code
- Where: `moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones in this folder (18:29 to 18:32). `sheet.html`
  also computes the first quirk tick with the old seed rule, so a new `quirk.png` from it would miss the quirk.
- Fix: use `round-3-rubric-*.png` as the proof renders and delete the old ones, or correct the sheet and render again.

### 5. Minor for this rubric, but open from the safety audit: network addresses in `vite.log`
- Where: `harness/evidence/T-202/vite.log`, 4 "Network" lines. Values: [REDACTED].
- What: `round-2-safety.md` rates this as a **blocker** for the push. It is still there. It is not a visual fault, so it does
  not change this score. My pass does not close it.
- Fix: delete `vite.log` or redact the 4 lines before the commit.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No hex colour in the module. The repo has no design lint, so this is by reading |
| T3 Colour discipline | 3 | Smoke is grey; team and kin colours come back after it |
| V1 Coherence | 2 | One family with the T-68 rig; finding 1 |
| V2 Reuse | 3 | Uses the rig, RULES and EV; no second rig |
| M1 Motion presence | 3 | All eight moments, four wins, four knockouts and four quirks read in the renders |
| M2 Motion quality | 2 | Finding 3: numbers that differ from 4.1 without a log line |
| M3 * Reduced motion | 3 | Judged as reduceFlashing (DDC 4.4). No white frame, 6 tick ramp, one dim. 75 ticks or more between rises of the face, body and flame in my random fights |
| A2 * Contrast | 3 | Dark, by the numbers above. Lug's frame alone is 6.2 : 1; I did not run the median of DDC 2.2. Lit: finding 2 |
| P1 Performance | 3 | No object or array made in `step`; only temporary numbers (`try-3-verify-alloc.log`) |
| R1 * No regressions | 3 | No game file imports the new modules yet; older cases in the file pass |
| U1 * Tests | 3 | 45 pass. 10 of 11 wrong versions fail. The squash limit version does not, but the verifier's random fight proves that limit |
| C1 Copy | 3 | No player text; comments are plain |

Not applicable here: T2, T4, V3, H1, A1, A3, A4, L1, K1 (no screen, text or control in this WP).
Average: 34 / 12 = 2.83.

## Checked, no finding
- With reduce on, a respawn that cuts a win short can give two rises 14 to 19 ticks apart in my script. The game does not do
  this: a new round starts after the knockout and the replay, and then has an intro of 1.6 s without shots.

## Not checked
- The game itself: no scene uses the motion yet (T-203 wires it).
- 120 Hz drawing (T-205) and the owner's phone.
