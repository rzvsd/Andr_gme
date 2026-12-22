# T-210 round 2: code review

Reviewer: code (swarm.md section 5, gates.md section 3). I did not build this WP. I edited no project file.

Inputs: the T-210 row and its handoff lines in harness/TASKS.md, round-1-code.md, try-2-fixer-notes.md,
try-2-originality-critic.md, the diff of the owned files against HEAD (c356933).

## My own runs
- Owned tests (playerRoster, versusHeroLayer, audioMusic, menuLayout): 4 files, 161 tests pass.
- Full suite `npx vitest run`: 23 files, 654 tests pass (round 1: 651; +3 cases).
- `npx vite build` into a scratch folder: passes (dist/ not touched).
- Privacy scan of harness/evidence/T-210 (user name, home paths, local IPs, AppData): no hit. vite.mjs uses
  host 127.0.0.1, port 5187, no watcher; browser.mjs starts it with stdio ignored, so no server log is saved.

## WP rules
- Owned files only: the T-210 diff is creatures.js, motion.js, voices.js, roster.js, synthAudio.js, buildLantern.js,
  tests/versusHeroLayer.test.js, tests/audioMusic.test.js. All in `owns`. GameOverScene.js and
  tests/menuLayout.test.js are T-214 changes in this wave. lanternCard.js is unchanged; the card cases pass with 8.
  tests/playerRoster.test.js is unchanged: its roster cases (8 ids, one earn rule each, one creature kindled per
  rule at its value and not before, bot pool) were written in T-207 for all 8 and now run against real defs.
- Hot spots: none touched.
- New parameters have defaults: `partGeometry(..., facets)` optional; `feet.legs ?? [0]`; `shared[cd.shape] ?? shared.bead`;
  `boost ?? 1`.
- Lint: the repo has no lint config or script. No unused import or variable in the changed lines.

## Round 1 minors: status
| Round 1 | Status now |
|---|---|
| m-1 dev page shows 4 (handoff) | still a handoff (not owned); listed as item 7 in try-2-fixer-notes.md |
| m-2 DDC text (handoff) | still a handoff; listed as items 1 to 5 in try-2-fixer-notes.md |
| m-3 template test misses `cs` and chain shape | fixed: tests/versusHeroLayer.test.js:403-410, `cs` keys also in the strong colour count (:441) |
| m-4 `cs` without `flat` | fixed by test: `cs` must go with `flat` (:404) |
| m-5 spark ticks meet | fixed: voices.js:38-44, bursts at +-0.55, inner ends 0.2 r apart; ticks of one burst fan out and do not cross |
| m-6 peak test name, no loudness guard | fixed: test renamed; every boost in 0.5 to 5 (audioMusic.test.js:211-224) |

## Correctness checks that hold
- `hullGeometry` (buildLantern.js:165-189): (c - b) x (a - b), the same order as three.js; zero faces skipped; one
  weight per face direction per corner. A zero sum stays zero after `normalizeNormals` (no NaN). Build time only.
- Facet colours (buildLantern.js:139-151): a run of equal normals is one face; for a cyl that is the sides in order,
  then the caps (they take `cs[0]`, `cs[1]`). Cones have no zero triangles in three 0.186, so runs are clean.
- motion.js: `s.spores` reset in `clearJoke` (:663); `fade = 1` for spores and ring; spores keep team colours
  (`applySmoke` :1250) and full light (:1243); `s.fired` reset in `reset` and on a new win (:897).
  Legs: one extent proxy per leg per step (:617-620, :738, :1073-1076); the drawn feet use one merged geometry per step.
- All five new shakes scale by `s.reduce ? 0.3 : 1`. wiggleDance changes no light with reduce.
- roster.js: ROSTER now comes from CREATURES only; RULES has secret, road, daily, variety; cards.js EARN has the same
  four rows. DAILY_HEROES is a fixed list, so past daily seeds keep their bot. pickBotCreature at rank 2 and up now
  draws from all 8, as DDC 7.6 says.
- Def consistency (script): no duplicate part id, every `g` names a group, every glow-up `extra` id exists.

## Findings
0 blockers, 0 majors, 4 minors.

### m-1 minor: the new tell mark test is over the 1 s per case budget
- Where: tests/versusHeroLayer.test.js:491-517 (case "tell marks keep their ink when small").
- What: 0.94 s alone and 1.59 s in the full run. The orchestrator rule is under 1 s per case. The grid step is 1/12
  of the line width and every grid point checks every line.
- Fix: use `const step = width / 6;` (4 times fewer points; the ratio to the plain ripple stays a ratio), or skip
  lines whose box (plus `half`) does not hold the point. Keep the 0.85 threshold and check it still holds.
- Note: older cases that loop over CREATURES doubled with 8 creatures ("draws every fighting pose" 4.5 s, "with reduce"
  3.3 s in the full run). Not new code; if the budget matters, split them per creature with `it.each(CREATURES)`.

### m-2 minor (HANDOFF): the dev page still shows only 4 creatures
- Where: src/hero/options/directions.js:505, src/hero/options/page.js:310 and :348 (not owned by T-210).
- What: same as round 1 m-1. The "IoU matrix of all 8" proof holds only on the copy that evidence vite.mjs patches.
- Fix: the three exact edits in try-2-fixer-notes.md item 7, plus a readout layout for 8 lanes.

### m-3 minor (HANDOFF): DDC and PRD text no longer match the defs
- Where: harness/DESIGN-DIRECTION-CHARACTERS.md 6.5, 6.6, 6.7, 7.5; harness/PRD.md (not owned).
- What: the display name of `dottle` is now "Lumbit" (creatures.js:298); Glint's knockout shape is "pops"; the
  template lacks `gem`, the new presets, `flat`, `cs`, `feet.legs`, chain `cut`; the landing presets changed.
- Fix: try-2-fixer-notes.md items 1 to 6. The rename "Dottle" to "Lumbit" is a name decision: the orchestrator
  should confirm it or take it to the owner.

### m-4 minor: the evidence folder holds 18 pictures
- Where: harness/evidence/T-210/*.png.
- What: the run rule is at most about 15 per WP, with no second copies. moments-large-lit.png,
  try-1-verify-moments-large-lit.png and try-2-verify-moments-large-lit.png, and dev-page.png with two verify copies,
  show the same views across tries.
- Fix: before the commit, keep the try 2 set and the final verify set; drop the superseded try-1 pictures.

## Out of scope for this review
- Originality, looks and the critic countersign: try-2-originality-critic.md was written by the fixer, not an
  independent critic. That is for the rubric reviewer and the verifier, not for code.
- src/config/progress.js:204 (pre-existing, not owned): `equipped.hero` is kept without `isUnlocked`. Listed as
  item 8 in try-2-fixer-notes.md.

## Verdict
Pass: yes (0 blockers, 0 majors). m-1 is a small fix in an owned test file. m-2 and m-3 are handoffs. m-4 is evidence
housekeeping.
