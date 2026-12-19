## Try 1
harness:verifier · 2026-12-19 18:44 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md;  M "project overview/BUGS.md";  M src/config/progress.js;  M src/theme/playerRoster.js;  M src/tower/fighterView.js;  M src/tower/towerWorld.js;  M tests/playerRoster.test.js;  M tests/progress.test.js;  M tests/towerMaps.test.js;  M tests/versusHeroLayer.test.js; ?? harness/evidence/T-202/; ?? harness/evidence/T-207/; ?? harness/evidence/T-69/; ?? src/hero/lantern/motion.js; ?? src/hero/lantern/rigState.js; ?? src/hero/roster.js

T-202 owns only `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` and `tests/versusHeroLayer.test.js`. The other changed files belong to other WPs. No earlier files were overwritten.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test`, then the file alone with the verbose reporter | pass | `try-1-verify-test.log`: 23 files, 310 passed, exit 0. `try-1-verify-test-file.log`: 36 passed |
| Motion never writes to a frozen state; `step` and `rigStateOf` return the same object each call | repo test, plus own random fight with frozen fighter and frozen state (40 seeds, lit and dark, reduce on and off) | pass | `try-1-verify-probe.log`: "frozen state ok, same objects :: true" for all 4 |
| Squash limits per personality | repo test, plus the same random fight | pass | `try-1-verify-probe.log`: 0.750 to 1.250 over all 4 |
| Knockout travel 6 px or less | repo test, plus the same random fight | pass | `try-1-verify-probe.log`: largest 4.51 px (taper) |
| No light term changes over 50 % more than 3 times per second, reduce off | repo test, random fight, hits every 11 to 30 ticks | pass | `try-1-verify-probe.log` and `try-1-verify-tint.log`: worst 3 per 60 ticks |
| No light term changes over 50 % more than 3 times per second, reduce on | own script, all colour channels, hits every 11 to 30 ticks | fail | `try-1-verify-tint.log`: expected 3 or less per second / saw 4 (hits every 15 or 18 ticks) and 6 (every 11), in the `tint` term and in the team channel of the body light, all 4 creatures |
| With `reduce: true` no white flag | repo test, plus the random fight | pass | `try-1-verify-probe.log`: reduce 0 white ticks, normal 5304 |
| With `reduce: true` the shot flare rises by a fixed step per tick to 1.3 x | repo test, plus own ramp log, lit and dark | pass | `try-1-verify-probe.log`: lit 1.000 1.050 1.100 1.150 1.200 1.250 1.300 |
| At most 2 creatures per joke shape | repo test, plus own count | pass | `try-1-verify-probe.log`: every win and knockout shape is used once |
| `npm run build` | `npm run build` | pass | `try-1-verify-build.log`: built in 2.69s, exit 0 |

Notes on the fail
- The white flash has a gap (`WHITE_GAP`, 20 ticks). The reduce tint has none, so each hit starts it again.
- The repo test misses it: `lightLog` reads only the green channel of the body (`emissive.g`) and records the tint but does not count its rises. The default team tint is mostly red.
- Reach in the game today: a fighter has 3 hp and cannot be hit while it is knocked out. So from reading `towerWorld.js`, 4 hits in one second cannot happen now. Two hits 15 ticks apart can. That is faster than the 0.8 Hz limit of DDC 4.4 for reduceFlashing.

Other things seen (not in the check line)
- The probe has 8 FAIL rows on two stricter DDC 4.4 lines (0.8 Hz, no jump in light). They mix the tint above with the two cases below, and the probe hits are denser than the game.
- Bonkle with reduce: the face light jumps in one tick from 0.76 to 1.25 when the match win ends (`try-1-verify-reduce.log`). Also 0.61 to 1.30 when a knockout cuts the win.
- Respawn with reduce: the face light goes from 0.65 or 0.70 to 1.00 in one tick (same log).
- Taper is drawn with a jump stretch of 1.135. DDC 4.1 says 1.20. The builder notes say the hit box limit cuts it.
- `step` still makes about 50 to 160 bytes of temporary numbers per call (`try-1-verify-alloc.log`). The builder notes say so too.

## Try 2
harness:verifier · 2026-12-19 19:42 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md;  M "project overview/BUGS.md";  M src/config/progress.js;  M src/theme/playerRoster.js;  M src/tower/fighterView.js;  M src/tower/towerWorld.js;  M tests/playerRoster.test.js;  M tests/progress.test.js;  M tests/towerMaps.test.js;  M tests/versusHeroLayer.test.js; ?? harness/evidence/T-202/; ?? harness/evidence/T-207/; ?? harness/evidence/T-69/; ?? src/hero/lantern/motion.js; ?? src/hero/lantern/rigState.js; ?? src/hero/roster.js

T-202 owns only `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` and `tests/versusHeroLayer.test.js`. The other changed files belong to other WPs. No earlier files were overwritten.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test`, then the file alone with the verbose reporter | pass | `try-2-test.log`: 23 files passed, 328 passed, exit 0. `try-2-test-file.log`: 43 passed |
| Motion never writes to a frozen state; `step` and `rigStateOf` return the same object each call | repo test, plus own random fight with frozen fighter and frozen state | pass | `try-2-verify-probe.log`: "frozen state ok, same objects :: true" for all 4 |
| Squash limits per personality | repo test, plus the same random fight | pass | `try-2-verify-probe.log`: 0.750 to 1.250 over all 4 |
| Knockout travel 6 px or less | repo test, plus the same random fight | pass | `try-2-verify-probe.log`: largest 4.51 px (taper) |
| No light term changes over 50 % more than 3 times per second, reduce off and on | repo test; hits every 11 to 30 ticks; own random fight with face, body r g b, glass and tint, both teams, lit and dark | pass | `try-2-verify-fuzz.log`: "fuzz: 0 failed", worst 3 with reduce off, 2 with reduce on. `try-2-verify-tint.log`: 0 rows over 3 (try 1 had 4 and 6) |
| With `reduce: true` no white flag | repo test, plus the random fight | pass | `try-2-verify-probe.log`: reduce 0 white ticks, normal 5304 |
| With `reduce: true` the shot flare rises by a fixed step per tick to 1.3 x | repo test, plus own ramp log, lit and dark | pass | `try-2-verify-probe.log`: lit 1.000 1.050 1.100 1.150 1.200 1.250 1.300 |
| At most 2 creatures per joke shape | repo test, plus own count | pass | `try-2-verify-probe.log`: every win and knockout shape is used once |
| `npm run build` | `npm run build` | pass | `try-2-build.log`: built in 4.21s, exit 0 |

The try 1 fail is fixed. The repo test now sees it: with the tint gap set to 0 in memory, the reduce case fails. Three more wrong versions also fail (`try-2-verify-mutations.log`). No source file was changed for this.

Other things seen (not in the check line)
- `try-2-verify-probe.log` has 7 FAIL rows. They test stricter lines of DDC 4.4 (0.8 Hz, no jump in light), not the check line. Two causes follow.
- With reduce, the flame glass of Taper can rise again after 38 ticks, and the face of Bonkle after 27 ticks, in dense random fights. DDC 4.4 asks for 75. The count stays at 2 or less per second in `try-2-verify-fuzz.log`.
- With reduce, the face light still goes from 0.65 or 0.70 to 1.00 in one tick at a respawn (`try-2-verify-reduce.log`). The jump at the end of the Bonkle win is gone.
- The renders in this folder (`moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones) are from 18:29 to 18:32. They are older than the present `motion.js` (19:14), so they do not show the round 2 look. There are no builder notes for try 2.
- `step` still makes temporary numbers (`try-2-verify-alloc.log`).

## Try 3
harness:verifier · 2026-12-19 20:55 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md;  M "project overview/BUGS.md";  M src/config/progress.js;  M src/theme/playerRoster.js;  M src/tower/fighterView.js;  M src/tower/towerWorld.js;  M tests/playerRoster.test.js;  M tests/progress.test.js;  M tests/towerMaps.test.js;  M tests/versusHeroLayer.test.js; ?? harness/evidence/T-202/; ?? harness/evidence/T-207/; ?? harness/evidence/T-69/; ?? src/hero/lantern/motion.js; ?? src/hero/lantern/rigState.js; ?? src/hero/roster.js

T-202 owns only `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` and `tests/versusHeroLayer.test.js`. The other changed files belong to other WPs. No earlier files were overwritten.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test`, then the file alone with the verbose reporter | pass | `try-3-test.log`: 23 files passed, 365 passed, exit 0. `try-3-test-file.log`: 45 passed |
| Motion never writes to a frozen state; `step` and `rigStateOf` return the same object each call | repo test, plus own random fight with frozen fighter and frozen state | pass | `try-3-verify-probe.log`: "frozen state ok, same objects :: true" for all 4 |
| Squash limits per personality | repo test, plus the same random fight | pass | `try-3-verify-probe.log`: 0.750 to 1.250 over all 4 |
| Knockout travel 6 px or less | repo test, plus the same random fight | pass | `try-3-verify-probe.log`: largest 4.51 px (taper) |
| No light term changes over 50 % more than 3 times per second, reduce off and on | repo test; hits every 11 to 30 ticks; own random fight with face, body r g b, glass and tint, both teams, lit and dark | pass | `try-3-verify-fuzz.log`: "fuzz: 0 failed", worst 3 with reduce off, 1 with reduce on. `try-3-verify-tint.log`: 0 rows over 3 |
| With `reduce: true` no white flag | repo test, plus the random fight | pass | `try-3-verify-probe.log`: reduce 0 white ticks, normal 5304 |
| With `reduce: true` the shot flare rises by a fixed step per tick to 1.3 x | repo test, plus own ramp log, lit and dark | pass | `try-3-verify-probe.log`: lit 1.000 1.050 1.100 1.150 1.200 1.250 1.300 |
| At most 2 creatures per joke shape | repo test, plus own count | pass | `try-3-verify-probe.log`: every win and knockout shape is used once |
| `npm run build` | `npm run build` | pass | `try-3-build.log`: built in 4.43s, exit 0 |

Are the repo tests real? I ran them on 11 wrong versions, changed in memory only (`try-3-verify-mutations.log`). 10 of 11 fail a test, as they should. The one that does not: with the squash limits set to 0.2 and 2.0 the repo test still passes, because its scripts never reach the limits. My random fight does reach them (exactly 0.750 and 1.250), so the limits hold in the present code.

Other things seen (not in the check line)
- `vite.log` in this folder still has its 4 network address lines. This is the blocker of `round-2-safety.md`. It is not fixed. Values: [REDACTED]. I did not change the file.
- `try-3-verify-probe.log` has 6 FAIL rows on stricter lines of DDC 4.4. With reduce, the face light goes from 0.65 or 0.70 to 1.00 in one tick at a respawn (all 4 creatures). With reduce, dense random fights give face rises 27 ticks (Bonkle) and 71 ticks (Lug) apart. DDC 4.4 asks for 75. The gap of Taper's flame glass is now 75 (it was 38).
- The builder renders (`moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones, 18:29 to 18:32) are older than the present `motion.js` (20:08). There are no builder notes for try 3.
- `step` still makes temporary numbers, about 109 to 201 bytes per call (`try-3-verify-alloc.log`).

## Try 4
harness:verifier · 2026-12-19 21:46 · branch claude/festive-wiles-c20464 · HEAD a66a783 · changed:  M harness/PROGRESS.md;  M "project overview/BUGS.md";  M src/config/progress.js;  M src/theme/playerRoster.js;  M src/tower/fighterView.js;  M src/tower/towerWorld.js;  M tests/playerRoster.test.js;  M tests/progress.test.js;  M tests/towerMaps.test.js;  M tests/versusHeroLayer.test.js; ?? harness/evidence/T-202/; ?? harness/evidence/T-207/; ?? harness/evidence/T-69/; ?? src/hero/lantern/motion.js; ?? src/hero/lantern/rigState.js; ?? src/hero/roster.js

T-202 owns only `src/hero/lantern/motion.js`, `src/hero/lantern/rigState.js` and `tests/versusHeroLayer.test.js`. The other changed files belong to other WPs. No earlier files were overwritten. The three files did not change during this run.

| Check | How run | Result | Evidence |
|---|---|---|---|
| `npm test` | `npm test`, then the file alone with the verbose reporter | pass | `try-4-test.log`: 23 files passed, 380 passed, exit 0. `try-4-test-file.log`: 50 passed |
| Motion never writes to a frozen state; `step` and `rigStateOf` return the same object each call | repo test, plus own random fights with frozen fighter and frozen state, with and without the new `hitDir` | pass | `try-4-verify-probe.log`: "frozen state ok, same objects :: true" for all 4. `try-4-verify-hitdir.log`: "hitdir: 0 failed" |
| Squash limits per personality | repo test, plus the same random fights | pass | `try-4-verify-probe.log`: 0.750 to 1.250 over all 4 |
| Knockout travel 6 px or less | repo test, plus the same random fights | pass | `try-4-verify-probe.log`: largest 4.51 px (taper) |
| No light term changes over 50 % more than 3 times per second, reduce off and on | repo test; hits every 11 to 30 ticks; own random fight with face, body r g b, glass and tint, both teams, lit and dark | pass | `try-4-verify-fuzz.log`: "fuzz: 0 failed", worst 3 with reduce off, 1 with reduce on. `try-4-verify-tint.log`: 0 rows over 3 |
| With `reduce: true` no white flag | repo test, plus the random fight | pass | `try-4-verify-probe.log`: reduce 0 white ticks, normal 5304 |
| With `reduce: true` the shot flare rises by a fixed step per tick to 1.3 x | repo test, plus own ramp log, lit and dark | pass | `try-4-verify-probe.log`: lit 1.000 1.050 1.100 1.150 1.200 1.250 1.300 |
| At most 2 creatures per joke shape | repo test, plus own count | pass | `try-4-verify-probe.log`: every win and knockout shape is used once |
| `npm run build` | `npm run build` | pass | `try-4-build.log`: built in 2.82s, exit 0 |

Are the repo tests real? I ran them on 16 wrong versions, changed in memory only (`try-4-verify-mutations.log`). All 16 fail a test, as they should. The squash limit gap of try 3 is closed.

Other things seen (not in the check line)
- `vite.log` in this folder still has its 4 network address lines. This is the open blocker of `round-2-safety.md`. Git ignores the file. Values: [REDACTED]. I did not change the file.
- `try-4-verify-probe.log` has 6 FAIL rows on stricter lines of DDC 4.4, the same as in try 3. With reduce, the face light goes from 0.65 or 0.70 to 1.00 in one tick at a respawn (all 4 creatures). With reduce, dense random fights give face rises 27 ticks (Bonkle) and 71 ticks (Lug) apart. DDC 4.4 asks for 75.
- The builder renders (`moments.png`, `ko.png`, `win.png`, `quirk.png` and the dark ones, 18:29 to 18:32) are older than the present `motion.js` (21:27). There are no builder notes for try 4.
- `step` still makes temporary numbers, about 107 to 201 bytes per call (`try-4-verify-alloc.log`). The task's deliverables line says no allocation in `step`.
