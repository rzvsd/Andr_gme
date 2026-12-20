# T-210 round 1: code review

Reviewer: code (swarm.md section 5, gates.md section 3). I did not build this WP. I edited no project file.

Inputs: the T-210 row and its handoff lines in harness/TASKS.md, DDC 1, 6.5 to 6.9, the diff of the owned files,
try-1-builder-notes.md, report.md, the evidence scripts.

## My own runs
- `node harness/evidence/T-210/check.mjs`: 0 failed (8 keys, 8 tell marks, joke shapes, presets, 8 shot sounds).
- `npx vitest run` (full suite): 23 files, 651 tests pass.
- Privacy scan of this folder (user name, home paths, local IPs): no hit. browser.mjs starts vite with stdio ignored, on 127.0.0.1.

## WP rules
- Owned files only: the T-210 diff touches creatures.js, motion.js, voices.js, roster.js, synthAudio.js,
  buildLantern.js, tests/versusHeroLayer.test.js, tests/audioMusic.test.js. All are in `owns`. GameOverScene.js and
  tests/menuLayout.test.js are T-214 files in this wave. lanternCard.js `ROOM` is not changed; the card tests pass with 8.
- Hot spots: none touched (no entry, state holder, navigation, build or manifest file).
- New parameters have defaults: `partGeometry(..., facets)` is optional; `feet.legs ?? [0]`; `shared[cd.shape] ?? shared.bead`;
  `boost ?? 1`. The four starters build as before, apart from the intended hull change.
- Lint: the repo has no linter config. No unused import or variable in the changed code.
- Tests added: tell mark ink at r 4 and r 10, hull rim to the side, 8 ids in the budget case, shared `cut` in the free
  case, landing never equals a shot. The roster, template, hit box, knockout, light and joke table cases already loop
  over CREATURES, so the four new creatures run through all of them.

## Handoff lines of the row
| Handoff | Result |
|---|---|
| rounds / rank rows in EARN and RULES | not needed: the four use secret, road, daily, variety; both tables have them |
| Fizz smoke ring (motion.js) | done as written: `close`, `r`, `long` 1.2, `thick`, `fade = 1` for a ring; ring test passes |
| spark mark ticks that do not cross | done; see m-5 for one touch point |
| voices: puff 3.6, loudness inside 3 dB, `thud`, `click` | done; measured spread 1.9 dB (-20.5 to -18.6 dB) in try-1-verify-measures.json |
| hull: each face direction one weight | done in `hullGeometry`; test checks the side normals of every hull |
| card ROOM | not needed; card cases pass with all 8 |

## Correctness checks that hold
- `hullGeometry` (buildLantern.js:165): face normal is (c - b) x (a - b), the same order as three.js; welded zero
  faces are skipped; build time only, so no per-tick allocation.
- Facet colours (buildLantern.js:143): three 0.186.1 drops the zero triangles at a cone apex, so a cut face is a run
  of equal normals and the colours cycle as meant.
- New channel `s.spores` is reset in `clearJoke`; `s.fired` is reset in `reset` and on a mode change; `leave` goes to
  0 with `s.smoke`, so the spores come home without a jump; `applySmoke` keeps team colours for spores.
- wiggleDance changes the light by 30 % at 1.25 Hz and not at all with reduceFlashing (DDC 1 rule 11).
- Shared `cut` is in `users` through `Object.values(shared)`, so it is counted and freed like bead and ring (test updated).

## Findings
0 blockers, 0 majors, 6 minors.

### m-1 minor (HANDOFF): the dev page shows only 4 creatures
- Where: src/hero/options/directions.js:505, src/hero/options/page.js:310 and :348 (not owned by T-210).
- What: the check "Dev page: no red readout; IoU matrix of all 8" holds only on a served copy that
  harness/evidence/T-210/vite.mjs patches. The real dev page still shows `CREATURES.slice(0, 4)`. The builder notes do
  not list this as a handoff request; only the vite.mjs comment says so.
- Fix (exact edits, from vite.mjs `EDITS`): directions.js `fighters: CREATURES.slice(0, 4) }` to `fighters: CREATURES }`;
  page.js `const laneW = W / 4;` to `const laneW = W / active().length;` and `const q = fighters[r * 4 + c];` to
  `const q = fighters.find((x) => x.di === r && x.slot === c);`. The verifier saw the readout text of 8 narrow lanes
  overlap, so the owner of src/hero/options/ should also check the readout layout. List it as a handoff in the WP notes.

### m-2 minor (HANDOFF): DDC text no longer matches the defs
- Where: harness/DESIGN-DIRECTION-CHARACTERS.md 6.5 (Glint row) and 6.7 (template enums); not owned.
- What: Glint's knockout is `shardPop`, shape "pops" (motion.js:337), not "tips over (falls over)": Taper (class A) has
  "falls over" (motion.js:231) and the joke table forbids a shape twice in one class. The template in 6.7 also lacks
  the new `gem` tell mark, the presets `thud`, `click`, `tap`, `squelch`, and the part options `flat`, `cs`,
  `feet.legs` and chain shape `cut`.
- Fix: update DDC 6.5 Glint knockout to "the shard pops off and sticks in the floor, the line blinks (pops)", and add
  the new enums and options to the 6.7 template and the preset list.

### m-3 minor: the template test does not check `cs` colour keys or the chain `shape`
- Where: tests/versusHeroLayer.test.js:399-403 and :434; buildLantern.js:261 and :486.
- What: `part.c` must be a hex, but a typo in `part.cs` gives `def.colors[undefined]`; `tmpC.set(undefined)` keeps the
  last colour with only a console warning. A typo in `cd.shape` silently falls back to the round bead. The "strong
  colours" rule (at most 1 over chroma 15) also skips the `cs` colours.
- Fix: in the template loop add `for (const c of part.cs ?? []) expect(def.colors[c], ...).toMatch(/^#[0-9a-f]{6}$/i);`
  and `for (const cd of def.chains) if (cd.shape) expect(["bead", "ring", "cut"]).toContain(cd.shape);`. Add the
  `cs` keys of body and signature parts to the `own` set at :434.

### m-4 minor: `cs` without `flat` would stripe a smooth part
- Where: buildLantern.js:148 and :261.
- What: face runs are found by equal normals. On a smooth (not flat) part every triangle has its own normals, so `cs`
  would give a new colour per triangle. No def does this today; the comment in creatures.js says `cs` goes with
  `flat`, but nothing enforces it.
- Fix: `const facets = part.flat ? part.cs?.map(...) : undefined;`, or assert in the template test that `cs` implies `flat`.

### m-5 minor: two spark ticks meet at one point
- Where: src/hero/lantern/voices.js:41-42.
- What: the left burst (at -0.5, side +1) and the right burst (at +0.5, side -1) both end at (x, y - 0.35 r). The comment
  says the lines keep clear of each other. The ink test passes (0.92), so the effect is small.
- Fix: end the outer ticks at `side * 0.45` (or start the bursts at +-0.55) and keep the ink test over 0.85.

### m-6 minor: the loudness rule has no unit test, and the peak test no longer describes the output
- Where: tests/audioMusic.test.js:190-211; src/audio/synthAudio.js:401-410.
- What: `boost` now also lifts tone layers, through a gain node after the source. The test "all with the same peak
  gain" reads the envelope peaks at the sources, before `lift`, so it passes while the output peaks now differ by
  preset (by design). The 3 dB loudness window lives only in the browser script (sounds-in-browser.js). A later
  preset edit can break it without a failing test.
- Fix: rename the test to "the layers of a preset add up to VOICE_PEAK before the boost", and add a cheap guard, for
  example that every `boost` lies in 0.5 to 5, or record the measured rms of try-1-verify-measures.json as a fixture
  table the test compares the preset list against. Optional: the same voice for two moments (Tuft shot and knockout
  are both `rustle`; Glint hit and knockout both `ring`) is allowed by DDC; mention it to the critic if it matters.

## Out of scope for this review
- The verifier's `fail` row "a critic signs the four originality tables" and the rubric majors on Tuft's look and the
  Dottle name are for the critic and the rubric loop, not for code. They are not counted here.

## Verdict
Pass: yes (0 blockers, 0 majors). Two minors are handoffs outside the owned files (m-1, m-2); m-3 to m-6 are small fixes
in owned files.
