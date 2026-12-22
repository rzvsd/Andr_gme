# T-69 builder notes, try 1 (2026-12-19)

Every shot now starts at the shared muzzle: 0.75 in front of the feet, 1.15 above them. `origin/main_2` is already an
ancestor of HEAD, so no merge was needed.

## What changed
- `src/tower/towerWorld.js`: `MUZZLE` is `RULES.muzzle` of `src/hero/lantern/rules.js`, so the number has one source.
  `fire()` uses it for the bullet, the flash and the `ARMS[...].fire` start. The flash was 0.2 further out; it is now at
  the muzzle. The bot's `colDx` uses it.
- `src/tower/fighterView.js`: `muzzle()` is gone (no caller). BUG-040 is fixed: a knocked-out replay row keeps its tilt.
- `project overview/BUGS.md`: BUG-040 to BUG-043.
- `tests/towerMaps.test.js`: new cases for the muzzle, the bot column, crate cover and the replay tilt.

Two effects of the new start point needed more than the constant:
1. **Bot with PLUMB right below a rival.** With the constant alone it turned left and right up to 98 times and fired
   after up to 2 s. Now it turns to the rival on the spot, or steps aside one way when the rival is closer than 0.4.
2. **Cover.** Old shots flew 0.51 to 0.93 above the feet, by hero. Now they fly at 1.15, and a single crate is 1.1
   high. Without a change every single crate stopped giving cover. `shotCrates` makes the crate box 0.09 taller for
   shots only (trim 0.03, thinnest bullet 0.06). Standing and walking use the old box.

Changed lines in `towerWorld.js` (new numbering): 14, 31-33, 147-150, 266, 296, 306, 309-310, 313, 373, 389, 420-430,
432-440, 641, 835. One line is gone (old 208).

## Checks
| Check | Result | Proof |
|---|---|---|
| Baseline | red. The first run had 11 fails, but 6 were a missing `COLORS` import in the leftover cases. The corrected file also fails on a copy of the old code, on the old values | try-0-baseline.log |
| Muzzle: standing, mid-jump, landing tick; `ARMS.plumb.fire` start; base bullets of both fighters in the seeded run | pass | towerMaps.test.js |
| `npm test`, `npm run build` | pass: 23 files, 265 tests; build passes | try-1-checks.log |
| Screenshot per hero firing | 5 heroes and PLUMB; bullet and flash at 0.75, 1.15; 0 page errors | after-*.png, after-shots.log, sheet-before-after.png (top row before) |
| Bot with PLUMB under a still rival, about 5,000 starts on 3 maps | median 0.40 s to fire (before 0.35). Never fired: 36 (before 35), all next to a crate. Turns per run about 1.1 (before 4.4) | bot-plumb-sweep-*.log |
| Crate cover | base, WHISPER, BOUNCER: 0 rivals hit behind a crate, as before | crate-shots-*.log |
| Lint | this repo has no linter | package.json |

## Open
- **BUG-043:** a standing shot no longer starts the DEPOT firework crate, except with BOOMER. The fix is one number in
  `src/tower/mapEvents.js`, which T-69 does not own. Proof on a copy: crate-shots-with-handoff.log.
- The top pellet of a standing BOOMER now clears a single crate (tested from 3 units away).
- The before shots and the corrected baseline come from a copy of the old commit outside the repo.
- No screenshot of the replay tilt; the test covers it.
- In the before row of the sheet, ORIGINAL is only a ring: its picture had not loaded yet. The after run waits 0.8 s for it.
