# T-202 round 4: visual rubric review

Result: **pass**. 0 blockers, 0 majors, 5 minors. Rubric average 2.83. No item at 0, all starred items at 3.

What I judged
- The present `motion.js` and `rigState.js` (21:27) and the diff of `tests/versusHeroLayer.test.js`.
- New renders of the present code: `round-4-rubric-*.png`. `dark` = dark room, `dr` = dark with reduceFlashing, `m40` and
  `ko40` = dark at match size, `ring` and `tap` = close views of Fizz and Bonkle. They come from a scratch copy of
  `sheet.html` with the new seed rule. My server on 5188 is stopped.
- My own script for lean, recoil, squash, dust and face light per tick, reduceFlashing off and on.
- `npx vitest run tests/versusHeroLayer.test.js`: 50 passed. I did not run the full suite or the build. I read the logs of
  try 4: 380 passed, exit 0 (`try-4-test.log`); build exit 0 (`try-4-build.log`).

## Earlier findings

| From | Finding | Now |
|---|---|---|
| round 3 rubric 1 | Fizz's smoke ring looks like a box | Open. Finding 1 |
| round 3 rubric 2 | Bonkle's face ring is lost on the lit glass | Open. Finding 2 |
| round 3 rubric 3, code 4, behaviour 1 | Numbers not in the decisions log | Open. Finding 3 |
| round 3 rubric 4 | Builder renders show the old code | Open. Finding 4 |
| round 3 rubric 5 | Network addresses in `vite.log` | Open. Finding 5 |
| round 3 code 1 | Hit lean the wrong way at a full stop | Fixed on this side with `hitDir`. T-203 must set it in the world |
| round 3 code 2 | Bonkle drops at the end of its light show | Fixed by reading, and a test covers it |
| round 3 behaviour 2 | Small seeds give the same quirk times | Fixed by reading (the seed is mixed), and a test covers it |

## Findings

### 1. Minor: Fizz's smoke ring still looks like a rounded box (C8, V1)
- Where: `src/hero/lantern/motion.js`, `stepBeads`, the `s.ring` branch; `round-4-rubric-ring.png`, ko 28 to 76.
- What: the hole is a rectangle. From ko 66 the ring breaks into four dashes, because each puff shrinks to its own centre.
  At match size (`round-4-rubric-ko40.png`) it still reads as a ring.
- Fix: fade the ring without shrinking the length of the puffs, or use more beads (Fizz has 4). T-206 can do this.

### 2. Minor: Bonkle's face ring is lost on the lit glass during a flare (C4, C8)
- Where: `src/hero/lantern/motion.js`, `applyLights`; `round-4-rubric-moments.png` row 2 (shot to hit+8),
  `round-4-rubric-win.png` row 2 (win 4, 12, 34 to 46, 62, 70, 92).
- What: the glass is `rgb(242,252,248)` and the ring is `rgb(255,255,255)`. So the squint and the wide face do not show in the
  sheet's lit room. In the dark they are clear. DDC 2.2 measures the dark only, and the sheet's lights are not the game's.
- Fix: T-203 and T-206 check a lit room in the game. If it is the same there, use a lower body lift when the room is lit.

### 3. Minor: five numbers differ from the DDC and are not in its decisions log (C7, C9)
- Where: `src/hero/lantern/motion.js`; DDC section 11 (last entry is A-6).
- What:
  - Slab rocks 3 degrees each way on a run. The mean lean is 0 (`slab.rock`).
  - Taper's jump stretch is drawn at 1.135, not 1.20 (`stretchAir`).
  - With reduce on, a second hit inside 75 ticks shows no tint (`TINT_GAP`).
  - With reduce on, a shot keeps the light up for 75 ticks, not only while `reveal` runs (`FLARE_HOLD_REDUCED`).
  - New: Taper's body slides back 4.5 px on a shot, not 3 px. `slide` gives 3 px and the recoil scale adds 1.5 px.
- Fix: no code change needed. The orchestrator adds one log line for each.

### 4. Minor: the builder renders and the sheet are old
- Where: `moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones (18:29 to 18:32); `sheet.html`, `quirkStart`.
- What: they are 3 hours older than the code. `sheet.html` uses the old seed rule, so it looks for the quirk at the wrong tick.
- Fix: use `round-4-rubric-*.png` as the proof renders and delete the old ones, or correct the sheet and render again.

### 5. Minor for this rubric, but open from the safety audit: network addresses in `vite.log`
- Where: `harness/evidence/T-202/vite.log`, 4 "Network" lines. Values: [REDACTED].
- What: `round-2-safety.md` rates this as a **blocker** for the push. Git ignores the evidence folders, but earlier evidence is
  in git, so it was added by force. A forced add of this folder would take the log too. My pass does not close that blocker.
- Fix: delete `vite.log` before the commit. No other T-202 file needs it.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | No hex colour in the two modules. The repo has no design lint, so this is by reading and grep |
| T3 Colour discipline | 3 | Smoke is grey; team and kin colours come back after it |
| V1 Coherence | 2 | One family with the T-68 rig; finding 1 |
| V2 Reuse | 3 | Uses the rig, RULES and EV; no second rig |
| M1 Motion presence | 3 | All eight moments, four wins, four knockouts and four quirks read in the renders |
| M2 Motion quality | 2 | Finding 3: numbers that differ from 4.1 and 4.3 without a log line |
| M3 * Reduced motion | 3 | Judged as reduceFlashing (DDC 4.4): no white frame, a 6 tick ramp to 1.3 x, one slow dim in a knockout, slow dip in Bonkle's win |
| A2 * Contrast | 3 | Dark, on `#05060a`, most common shell colour at shot + 2: Taper 9.4, Bonkle 9.7, Fizz 8.1, Lug 6.2 (frame), 8.5 and 9.4 (pale parts). Same with reduce on at shot + 12. I did not run the median of DDC 2.2. Lit: finding 2 |
| P1 Performance | 3 | By reading: no object or array made in `step`. I did not measure it again |
| R1 * No regressions | 3 | No game file imports the new modules yet; the older cases in the file pass |
| U1 * Tests | 3 | 50 pass in the file, 5 more than in round 3 |
| C1 Copy | 3 | No player text; comments are plain |

Not applicable here: T2, T4, V3, H1, A1, A3, A4, L1, K1 (no screen, text or control in this WP).
Average: 34 / 12 = 2.83.

## Measured against DDC 4.1 (reduce off)

| | Taper | Bonkle | Lug | Fizz |
|---|---|---|---|---|
| Run lean, mean | 6 deg | 8 deg | 0 deg | 12 deg |
| Recoil scale | 0.92, 4 ticks | 0.85 for 3, 1.08 for 4 | 0.97, 4 ticks | 0.88, 3 ticks |
| Hit lean, largest | 30 deg | 25 deg | 8 deg | 20 deg |
| Jump stretch | 1.135 (finding 3) | 1.19 | 1.04 | 1.10 |
| Landing squash | 0.92 | 0.80 | 0.78 | 0.90 |
| Landing puffs | 2 | 4 | 7 | 3 |

The hit leans away on both sides with `hitDir` 1 and -1. With 0 and no push it leans away from the front.

## Not checked
- The game itself: no scene uses the motion yet (T-203 wires it).
- 120 Hz drawing (T-205) and the owner's phone.
