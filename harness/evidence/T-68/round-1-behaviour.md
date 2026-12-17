# T-68 round 1: behaviour review

Reviewer: behaviour (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the working tree.
Scope: `src/hero/lantern/buildLantern.js`, `creatures.js`, `rules.js`, the `KIN` edit in `src/theme/tokens.js`,
the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`, and `harness/evidence/T-68/measures.json`.

## What I ran
- `npx vitest run`: 23 files, 227 tests, all pass.
- `npm run build`: pass (chunk size warning only, as before).
- A scratch Node probe (outside the repo, no test file added) on the failure paths of the rig: null def, unknown
  paint and cap ids, prototype keys (`toString`), NaN and out-of-range reveal, NaN rim, team 2, set calls while
  hidden, calls after dispose, 50 build and dispose cycles per starter, a mirror pair (paint, glow-up, face colour).
- A second probe: the centre of the built face meshes against the declared `def.face`.
- Read `measures.json` and the measure script.

## Regressions
None found. The new modules are not imported by any game file yet (`grep` for `hero/lantern` in `src/` finds only the
lantern folder). `KIN` is a new export; no existing token changed. The full suite and the build pass.
`harness/research/` does not exist in this checkout, so there are no audit actions to re-check; the regression check
is the full suite plus the build.

## Failure paths that hold
- Unknown, missing or prototype paint id: falls back to `default`. Unknown, missing or prototype cap id: `none`.
- `setReveal(NaN)` gives 0; `setReveal(5)` clamps to 1. `setTeam(2)` maps to P2.
- `dispose()` twice is a no-op. Geometry refs return to 0 after 50 build and dispose cycles for every starter, with a
  cap on each time. Rebuilding after the last release builds a fresh geometry set.
- Mirror pair: paint, glow-up tint, face colour and extras on one rig never reach the other.
- Shared resources (gradient, bead, ring) never fire `dispose`. Cached geometry fires only when the last rig goes.
- Defs are deep-frozen; the builder only reads them.
- Three 0.186 keeps programs per material, so `onBeforeCompile` runs for every rig material even with the shared
  `customProgramCacheKey`; per-rig paint and hull uniforms stay per rig.

## Findings

### 1. minor: a null def crashes the builder
- where: `src/hero/lantern/buildLantern.js:258` (`buildLantern`), with `getCreature` at `creatures.js:220` returning `null`.
- what: `buildLantern(getCreature("nope"))` throws `TypeError: Cannot read properties of null (reading 'groups')`.
  T-203 adds the dev query `?fighters=` and T-207 maps old ids; a typo or an old save id reaches this path.
- fix: in the caller (T-203) fall back to a starter or the legacy rig when `getCreature` returns null, or let
  `buildLantern` throw a clear error that names the id. Add the case to the T-203 tests.

### 2. minor: `setCap` and `setGlowUp` ignore the current visibility
- where: `buildLantern.js:471-491` (`setCap`, `setGlowUp`) against `setVisible` at `:456`.
- what: after `setVisible(false, false)`, `setCap("beanie")` adds a visible cap and `setGlowUp(true)` makes the extra
  face mesh visible (probe: visible meshes `["body-face-glow-extra"]`; `stats()` then counts 1 call). In the dark
  arena that shows a cap or a glow part of a hidden fighter until the next `setVisible` call.
- fix: keep the last `bodyOn` and `faceOn` in `state` and apply them in `setCap` and `setGlowUp` (or call
  `setVisible` with the stored values at their end).

### 3. minor: set calls after `dispose` allocate again
- where: `buildLantern.js:471` (`setCap`) and the other setters.
- what: `setCap("tophat")` after `dispose()` builds a new cap geometry that nothing frees (probe: cap anchor has 1
  child after dispose). Other setters write to disposed materials, which a later render would upload again.
- fix: return early from the setters when `state.disposed` is true.

### 4. minor: chain toon materials sit in the paint list
- where: `buildLantern.js:387-389` (chain material pushed into `toons`), `setPaint` at `:463`.
- what: `setPaint` sets `uPaintOn = 1` on the chain toons too. The shared bead and ring geometry have no `paint`
  attribute, so the shader reads the WebGL generic attribute value. It is 0 today because no `ShaderMaterial` in `src/`
  writes generic attribute values. If one does later (three only writes them for `ShaderMaterial`), the cord beads and
  the kin tint beads take the paint colour. DDC 6.8 says paints never recolour the kin tint.
- fix: keep chain toons in a separate list that `setReveal` uses and `setPaint` skips.

### 5. minor: the face height test checks the declared number, not the built rig
- where: `tests/versusHeroLayer.test.js` case "puts every face light within 0.15 u of the shared muzzle height".
- what: the case reads `def.face[1]`. It does not look at the parts with role `face`. Probe: Bonkle's built face
  meshes centre at y 0.968 (the filament legs at y 0.84 have role `face`), 0.18 from 1.15, while `def.face` says
  1.04. The legs sit inside the opaque glass, so the visible face is fine today, but a factory creature (T-210) can
  pass this test with a wrong `face` value.
- fix: also check that `def.face` lies inside the bounding box of the non-extra `face` parts, or measure the visible
  face pixels (the 2.2 pass already has the face mask).

### 6. minor: Taper's signature does not show at 40 px (doc conflict, documented by the builder)
- where: `creatures.js:43, 54-60` (flame group role `soft`, `wick` role `signature`); `measures.json` rows
  `taper.signatureCentrePx: null` and every pair's `signatureIoU: null`.
- what: DDC 2.1 and 6.1 name the tall flame as Taper's signature, and DDC 1 rule 6 says the signature breaks the
  outline by 8 px or more. The def makes the 0.1 u wick the signature, so the signature mask is empty at match size.
  The reason is real: the zone roles include `signature` (Fizz needs its head in the zone), and the flame in the
  zone would break Taper's 44 px zone cap. The effect: the same-class signature rule of DDC 2.3 is empty for class A,
  which matters when Glint (class A) arrives in T-210, and code that expects `signatureCentre` as an array gets null.
- fix: the orchestrator logs the conflict as a DDC open question. A small code option: a group flag such as
  `zone: false` so the flame can keep role `signature` for 2.3 and rule 6 but stay out of the zone mask.

### 7. minor: `setRimPx` accepts NaN
- where: `buildLantern.js:493`.
- what: `setRimPx(NaN, 21)` writes NaN into the hull uniform, so the rim disappears or draws garbage for that frame.
  The guard covers `unitPx` 0 only.
- fix: ignore a non-finite `px` (keep the last value).

### 8. minor (note): team band beads replace the kin tint bead for some starters
- where: `buildLantern.js:435` (band indexes) with `creatures.js:103` (Bonkle `cs`) and `:150` (Lug `cs`).
- what: Lug's tint ring is bead 2, which both bands overwrite, so Lug never shows its tint on the trailing part in a
  match. Bonkle's tint plug (bead 3) is overwritten on P2 only. DDC 2.1 puts the kin tint on the trailing beads. The
  glass still carries the tint, so identity holds.
- fix: none needed for T-68; T-203 (team rim and band) should pick band indexes that skip `tint` beads, or the DDC
  should say the band wins.

### 9. minor (note): `measureRig` leaves the render target at null
- where: `src/hero/lantern/rules.js:290, 235`.
- what: it calls `setRenderTarget(null)` instead of restoring the caller's target. Dev page only today.
- fix: save `renderer.getRenderTarget()` at the start and restore it at the end.

## Check list of the T-68 row
| Check | Result |
|---|---|
| each starter builds | pass |
| `stats()` 16 calls or less, 6,000 triangles or less (also with cap and glow-up) | pass (7 to 10 calls, 1,876 to 4,224 triangles) |
| face y within 0.15 of 1.15 | pass on declared data (finding 5) |
| dispose fires for every owned resource, none shared | pass |
| two Bonkles, reveal on one leaves the other at 0 | pass |
| uniqueness key | pass |
| kin tints: delta E and contrast | pass |
| `npm run build` | pass |
| `measures.json` with the 2.2 method | present; run IoU left to T-202 as noted |

## Verdict
0 blockers, 0 majors, 9 minors. Pass. Score 4.6 / 5.
