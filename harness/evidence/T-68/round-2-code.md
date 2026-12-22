# T-68 round 2: code review

Reviewer: code (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the working tree.
Scope: `src/hero/lantern/buildLantern.js`, `creatures.js`, `rules.js` (new), the `KIN` edit in `src/theme/tokens.js`,
the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`.
Inputs: TASKS.md T-68 row, DDC v2 sections 2.1, 2.2, 2.3, 3.1, 4.3, 6.7, 6.8, 7.9, swarm.md section 5,
swarm/gates.md section 3, round-1-code.md, report.md (try 1 and try 2). Repo `Kept` learnings: empty. No global
harness LEARNINGS file.

## What I ran
- `npx vitest run tests/versusHeroLayer.test.js tests/tokens.test.js`: 2 files, 30 tests, pass.
- `npx vitest run`: 23 files, 242 tests, pass.
- A scratch Node probe in the session scratchpad (no test file added):
  - `measureRig` with a stub renderer on each starter with a cap, glow-up on, `setVisible(false, true)`,
    `setFacing(-1)` and a caller rim width: every mesh under `root` (cap mesh included) has its old material,
    visibility and colour after the call.
  - a group whose parent is listed after it (grandchild first): builds, parent is right.
  - `teamBand` for 2 and 5 beads.
  - the face light core as rendered with the glow-up on: vertex colour `lightCore` x `glowUp.tint` (linear), luminance.
- I read `round-2-behaviour.md` after my own pass and do not repeat its findings.

## Round 1 code findings: status
| Round 1 finding | Status |
|---|---|
| 1 major: `measureRig` leaves the hull in the rim code colour | fixed. `renderRoles` keeps a material-to-colour map (`rules.js:208, 220, 244`) and restores the caller's render target (`:210, 239`, `:266, 295`). Stub test at `tests/versusHeroLayer.test.js:298` sets P2 and checks hull colour, materials, instance colours, visibility, reveal, parent, position and target. My probe adds the cap mesh and hidden rims: all restored. |
| 2 minor: mirroring on an inner node | fixed. `setFacing` (`buildLantern.js:531-536`) sets `nodes.mirror` and rebuilds the chain rest pose; the header (`:14-15`) states the DDC 3.1 difference. Tested (`mirrors the chain rest pose with setFacing`). |
| 3 minor: group order, silent unknown groups | fixed. Depth order with cycle and unknown-parent errors (`:163-176`), unknown part and chain groups throw with the def id (`:178-180, 206-207`), before the cache ref is taken. Tested. |
| 4 minor: glow-up tints under the 0.85 floor, glass skipped | mostly fixed. New tints (`creatures.js:74, 113, 162, 209`) have luminance 0.85 or more and the glass now takes the tint (`buildLantern.js:475`). See finding 1 for the rendered value. |
| 5 minor: rim width lines asserted nothing | fixed. `materials.hullWidth` is exposed and the test asserts 2/21 and 2/84 per rig, plus NaN ignored. |

## WP rules (swarm.md section 5)
| Rule | Result |
|---|---|
| Owned files only | pass. T-68 changes: `src/hero/lantern/` (3 new files), `src/theme/tokens.js` (KIN only, 15 added lines), `tests/versusHeroLayer.test.js`, `tests/tokens.test.js`, `harness/evidence/T-68/`. `towerWorld.js`, `fighterView.js`, `towerMaps.test.js` are T-67. `PROGRESS.md` is the orchestrator's (run id line). `src/hero/options/` is untouched. |
| Hot spots untouched | pass. `tokens.js` is a granted small shared edit; no existing token changed. |
| New parameters have defaults | pass. No existing signature changed; no game file imports `src/hero/lantern/` yet. |
| Lint zero for owned files | n/a. The repo has no linter. By hand: no unused imports or locals in the owned files. |
| Tests added | pass. 15 rig cases and 1 helper case in `versusHeroLayer.test.js`, 5 kin cases in `tokens.test.js`. |

## Findings

### 1. minor: the glow-up face core as rendered is 0.8498 for Fizz; the test checks the tint alone
- where: `tests/versusHeroLayer.test.js:210` (`relLumHex(def.glowUp.tint) >= RULES.faceCoreLum`);
  `src/hero/lantern/buildLantern.js:473` (`face.color = glowTint x level`); `creatures.js:209` (Fizz `#fff4c8`),
  `:113` (Bonkle `#fff6c0`).
- what: the face material colour multiplies the vertex colour. With the glow-up on at level 1, the face core is
  `lightCore x tint`, not the tint. Probe (linear multiply, relative luminance): Taper 0.863, Lug 0.862,
  Bonkle 0.851, Fizz 0.8498. Fizz is 0.0002 under the DDC 2.1 floor of 0.85, and Bonkle has no margin. The test
  passes because it reads the tint (Fizz tint alone is 0.906). A factory creature (T-210) with a warmer `lightCore`
  can pass the test and still draw a face core well under the floor.
- fix: in the template case, assert the luminance of every `face` part colour multiplied by the tint (linear) is
  0.85 or more; lift Fizz's tint a little (for example `#fff6cc`) or leave the value to T-211 and list it as
  deferred.

### 2. minor: `teamBand` gives an index past the end for a chain of fewer than 3 beads, and no test pins 3 to 5 beads
- where: `src/hero/lantern/buildLantern.js:185-186`; `tests/versusHeroLayer.test.js:215` checks the chain count only.
- what: DDC 6.7 allows chains of 3 to 5 beads. For 2 beads the default band is `[1, 2]` (P1) and `[0, 2]` (P2), so
  each team colours one bead and the C5 rule (P1 a run of two, P2 two separate beads) does not hold. No starter has
  this today, but nothing stops a factory def (T-210) from it.
- fix: in the template case, assert every strand has 3 to 5 offsets and all strands of a chain have the same
  length (this also covers round-2 behaviour finding 3 on uneven strands).

## Things checked and found correct
- `renderRoles` saves each mesh's material once and each shared material colour once; the zone pass hides only the
  rims that were visible and shows only those again. Flat role materials are disposed.
- `restChain` maps marker world positions back through the inverse of `root.matrixWorld`, so the rest pose is right
  whatever the parent transform is; the facing flip keeps y and z (tested).
- Group build order follows depth; the parent pivot offset (`:331-332`) is right for nested groups.
- `setPaint` touches shell toons only; chain toons keep `uPaintOn = 0`; cap geometry and tint parts carry paint 0.
- Every setter returns early after `dispose`; `applyVisible` keeps glow-up extras hidden until on and respects the
  last `setVisible` for caps and extras.
- Errors for a null def, unknown group, unknown parent and a cycle are thrown before `acquireGeometry` takes a ref,
  so a bad def leaks no cache entry.
- `measureRig` leaves the rim at the match width (2 px at 21 px per unit). The comment says so, and DDC 3.1 makes
  each renderer set the rim before each render, so this is by contract.

## Verdict
0 blockers, 0 majors, 2 minors. Pass.
