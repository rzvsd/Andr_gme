# T-210 round 3: code review

Reviewer: code (swarm.md section 5, gates.md section 3). I did not build this WP. I edited no project file.

Inputs: the T-210 row and its handoff lines in harness/TASKS.md, round-2-code.md, try-3-fixer-notes.md,
round-3-rubric.md, the diff of the owned files against HEAD (c356933).

## My own runs
- Owned tests (playerRoster, versusHeroLayer, audioMusic, menuLayout): 4 files, 176 tests pass.
- Full suite `npx vitest run`: 23 files, 669 tests pass (round 2: 654).
- `npx vite build` into a scratch folder outside the repo: passes (chunk size warning only). dist/ not touched.
- The repo has no lint config or script, and no eslint, biome or oxlint in node_modules/.bin. No unused import or
  variable in the changed lines.
- Privacy scan of harness/evidence/T-210 for the user name, home paths, AppData and local IPs: one file hits (M-1).

## WP rules
- Owned files only: the T-210 changes are creatures.js, motion.js, voices.js, roster.js, synthAudio.js,
  buildLantern.js, tests/versusHeroLayer.test.js, tests/audioMusic.test.js. All in `owns`. GameOverScene.js and
  tests/menuLayout.test.js are T-214 changes in this wave. lanternCard.js, cards.js, src/hero/options/ and
  tests/playerRoster.test.js are unchanged.
- Hot spots: none touched.
- New parameters have defaults: `partGeometry(..., facets)` optional, `feet.legs ?? [0]`, `shared[cd.shape] ?? shared.bead`,
  `boost ?? 1`.
- Tests added: template checks for `flat`, `cs` and chain shapes; tell marks at r 4 and r 10; hull rim at the sides;
  cut bead dispose count; landing and hit sounds unique; boosts in range. Roster cases for 8 entries and "one rule
  kindles exactly that creature" are in tests/playerRoster.test.js:102-151 (written in T-207, now run on real defs).

## Handoff lines of the T-210 row: status
| Handoff | Status |
|---|---|
| `rounds` or `rank` earn needs EARN and RULES rows | not needed: the four use secret, road, daily, variety; both tables have them |
| Fizz smoke ring in `stepBeads` | done as written: motion.js ring branch (`close`, `1.2 * tan`, `thick * close`, `fade = 1`) |
| spark ticks, drawn area at r 4 and r 10, dot, leaf, drop in TELL_MARKS | done: voices.js spark, leaf, dot, drop, gem; test "tell marks keep their ink when small" |
| `puff` boost 3.6, `thud` and `click`, voices inside 3 dB | done: synthAudio.js; Lug land `thud`, Fizz land `click`; browser loudness 1.9 dB spread (try-3-fixer-notes.md) |
| hull: one weight per face direction | done: buildLantern.js `hullGeometry`; test "grows the team rim of every hull to the side" |
| card ROOM | not needed: the card cases in tests/menuLayout.test.js pass for all 8 with ROOM unchanged |

## Try 3 changes checked
- Poff hit `pfft`: a new preset in VOICES and in `TEMPLATE.sounds`; layer parts 0.7 + 0.3 = 1; boosts 4 and 1.8 sit in
  the tested range. New case "no two creatures share a hit sound" passes.
- Tuft colours and `lumpTop: tint`, Lumbit chain `tint` without `light`: data only; the strong colour and template
  cases pass.
- Test speed: "tell marks keep their ink" now 0.11 s. The two pose cases are `it.each(CREATURES)`, each 0.4 s or less.

## Correctness checks that hold
- Facet colours (buildLantern.js:139-151): after `toNonIndexed` and `computeVertexNormals`, a run of equal normals is
  one face. Cylinder sides come quad by quad, then the top cap, then the bottom cap; three.js skips the zero
  triangles of a cone, so runs are clean. The paint flag follows the facet colour, which the paint case checks.
- `hullGeometry`: (c - b) x (a - b), same order as three.js; zero faces (welded poles) skipped; one weight per face
  direction per corner; no NaN for a zero sum. Build time only.
- motion.js: `s.spores` reset in `clearJoke`; spores keep team colours (applySmoke) and full chain light; `s.fired`
  reset in `reset` and on a new win; legs give one extent proxy per leg per step. New shakes scale by
  `s.reduce ? 0.3 : 1`; `wiggleDance` changes no light with reduce. Joke shape rule passes ("pops" once per table).
- roster.js: ROSTER now comes from CREATURES only, all `ready: true`; progress.js and cards.js read `ready` and
  still work.

## Findings
0 blockers, 1 major, 4 minors.

### M-1 major: the try 3 build log holds the Windows user name and a home folder path
- Where: harness/evidence/T-210/try-3-verify-build.log lines 6 to 68.
- What: the verifier ran the build with an absolute `--outDir` in the session scratchpad, and vite printed every
  output file with that path. The path starts at the home folder and holds the Windows user name. The run rule says
  never write either in an evidence file; the repo is public. The secrets and personal-data check of gates.md
  section 5 fails on this WP's diff until it is fixed. The rubric reviewer found the same (round-3-rubric.md M-1).
  try-1-verify-build.log and try-2-verify-build.log have no hit.
- Fix: in this WP's folder only, replace the out folder prefix in that log with `<scratch>/` (or keep only the
  summary lines: "built in ...", the chunk warning, the exit code). Scan the folder again for the user name,
  `Users/` and `AppData`. For the next verify, run the build with a relative `--outDir` and save only the summary.

### m-1 minor: the evidence folder holds 20 pictures
- Where: harness/evidence/T-210/*.png.
- What: round 2 m-4 is still open and the count grew from 18 to 20. The run rule is at most about 15 per WP with no
  second copies. dev-page.png, try-1-verify-dev-page.png, try-2-verify-dev-page.png and try-3-verify-dev-page.png
  show the same view; so do moments-large-lit.png and the three try-n-verify-moments-large-lit.png files.
- Fix: before the commit, keep the latest verify set (try-3-verify-*) and the try 2 picks; drop the superseded
  try-1 and try-2 verify copies and the first dev-page.png and moments-large-lit.png (try-3-fixer-notes.md handoff 4).

### m-2 minor (HANDOFF): the dev page still shows only 4 creatures
- Where: src/hero/options/directions.js:505, src/hero/options/page.js:310 and :348 (not owned by T-210).
- What: unchanged since round 1. The "IoU matrix of all 8" proof holds only on the copy that evidence vite.mjs patches.
- Fix: try-2-fixer-notes.md item 7, plus a readout layout for 8 lanes (round-3-rubric.md m-3).

### m-3 minor (HANDOFF): DDC, PRD and TASKS text no longer match the defs
- Where: harness/DESIGN-DIRECTION-CHARACTERS.md 6.5, 6.6, 6.7, 7.5; harness/PRD.md; harness/TASKS.md T-210 title.
- What: Lumbit (id dottle), Shroomish row for Poff, Poff hit `pfft`, new presets and `gem`, `flat`, `cs`,
  `feet.legs`, chain `cut`, new Tuft colours.
- Fix: try-3-fixer-notes.md handoff 1 as written. The rename is a name decision for the orchestrator or the owner.

### m-4 minor: two older cases that loop over every creature pass 1 s in the full run
- Where: tests/versusHeroLayer.test.js:707 ("dims the own face in the dark ...", 1.50 s) and :900 ("shows the eight
  moments ...", 1.15 s). Not new cases; they doubled with 8 creatures.
- What: in the parallel full run they take over the 1 s per case budget. Alone, the file runs them in 0.46 s and
  0.45 s, so this is load, not a slow algorithm.
- Fix: optional. Split the creature loop of each with `it.each(CREATURES)`, as try 3 did for the pose cases.

## Out of scope for this review
- Looks and originality: round-3-rubric.md.
- src/config/progress.js:204 (pre-existing, not owned): `equipped.hero` kept without `isUnlocked`
  (try-2-fixer-notes.md item 8).

## Verdict
Pass: no. The code is correct and inside the WP rules, but M-1 fails the personal-data check. The fix is one text
edit in this WP's evidence folder. m-1 is evidence housekeeping, m-2 and m-3 are handoffs, m-4 is optional.
