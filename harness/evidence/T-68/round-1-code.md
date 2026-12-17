# T-68 round 1: code review

Reviewer: code (did not build T-68). Date: 2026-12-17. Branch claude/festive-wiles-c20464, HEAD 0d101ed plus the working tree.
Scope: `src/hero/lantern/buildLantern.js`, `src/hero/lantern/creatures.js`, `src/hero/lantern/rules.js` (new),
the `KIN` edit in `src/theme/tokens.js`, the new cases in `tests/versusHeroLayer.test.js` and `tests/tokens.test.js`.
Inputs: TASKS.md T-68 row, DDC v2 sections 2.1, 2.2, 2.3, 3.1, 4.3, 6.7, 6.8, 7.3, 7.9, 8.1, swarm.md section 5,
swarm/gates.md section 3. Repo `Kept` learnings: empty. No global harness LEARNINGS file.

## What I ran
- `npx vitest run tests/versusHeroLayer.test.js tests/tokens.test.js`: 2 files, 24 tests, pass.
- Scratch Node probes outside the repo (no test file added):
  - paint rules over `PAINTS` (with default `#f4f1e2`): min delta E between paints 6.81, all 20 or more from accent,
    P1 and P2. Pass.
  - glow-up tint luminance per starter (below).
  - `measureRig` with a stub renderer (no WebGL; render and read-back are no-ops) on a P2 rig of each starter, to
    check what the call leaves behind (finding 1).

## WP rules (swarm.md section 5)
| Rule | Result |
|---|---|
| Owned files only | pass. T-68 files are the three new lantern files, `tokens.js` (KIN only, 15 added lines), the two test files and `harness/evidence/T-68/`. The other changed files (`towerWorld.js`, `fighterView.js`, `towerMaps.test.js`) belong to T-67. `PROGRESS.md` is the orchestrator's. |
| Hot spots untouched | pass. `tokens.js` is a theme file, but the T-68 row grants it as a small shared edit; the edit only adds `KIN`. No existing token changed. |
| New parameters have defaults | pass. No existing signature changed. The new modules are not imported by game code yet. |
| Lint zero for owned files | n/a. The repo has no linter (no eslint config, no lint script). By hand: no unused imports or variables in the owned files. |
| Tests added | pass. 8 rig cases and 1 helper case in `versusHeroLayer.test.js`, 5 kin cases in `tokens.test.js`. |

## Findings

### 1. major: `measureRig` leaves the team rim in the rim code colour (red) on 3 of 4 starters
- where: `src/hero/lantern/rules.js:216` (save) and `:236-240` (restore) in `renderRoles`, called from `measureRig` at `:291`.
- what: a rig has one hull material, shared by every hull mesh (`buildLantern.js:279, 307`). Taper (body and ring),
  Lug (body and door) and Fizz (body and head) have 2 hull meshes. `renderRoles` saves `o.material.color.clone()`
  once per mesh. The first save stores the team colour and then overwrites it with the rim code. The second save
  clones the rim code. The restore loop runs in the same order, so the last write is the rim code.
  Probe (stub renderer, `setTeam(1)` first): Taper, Lug and Fizz hull colour `4897ed` before, `ed0000` after.
  Bonkle (1 hull mesh) keeps `4897ed`. The function comment at `:255-256` promises that the rig is put back.
  `measures.json` is not affected (the colour pass runs first, and `measure-in-browser.js` disposes each rig after
  the call). But the dev page readout (DDC 6.7) and the T-203 reveal readout with `?fighters=taper,bonkle` call this
  method on live rigs: after one measure a P2 Taper, Lug or Fizz draws a red rim, which reads as P1.
- fix: save each material once, for example a `Map` from material to its colour (skip a material already in the map),
  or restore in reverse order. Add a case in `tests/versusHeroLayer.test.js` with a stub renderer, as in the probe:
  after `measureRig`, every mesh has its old material, the hull colour, `instanceColor` and `visible` are unchanged,
  and `rig.state.reveal` is restored.

### 2. minor: mirroring sits on an inner node, while DDC 3.1 says `root` mirrors with `scale.x = facing`
- where: `src/hero/lantern/buildLantern.js:11-13, 262-273` (`nodes.mirror`), chains added to `root` at `:406`.
- what: the contract line reads "root ... mirrored with scale.x = facing". The rig mirrors through
  `rig.nodes.mirror`, and the chains hang off `root` with instance matrices in root space, so `nodes.mirror.scale.x
  = -1` alone leaves the trailing part on the wrong side until motion rewrites the chain matrices. A T-203 or T-208
  builder who follows the DDC text sets `root.scale.x` (which works, but then `nodes.mirror` is dead); one who reads
  the code sets `nodes.mirror` and gets a wrong chain until T-202 motion runs.
- fix: pick one and say it in one place: either a `setFacing(f)` on the rig (sets `nodes.mirror` and flips the chain
  rest matrices), or a comment at the top of the file that names `root.scale.x` as the facing switch and drop
  `nodes.mirror`. Raise a DDC 3.1 note through the orchestrator if the node stays.

### 3. minor: group order handles one parent level only; a part in an unknown group is dropped without a word
- where: `src/hero/lantern/buildLantern.js:160-163` (`groupDefsOf` sorts by "has a parent"), `:177-178` (parts are
  collected per known group), `:293` (`groups[gd.parent]`).
- what: the template (DDC 6.7) allows `parent?: str` on any group. A grandchild listed before its parent throws
  (`groups[gd.parent]` is undefined). A part whose `g` has a typo is not built at all, and no test sees it; a chain
  with an unknown `group` throws a bare TypeError. Factory WPs (T-210) copy this template.
- fix: order groups by depth (walk `parent` up), throw a clear error that names the def and the group for an unknown
  `parent`, part `g` or chain `group`. In the template case of `versusHeroLayer.test.js`, check that every part `g`,
  chain `group` and group `parent` names a group of the def.

### 4. minor: glow-up tints pull the face core under the 0.85 luminance floor, and skip the glass
- where: `src/hero/lantern/creatures.js:74` (Taper `#ffd9a0`), `:160` (Lug `#ffe2d6`); `buildLantern.js:416-420, 489`.
- what: DDC 2.1 keeps the face light core at relative luminance 0.85 or more. With the glow-up on, `applyFace`
  multiplies the face colour by the tint: Taper's tint has luminance 0.734, Lug's 0.805 (probe), so at level 1 and
  in the dark (0.6 x) the face core is under the floor. Bonkle (0.910) and Fizz (0.901) are fine. DDC 7.9 also puts
  the tint "on the face and glass"; the glass materials (`glassMats`) and the kin-tint parts do not take it. Only
  Bonkle's tint is given in the DDC; the other three were picked in this WP.
- fix: pick Taper and Lug tints with luminance 0.85 or more (or apply the tint as a hue shift that keeps luminance),
  or leave both points to T-211 and list them as deferred in the T-68 handoff.

### 5. minor: the rim width lines in the mirror-pair test assert nothing
- where: `tests/versusHeroLayer.test.js:195-197`.
- what: the case calls `b.setRimPx(2, 84)` and `a.setRimPx(2, 21)` and then repeats the material identity check.
  The per-rig rim uniform (DDC 3.1, E-06) is never read, so a shared or global uniform would still pass.
- fix: expose the hull width (for example `rig.materials.hullWidth` or a value in `rig.state`) and assert
  `a` = 2 / 21 and `b` = 2 / 84 after both calls.

## Behaviour review overlap
I read `round-1-behaviour.md` after my own pass. Its findings 2 (set calls ignore the last visibility), 3 (set calls
after dispose), 5 (face height test reads the declared number), 7 (`setRimPx` NaN) and 9 (`measureRig` resets the
render target to null) match what I see in the code. I do not repeat them here. Finding 1 above is new: the behaviour
review did not run `measureRig`.

## Things checked and found correct
- Geometry cache: keyed by the frozen def, refcounted, `dispose` is idempotent, a single-piece bucket is kept (not
  disposed by `merge`), intermediate hull pieces are freed. Shared gradient, bead and ring carry `userData.shared`.
- Per-rig materials: body, face, hull, glass, own-group and chain materials are made per rig and listed in `owned`.
  `onBeforeCompile` runs per material (three 0.186 keeps a program map per material), so paint and hull uniforms
  stay per rig despite the shared `customProgramCacheKey`.
- Shader patches: paint mix runs before the emissive patch, so the body lift follows the painted colour. The measured
  body luminance (0.4375 for `#f4f1e2` at lift 0.5) matches emissive = 0.5 x linear diffuse.
- `measureRig` reads a linear 8-bit target with no tone mapping, so `relLum` on the read-back is correct. Role codes
  (36 per step, 7 codes) round back without overlap.
- `deltaE2000`: hue mean and hue difference branches match the standard formula; the test pins the T-66 minimum 12.3.
- Starters: face y within 0.15 of 1.15 on the declared `face`; uniqueness keys A/top/drift, B/top/boing, C/top/slab,
  D/top/snap; enums, sounds, earn kinds (Taper road 40, Bonkle and Lug free, Fizz firstWin) match DDC 6.7 and 7.5.

## Verdict
0 blockers, 1 major, 4 minors. Not a pass: finding 1 must be fixed.
