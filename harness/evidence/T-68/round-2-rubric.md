# T-68 round 2: visual rubric review

Reviewer: visual rubric (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the
working tree. Scope: `src/hero/lantern/buildLantern.js`, `creatures.js`, `rules.js`, the `KIN` edit in
`src/theme/tokens.js`, the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`, `measures.json`,
`try-2-measure.log`. Rubric: gates.md section 2, plus the DDC 9 items that T-68 covers (C2 to C6, C10).

## What I ran
- `npx vitest run tests/versusHeroLayer.test.js tests/tokens.test.js`: 30 passed. Full `npx vitest run`: 242 passed, 23 files.
- Vite on port 5187 was already running (PID 25396, not started by me), so I used it and left it running.
- In the browser (WebGL 2), I built each starter with `buildLantern` and rendered 5 poses at 84 px per unit: lit P1,
  lit P2 (hemi 1.2, sun 1.5), dark reveal 1 P2, own creature in the dark P1 (`setDark(true)`), and match size
  (21 px per unit, 2 px rim) P2 with glow-up and mint paint. My cap id `tophat` does not exist in `HATS`, so the
  match-size row has no cap. The cap code did not change since round 1, which judged it.
- Pixel probe on Lug's slot frame (the new tint part): lit #cca397, reveal #b28e83. CIEDE2000 to P1 red #ff5e57:
  19.6 lit, 19.1 reveal (the flat hex #f2c2b4 is 23.3).

## Renders judged
- `round-2-rubric-4x-litP1-litP2-revealP2.jpg`: rows lit P1, lit P2, dark reveal P2. Columns Taper, Bonkle, Lug, Fizz.
- `round-2-rubric-darkown-matchsize.jpg`: row 1 own creature in the dark P1 (face 0.6, no reveal); row 2 match size P2,
  glow-up and mint paint, shown at about 4x.
- `round-2-rubric-bonkle-lug-closeup.jpg`: Bonkle and Lug, lit P1 (top) and lit P2 (bottom), larger.

## Round 1 findings, checked again
- Major 1 (Lug shows no kin tint): **fixed.** `slotFrame` (`creatures.js:153`) puts the peach tint round the window
  slot on the door, and it shows in every render, also at match size. `teamBand` (`buildLantern.js:185`) moves the P1
  band off Lug's tint ring (P1 ring is peach in the render) and keeps Bonkle's plug bead in both teams. P2 on a 3-bead
  trail still takes the ring, which the code and the log say; the slot frame carries the tint there. The new test
  "shows every creature's kin tint from the camera in both teams" (`tests/versusHeroLayer.test.js:124`) raycasts from
  the camera side and passes for all four in both teams.
- Minor 1 (chroma rule): **open.** See minor 1 below.
- Minor 2 (face height test): **fixed.** The case at `tests/versusHeroLayer.test.js:101` now checks that `def.face` lies
  inside the box of the built face lights.
- Minor 3 (paint test): **fixed.** The case at `tests/versusHeroLayer.test.js:375` checks the `paint` flag per vertex:
  1 on body-colour vertices only, on every starter, and chain toons stay unpainted.
- Minor 4 (`PAINTS` in `rules.js`): unchanged, not deducted, as in round 1.

## Scores
| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | `KIN` in `tokens.js`; team colours and bg from `COLORS`. Creature hexes in the defs, as DDC 6.7 asks. |
| A2 ★ | Contrast | 3 | Kin tints 7 : 1 or more, tested. Body 8.33 to 9.70 : 1, face ratio 2.21 or more by the 2.2 method. |
| V1 | Coherence with the quality bar | 2 | The four read as one family, and Lug now carries its tint. The Fizz head still reads khaki next to the pale shells (minor 1). |
| P1 | Performance | 3 | `teamBand` runs once at build; `setTeam` allocates nothing. Geometry cached and refcounted. 7 to 10 draw calls. |
| R1 ★ | No behaviour regressions | 3 | No game file imports `src/hero/lantern/` yet. Full suite 242 passed. |
| U1 ★ | Tests | 3 | All tests pass. The round 1 test gaps are closed with geometry and per-vertex checks. |
| C2 ★ | Size and zone | 3 | Zones 18 to 28 x 36 to 43 px. Drawn height 49 px or less. Soft top 48 px or less. |
| C3 ★ | Silhouettes | 3 | Highest idle IoU 0.623 (Bonkle and Lug), ratio gap 0.229. Uniqueness key tested. |
| C4 | Light and contrast | 3 | One method in `rules.js`, re-run on WebGL 2 by the verifier: 74 fields, 0 differ. |
| C5 | Team read | 3 | 2 px rim clear at match size in both teams. The band leaves the tint bead where the bead count allows it. |
| C6 | Colour identity | 2 | Every starter now shows its kin tint in both teams. The DDC 2.1 chroma rule still fails on all four, with no handoff on file (minor 1). |
| C10 ★ | Budget (T-68 part) | 3 | 16 calls or less, 6,000 triangles or less, also with cap and glow-up. Dispose fires for owned resources only. |

Not scored (T-68 has no screen, text, motion or tap target): T2, T3, T4, V2, V3, M1, M2, M3, H1, A1, A3, A4, L1, C1, K1.

Average 34 / 12 = **2.83** (round 1: 2.67). No item at 0, every starred item at 3. The rubric passes its rule.

## Findings
0 blockers, 0 majors, 3 minors.

### Minor 1: the DDC 2.1 chroma rule still fails, and the "handoff raised" has no file (C6, V1)
- Where: `src/hero/lantern/creatures.js:16` (comment), `:40`, `:85`, `:171` (hexes); `try-2-measure.log:24`.
  Render: `round-2-rubric-4x-litP1-litP2-revealP2.jpg`, Fizz column.
- What: the colours over chroma 15 are the same as in round 1 (Taper holder C 31.4, Bonkle cap C 29.0 and cord C 22.8,
  Lug light C 22.4, Fizz body C 20.3 and head C 32.7). The log says "handoff raised", but no handoff request is in
  `harness/` or in `harness/evidence/T-68/`. The comment at `creatures.js:16` says the kin tint is the one colour over
  chroma 15 that a creature adds, which is false for all four. The Fizz head still reads khaki, not pale gold (DDC 6.4).
- Fix: put the handoff request in a file (for example `harness/evidence/T-68/handoff-chroma.md`) so the orchestrator
  can carry it to the DDC owner. Change the comment at `creatures.js:16` to say that the DDC hexes break the rule
  until the owner decides.

### Minor 2: Lug's shaded peach frame falls just under 20 from P1 red, next to the red door rim line (C5, C6)
- Where: `src/hero/lantern/creatures.js:153` (`slotFrame`, colour key `tint`). Render:
  `round-2-rubric-bonkle-lug-closeup.jpg`, top right.
- What: the rule (20 or more from P1 and P2) holds for the hex #f2c2b4 (23.3). As drawn on the front-facing toon box,
  the frame is #cca397 lit (19.6 from P1) and #b28e83 in the reveal (19.1). The door hull draws a red P1 line a few
  pixels to its left. In the P1 close-up the frame reads salmon-red, close to a team mark. Not a rule break, because
  the rule is on hexes.
- Fix: no change needed for T-68. Look at it in the C19 pair review at match size in P1. If it reads as team colour,
  lift the frame's shade (for example, let tint parts skip the toon shadow step, as glass does) or move it a little
  forward so the door hull line does not sit beside it.

### Minor 3: Taper's tint test and probe see only the trail, not the flame (U1)
- Where: `src/hero/lantern/creatures.js:42` (`light: KIN.wick`), `:53` to `:56` (flame parts use `light`);
  `tests/versusHeroLayer.test.js:124`; `try-2-measure.log` (Taper 35 P1, 10 P2 tint pixels at 84 px per unit).
- What: the flame shows the wick amber, but through the colour key `light`, not `tint`. The tint test and the probe
  look for the `tint` key, so for Taper they count only the trail beads. In P2 that is one small bead, under 1 px at
  match size. The test would still pass if the flame lost its kin colour.
- Fix: in the tint test, also count a part whose colour hex equals `KIN[def.kin]`, or assert for Taper that
  `colors.light === colors.tint`.

## Notes (no finding)
- The Fizz crossed sparks can still read as cartoon "X eyes". The owner picked this def; worth a look at the C19 review.
- Lug's door group hull still draws team-colour lines inside the silhouette, as in round 1 and the options page.
- `measures.json` Lug row lists `tint` in `coloursOverChroma15` because the script does not skip the tint key; the
  try-2 log lists it without the tint. Same data, two forms.
