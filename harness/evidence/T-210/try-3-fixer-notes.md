# T-210 try 3: fixer notes (after review round 2)

## Blocker: a critic signs the four originality tables
The try 2 verify ran before the round 2 reviews. The independent sign-off now exists:
`round-2-rubric.md`, section "Originality countersign (DDC 6.6 and 6.9)". The rubric reviewer did not build this WP.
All four boxes are ticked: Tuft pass, Lumbit and the name pass, Poff pass (add the Shroomish row), Glint pass.
The Shroomish row is now in the code (below). I did not edit any review or earlier evidence file.

## Fixes (owned files only)
- Poff originality (rubric m-2), `creatures.js`: the Kirby row is replaced by a Shroomish row: no cap and no spotted
  top; lilac with violet sacs on the back, not tan and green; two light dots, no eyes or mouth.
- Tuft moss (rubric m-1), `creatures.js`: `lumpTop` is now `tint`, so two lumps carry the kin green. `moss` moves
  toward green at the same chroma: #e3e8cf (hue 117, C 13.0) to #d8ebd5 (hue 140, C 13.3). `deep` #d5dcc2 to
  #d0ddc5 (C 13.4). The strong-colour rule still passes (no own colour over 15). Rendered, the cushion is now a
  grey green (158, 173, 156) and not khaki.
- Lumbit tail beads (rubric m-3), `creatures.js`: the chain is `tint` without `light`. Only the tip glows, so the
  beads near the head no longer read as a third eye.
- Hit voices (behaviour minor), `synthAudio.js`, `creatures.js`, `tests/audioMusic.test.js`: Poff's hit is the new
  preset `pfft` (a short breathy puff: band noise 2.6 to 1.1 kHz and a low triangle). Lumbit keeps `squeak`. New case:
  "no two creatures share a hit sound". `pfft` is in `TEMPLATE.sounds`.
- Slow cases (code minor), `tests/versusHeroLayer.test.js`: "tell marks keep their ink" uses a grid of 1/8 of the
  line width and skips lines whose box does not hold the point: 0.11 s (was 0.94 s). The 0.85 threshold is kept.
  "draws every fighting pose" and "with reduce" are now one case per creature (`it.each(CREATURES)`): each case
  takes 0.4 s or less.

## Checks
- Owned test files (4): 176 tests pass.
- Full `npx vitest run`: 23 files, 669 tests pass.
- `node harness/evidence/T-210/check.mjs`: 0 failed.
- Build into a scratch folder: pass (chunk size warning only). `dist/` not touched. The repo has no lint script.
- Dev page with all 8 (served through vite.mjs, 127.0.0.1:5187): 8 lanes, 0 red readouts, highest idle IoU 0.667
  (Poff and Glint), no console errors. Tuft zone 26x38, face ratio 2.71; Lumbit zone 28x36, face ratio 2.28.
- Voice loudness, loudest 50 ms, all 24 presets: -20.5 to -18.6 dB (1.9 dB, inside 3 dB). `pfft` -19.7 dB.
- Renders at 21 and 60 px per unit judged in the scratchpad only (picture budget: no new picture here).
- The dev server is stopped.

## Handoffs (files T-210 does not own)
1. Docs (DDC 6.5, 6.6, 6.7, 7.5; PRD; TASKS T-210 title): try-2-fixer-notes.md items 1 to 6, plus: write
   "Lumbit (id dottle)" once in DDC 6.5; Poff rows in DDC 6.6: Shroomish in place of Kirby; Poff hit `pfft`; new
   preset `pfft` in the template list; Lumbit's tail beads are tint, not lit; Tuft colours moss #d8ebd5, deep #d0ddc5.
   If the orchestrator keeps the name Dottle, that is a question for the owner.
2. Dev page shows all 8 and readouts in 8 lanes: try-2-fixer-notes.md item 7 (src/hero/options/directions.js:505,
   page.js:310 and 348).
3. `normalizeProgress` keeps a worn hero that is not earned (src/config/progress.js:204): try-2-fixer-notes.md item 8.
4. Evidence pictures over the cap: before the commit, drop the superseded pictures (dev-page.png and
   moments-large-lit.png from try 1, try-1-verify-dev-page.png, try-1-verify-moments-large-lit.png).

## Deferred
- Knockout voices shared: Lumbit `buzz` = Bonkle, Poff `hiss` = Taper. A knockout plays the shared `kill` blow
  first and ends the round, so who fell is already clear. Record it in DDC 6.5 (handoff 1); not a code change.
