# T-68 round 1: visual rubric review

Reviewer: visual rubric (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the
working tree. Scope: `src/hero/lantern/buildLantern.js`, `creatures.js`, `rules.js`, the `KIN` edit in
`src/theme/tokens.js`, the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`, `measures.json`.
Rubric: gates.md section 2, plus the DDC 9 items that T-68 covers (C2, C3, C4, C5, C6, C10).

## What I ran
- `npx vitest run tests/versusHeroLayer.test.js tests/tokens.test.js`: 24 passed.
- `deltaE2000` in `rules.js` checked against 11 Sharma (2005) reference pairs, the hue-wrap cases included: all match
  to 4 decimals.
- Paints of DDC 6.8 (`PAINTS` in `rules.js`): lowest delta E between paints 6.81. None under 20 from the accent, P1
  or P2.
- Vite on port 5187 (stopped by PID after the run). The four starters were built with `buildLantern` and rendered in
  the browser (WebGL 2): lit P1, dark phase reveal 1 P2 (the 2.2 pose), dark own creature with no reveal, and match
  size with glow-up, top hat and mint paint. No shader compile errors.
- Kin tint visibility probe: each def cloned with `colors.tint` set to `#ff00ff`, rendered at 84 px per unit, magenta
  pixels counted. Taper 286 to 311, Bonkle 216 to 355, Fizz 85 to 96, **Lug 0** (P1 and P2, lit and reveal).

## Renders judged
- `round-1-rubric-6x-lit-reveal.jpg`: top row lit P1, bottom row dark reveal 1 P2, 126 px per unit.
- `round-1-rubric-3x-lit-reveal-dark.jpg`: lit P1, reveal P2, own creature in the dark (face 0.6, no reveal), 63 px per unit.
- `round-1-rubric-match-size-4x.jpg`: 21 px per unit with the 2 px rim, shown 4x nearest; row 3 is P2 lit with
  glow-up, top hat and mint paint.

## Scores
| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | `KIN` in `tokens.js`; team colours and bg come from `COLORS`. Creature hexes sit in the defs, as DDC 6.7 asks. See minor 4 on `PAINTS`. |
| A2 ★ | Contrast | 3 | Kin tints 7 : 1 or more, tested. Body 8.33 to 9.70 : 1 and face ratio 2.21 or more, measured by the 2.2 method. |
| V1 | Coherence with the quality bar | 2 | The four renders read as one family. Lug shows no kin tint (major 1). The Fizz head reads khaki next to the pale shells (minor 1). |
| P1 | Performance | 3 | Geometry cached and refcounted. Per-rig materials share one program each (`customProgramCacheKey`). The setters allocate nothing. Only `stats()` allocates, and it is for dev use. 7 to 10 draw calls. |
| R1 ★ | No behaviour regressions | 3 | No game file imports `src/hero/lantern/` yet. The legacy path is unchanged. |
| U1 ★ | Tests | 3 | All existing tests pass, plus the new cases. Two cases claim more than they check (minor 2, minor 3). |
| C2 ★ | Size and zone | 3 | Zones 18 to 28 x 36 to 43 px. Drawn height 49 px or less. Soft top 48 px or less. |
| C3 ★ | Silhouettes | 3 | Highest idle IoU 0.623 (Bonkle and Lug), ratio gap 0.229. Uniqueness key tested. The run frame is left to T-202, as the file says. |
| C4 | Light and contrast | 3 | One method in `rules.js`, run in a real WebGL 2 context. Face luminance saturates, so the face ratio is a floor. The notes say this. |
| C5 | Team read | 2 | The 2 px rim reads clearly at match size in both teams. The P1 and P2 bands work, but they paint over the kin-tint bead (major 1). |
| C6 | Colour identity | 1 | Kin tints and paints pass their numbers. But Lug's tint never shows, and the chroma rule of DDC 2.1 fails on all four creatures (minor 1). |
| C10 ★ | Budget (T-68 part) | 3 | 16 calls or less and 6,000 triangles or less, also with cap and glow-up on. Dispose listeners fire for owned resources only. The cache frees its geometry only when the last rig goes. |

Not scored (T-68 has no screen, text, motion or tap target): T2, T3, T4, V2, V3, M1, M2, M3, H1, A1, A3, A4, L1, C1, K1.

Average 32 / 12 = **2.67**. No item at 0, and every starred item is at 3. The rubric passes its rule.
The round fails because of major 1.

## Findings

### Major 1: Lug shows no kin tint anywhere (C6, C5, V1)
- Where: `src/hero/lantern/creatures.js:140` (glass), `src/hero/lantern/creatures.js:150` (chain `cs`),
  `src/hero/lantern/buildLantern.js:435` (team band). Renders: all three files; the probe count is 0.
- What: DDC 2.1 says identity comes from the silhouette, signature, face light shape and the kin tint. DDC 6.3 says
  Lug has the peach tint on the window glass. In this build:
  - The `glass` part (tint, z 0.315, 0.56 x 0.86) sits fully behind the door (z 0.34, 0.62 x 0.96), so no pixel shows
    while the door is shut. The door is shut in every pose that T-68 builds.
  - The only other tint is the last ring of the handle chain. Lug's chain has 3 beads, and the team band is `[1, 2]`
    for P1 and `[0, 2]` for P2. Both bands include index 2, so the tint ring is always P1 red or P2 blue.
  - The probe confirms it: 0 tint pixels for Lug in P1 and P2, lit and reveal. Bonkle in P2 also loses its tint plug
    bead (`[1, 3]` covers index 3), but Bonkle keeps the tint on its `shine`.
- Fix: put the tint where it shows with the door shut. For example, tint a visible door part such as `slotFrame` or
  `kick`, or move the glass pane in front of the door around the slot. Then keep the team band off the tint bead: put
  the tint on a bead that no band covers, or make the band skip a bead whose colour key is `tint`. Add a test case
  that every creature has at least one tint part that is visible and not covered by the band. Re-run the probe or the
  2.2 measure for Lug.

### Minor 1: the DDC 2.1 chroma rule fails on all four creatures, and nobody has been asked to decide (C6, V1)
- Where: `src/hero/lantern/creatures.js:40, 85, 124, 171`; `measures.json` `coloursOverChroma15` and `notes`.
- What: DDC 2.1 allows one colour over chroma 15 per creature: its kin tint. The doc's own hexes break this rule:
  Taper holder C 31.4, Bonkle cap C 29.0 and cord C 22.8, Lug light C 22.4, Fizz body C 20.3 and head C 32.7. Fizz's
  tint is white, so both of its high-chroma colours belong to the shell. In the renders the Fizz head reads khaki or
  olive, not "pale gold" (DDC 6.4). The builder reported the conflict in `measures.json` but did not raise it as a
  handoff.
- Fix: write a handoff request so the DDC owner either lowers these hexes (for example, Fizz head toward chroma 15
  or less) or changes the rule to exclude signature and trim parts. Until then, keep the list in `measures.json`.

### Minor 2: the face-height test checks data, not geometry (U1)
- Where: `tests/versusHeroLayer.test.js:89`.
- What: the case compares `def.face[1]` with 1.15. A def whose face parts move away from `def.face` still passes.
  The T-68 check asks for the face light's height.
- Fix: also compute the centre of the bounding box of `rig.lights` in root space, and check it within 0.15 of 1.15
  (or check that `def.face` lies inside that box).

### Minor 3: the test name claims "paints only the shell", but the case does not check it (U1)
- Where: `tests/versusHeroLayer.test.js:202` to `:211`.
- What: the case only checks the `uPaintOn` flag. Nothing checks that non-body parts carry `paint = 0`, so a paint
  that leaked onto the tint or the face would pass.
- Fix: assert that the `paint` attribute is 1 only on vertices of parts with `c: "body"`. For example, sum it per
  mesh, or check that a mesh with no body-coloured part has all zeros.

### Minor 4: paint hexes live in `rules.js`, not `tokens.js` (T1, not deducted)
- Where: `src/hero/lantern/rules.js:53` to `:61`.
- What: `DESIGN.md:13` names `src/theme/tokens.js` as the only source of colours. The paints are a UI-facing colour
  set (Locker), but they live in `rules.js`. T-68 may change `tokens.js` only for `KIN`, so this is not deducted here.
- Fix: in the Locker or cosmetics WP, move `PAINTS` to `tokens.js` next to `KIN`, and import it into `rules.js`.

## Notes (no finding)
- Lug and Fizz show team-coloured lines inside the silhouette, because the door and head groups have their own hulls.
  The options page def has the same group hulls, which the owner has seen, so I did not raise this.
- The Fizz face uses crossed sparks, which can read as cartoon "X eyes" (knocked out). The options page def has the
  same marks, which the owner picked, so I did not raise this. It is worth a look at the C19 pair review.
- `RULES.bodyLift` 0.5 alone sets the body brightness in the 2.2 pose, because the pose has no lights. The DDC text
  "lift of 4.3" refers to section 4.3. The verifier read it the same way.
