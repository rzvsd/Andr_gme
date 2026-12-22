# T-68 round 2: behaviour review

Reviewer: behaviour (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the working tree.
Scope: `src/hero/lantern/buildLantern.js`, `creatures.js`, `rules.js`, the `KIN` edit in `src/theme/tokens.js`,
the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`, `harness/evidence/T-68/`.
Inputs: TASKS.md T-68 row, swarm/gates.md section 3, the three round 1 reviews, report.md (try 1 and try 2).

## What I ran
- `npx vitest run`: 23 files, 242 tests, all pass (round 1: 227).
- `npm run build`: pass (chunk size warning only, as before).
- A scratch Node probe (in the session scratchpad, no test file added): setter edge inputs, cap churn, facing and
  team bands, setters on a hidden rig, 200 build and dispose cycles per starter with cap, glow-up, facing -1 and P2,
  `measureRig` with a stub renderer (facing -1, a renderer that throws, a disposed rig), and factory def mistakes
  (colour key typos, unequal or empty strands, group cycle, unknown chain group).
- Browser (Claude Browser pane, vite on :5187; I did not start that server and left it running): the game boots to
  Home at 844x390 with no console messages. In the same page, real WebGL `measureRig` on a P2 rig of each starter,
  at facing +1 and -1, with the caller's render target set.
- `harness/research/` does not exist in this checkout, so there are no audit actions to re-check. The regression
  check is the full suite, the build and the Home boot.

## Regressions
None. No game file imports `src/hero/lantern/` yet. `KIN` is a new export; no existing token changed. The full
suite and the build pass. Home boots with no console errors.

## Round 1 findings: status
| Round 1 finding | Status |
|---|---|
| Code major 1: `measureRig` leaves the hull red | fixed. `renderRoles` saves each material once (`rules.js:208, 220, 244`). Real WebGL: hull `4897ed` before and after on all four starters. New stub test covers it. |
| Rubric major 1: Lug shows no kin tint | fixed. `slotFrame` (tint) on the door (`creatures.js:144`); `teamBand` keeps P1 off the tint ring. Probe log: Lug 520 to 1113 tint px. New raycast test covers every starter in both teams. |
| Behaviour 1: null def crash | fixed. Clear error (`buildLantern.js:297`), tested. |
| Behaviour 2: `setCap`, `setGlowUp` ignore visibility | fixed. `state.bodyOn`, `state.faceOn` and `applyVisible` (`:477-484`). Probe: nothing visible after setVisible(false, false) plus every setter. |
| Behaviour 3: setters after dispose | fixed. Every setter returns early on `state.disposed`. |
| Behaviour 4: chain toons in the paint list | fixed. `chainToons` (`:321, 442`), `setPaint` skips them, tested. |
| Behaviour 5: face height test reads data only | fixed. `def.face` must lie inside the box of the built lights. |
| Behaviour 6: Taper signature empty at 40 px | open, documented as a DDC conflict in `measures.json` notes. See minor 5. |
| Behaviour 7: `setRimPx(NaN)` | fixed for NaN and Infinity. See minor 1 for the inputs that still pass. |
| Behaviour 8: band over tint beads | fixed where the bead count allows it (Bonkle P2 keeps the plug). Lug P2 on 3 beads keeps the band on the ring; the slot frame still shows the tint. |
| Behaviour 9: render target reset to null | fixed. Real WebGL: the caller's target is back after the call. |
| Code minors 2 to 5 | fixed: `setFacing` (`:531-536`), depth-ordered groups with clear errors, glow-up tints at luminance 0.85 or more (tested), per-rig rim width asserted. |

## Failure paths that hold
- Unknown, missing or prototype paint and cap ids fall back (`__proto__`, `toString`, `undefined`).
- `setReveal(Infinity)` gives 1, `-Infinity` gives 0. `setTeam(2)` gives P2, `setTeam(undefined)` gives P1.
  `setFacing(NaN)` and `setFacing(0)` give +1.
- Three `setCap` calls leave one cap child; `setCap("none")` leaves none.
- Geometry refs return to 0 after 200 build and dispose cycles per starter.
- A group cycle or an unknown chain group throws a clear error before the cache ref is taken (no leak).
- `measureRig` on a live P2 rig: materials, instance colours, visibility, hull colour, reveal, parent, position and
  render target are all back. Contrast and zone are the same at facing +1 and -1.

## Findings

### 1. minor: `setRimPx` accepts a negative width and unit 0
- where: `src/hero/lantern/buildLantern.js:572-575`.
- what: `setRimPx(-2, 21)` sets the hull width to -0.095, which pulls the hull inside the body, so the team rim is
  gone. `setRimPx(2, 0)` sets 2,000,000 units, a hull that fills the view with the team colour. A unit of 0 can come
  from a canvas of height 0 during a resize or while the app is in the background.
- fix: return early when `px < 0` or `unitPx <= 0` (keep the last value), as for NaN.

### 2. minor: `measureRig` is not safe when the render throws, and it does not set the 2.2 pose facing
- where: `src/hero/lantern/rules.js:264-327`.
- what: the probe made `renderer.render` throw (as on a lost WebGL context). The rig then stays in the private scene
  (its old parent loses it), `renderer.info.autoReset` stays false and the reveal stays at 1. The comment says the
  pose is facing +1, but the function does not set it: a fighter that faces -1 is measured mirrored, so its
  silhouette mask (for IoU) is mirrored. A disposed rig is also measured, which uploads its freed materials again.
- fix: wrap the work after the first change in `try` / `finally` that restores parent, position, reveal, render
  target and `autoReset`. Save `state.facing`, call `setFacing(1)` for the call and restore it. Return null (or throw
  a clear error) when `rig.state.disposed` is true. Dev page and T-203 readout only, so minor.

### 3. minor: factory def mistakes are silent or give a bare TypeError
- where: `buildLantern.js:125` (`tmpC.set(hex)`), `:435` (`perStrand = strands[0].n`), `:410` (`st.markers[i]`),
  `:451` (chain colour key); `tests/versusHeroLayer.test.js:205` checks part colour keys only.
- what: a part with a colour key typo builds with the colour of the part before it (three's `Color.set(undefined)`
  keeps the old value). A chain `cs` or `feet.c` typo builds white. Strands of different lengths throw
  "Cannot read properties of undefined (reading 'getWorldPosition')"; an empty `strands` list throws on `.n`. The
  strand error comes after `acquireGeometry`, so that def keeps a cache ref of 1 and its geometry is never freed.
  The four starters are fine; T-210 factory creatures copy this template.
- fix: in `buildGeometrySet`, throw a clear error naming the def for an unknown colour key (parts, chain `c` and `cs`,
  feet) and for empty or uneven strands. Check before `acquireGeometry` takes the ref, or release it in a `catch`.
  Extend the template test to chain `c`, `cs` and `feet.c`.

### 4. minor: Lug P2 still puts the team colour on its tint ring
- where: `buildLantern.js:185-200` (`teamBand`), `creatures.js:152`.
- what: with 3 beads, P2 needs two separate beads, so the band is [0, 2] and covers the tint ring. Lug P2 shows its
  tint on the slot frame only (probe log 520 px against 1051 for P1). The case is tested and documented, and identity
  holds.
- fix: none needed for T-68. T-203 or the DDC owner can decide whether Lug's chain gets a fourth bead.

### 5. minor: the DDC conflicts are noted, but I found no handoff file
- where: `harness/evidence/T-68/measures.json` notes (Taper signature is the wick, `signatureCentrePx` null;
  `coloursOverChroma15` on all four starters); `try-2-measure.log:24` says "handoff raised".
- what: no handoff request is in `harness/evidence/T-68/` or `harness/`. If it was only in the builder's message, the
  next session cannot find it. The Taper signature gap empties the same-class signature rule of DDC 2.3 for class A
  until T-210 adds Glint.
- fix: the orchestrator writes the two DDC open questions to a handoff file (or confirms where they live).

## Check list of the T-68 row
| Check | Result |
|---|---|
| each starter builds | pass |
| `stats()` 16 calls or less, 6,000 triangles or less (also with cap and glow-up) | pass |
| face y within 0.15 of 1.15 | pass, now also against the built lights |
| dispose fires for every owned resource, none shared | pass |
| two Bonkles, reveal on one leaves the other at 0 | pass |
| uniqueness key | pass |
| kin tints: delta E and contrast | pass |
| `npm run build` | pass |
| `measures.json` with the 2.2 method | present; verifier re-run 0 of 74 fields differ |

## Verdict
0 blockers, 0 majors, 5 minors. Pass. Score 4.7 / 5.
