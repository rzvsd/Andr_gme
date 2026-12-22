# T-210 round 4: code review

Reviewer: code (swarm.md section 5, gates.md section 3). I did not build this WP. I edited no project file.

Inputs: the T-210 row and its handoff lines in harness/TASKS.md, round-3-code.md, try-4-fixer-notes.md,
round-4-rubric.md, the diff of the owned files against HEAD (c356933).

## My own runs
- Full suite `npx vitest run`: 23 files, 685 tests pass (round 3: 669).
- Owned tests (playerRoster, versusHeroLayer, audioMusic, menuLayout): 4 files, 192 tests pass.
- `node harness/evidence/T-210/check.mjs`: 0 failed (8 keys, 8 tell marks, 8 shot sounds, every preset has a sound).
- Build: I did not run a new one. try-4-verify-build-2.log shows a pass into a scratch folder (chunk warning only).
- The repo has no lint config or script. No unused import or variable in the changed lines (`getCreature` in
  audioMusic.test.js is used).
- Privacy scan of harness/evidence/T-210 for the user name, home folder paths, temp folder paths and local IPs:
  no hit in any log, script or picture name. The only text hits are review files that name the words of the scan.
  try-3-verify-build.log now shows `<scratch>/` (63 lines). Round 3 M-1 is fixed.

## WP rules
- Owned files only: the T-210 changes are creatures.js, motion.js, voices.js, roster.js, synthAudio.js,
  buildLantern.js, tests/versusHeroLayer.test.js, tests/audioMusic.test.js. All in `owns`. GameOverScene.js and
  tests/menuLayout.test.js are T-214 changes in this wave. lanternCard.js, cards.js and tests/playerRoster.test.js
  are unchanged. Nothing under android/, dist/ or node_modules/ changed in git.
- Hot spots: none touched.
- New parameters have defaults: `boost ?? 1` in `voice()`, plus the round 3 list (facets, `feet.legs ?? [0]`, shape
  fallback).
- Tests added in try 4: landing never equals any creature's hit; no two creatures share a knockout voice; the two
  slow creature loops of round 3 m-4 are now `it.each(CREATURES)`.

## Try 4 changes checked
- `voice()` (synthAudio.js:401-413): every layer now goes through one gain node, `boost ?? 1`. Tone layers did not
  have one before; the peak sum test still counts only envelope gains, and a new check keeps every boost in 0.5 to 5.
- New presets `bloop`, `donk`, `wilt`, `wheeze`: layer parts add to 1 (0.6 + 0.4, 0.5 + 0.3 + 0.2, 0.7 + 0.3,
  0.7 + 0.3); boosts 0.74 to 4.4 sit in the tested range; all four are in `TEMPLATE.sounds` (creatures.js:435).
- Sound table: shot, hit, land and ko are each unique across the 8 creatures; no landing equals a shot or a hit.
- Tuft `lumpTop2: tint`: data only; the strong-colour case passes.

## Findings
0 blockers, 0 majors, 4 minors.

### m-1 minor: two more creature loops take over 1 s per case
- Where: tests/versusHeroLayer.test.js:1437 ("never flashes a light more than 3 times in a second") and :1505
  ("plays the idle quirk in the menu only ...").
- What: both loop over all 8 creatures inside one case. Alone they take 1.56 s and 1.04 s; in the owned run 1.34 s
  and 1.24 s. The run rule is under 1 s per case. Not new cases; they grew with the four new creatures.
- Fix: the same edit try 4 made for round 3 m-4: `it.each(CREATURES)("... $id ...", (def) => ...)`. Keep the one
  `rises` self-check of the flash case outside the loop (its own `it`).

### m-2 minor: Fizz's knockout voice is Taper's shot (pre-existing)
- Where: src/hero/lantern/creatures.js:207 (`ko: "puff"`), :73 (`shot: "puff"`).
- What: in a Taper and Fizz match, the voice when Fizz falls is the sound of a Taper shot. It came from T-206, not
  this WP. The new tests check each moment column alone, so they do not see a ko that equals another creature's
  shot. A creature's ko that equals its own shot or hit (Bonkle, Tuft, Glint) is fine: it is still its own voice.
- Fix: optional. Give Fizz its own ko preset, and add to audioMusic.test.js: no ko equals another creature's shot.

### m-3 minor: evidence pictures over the budget (22 PNG files, budget about 15)
- Where: harness/evidence/T-210/*.png.
- What: try 4 added try-4-verify-dev-page.png and try-4-verify-moments-large-lit.png, the same views as the
  try-1, try-2 and try-3 verify copies, dev-page.png and moments-large-lit.png.
- Fix: before the commit, keep the try-4 verify pair and the try 2 picks; drop dev-page.png, moments-large-lit.png
  and the try-1, try-2 and try-3 verify-dev-page and verify-moments-large-lit files (8 files, leaves 14).
  Also drop try-4-verify-build.log: it is a failed run caused by an empty outDir, and try-4-verify-build-2.log
  replaces it.

### m-4 minor (HANDOFF): dev page with 8 creatures, docs and progress.js
- Where: src/hero/options/directions.js:505, src/hero/options/page.js:310 and :348; DDC 6.5, 6.6, 6.7, 7.5,
  harness/PRD.md, TASKS T-210 title; src/config/progress.js:204. None owned by T-210.
- What: unchanged since round 3 (m-2, m-3 and the out-of-scope note there).
- Fix: try-4-fixer-notes.md handoffs 1 to 3 as written.

## Verdict
Pass: yes. No blocker, no major. The code is correct and inside the WP rules, the round 3 privacy major is fixed,
and the folder scan is clean. m-1 and m-3 are quick housekeeping; m-2 is pre-existing; m-4 are handoffs.
