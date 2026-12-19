# T-202 round 2: behaviour review

Result: **pass** (0 blockers, 0 majors, 4 minors). Score: **4.6 / 5**.

## Findings

### 1. Minor: with reduceFlashing a revealed rival is much dimmer in the dark
- Where: `src/hero/lantern/motion.js`, `applyLights` (`rig.setReveal((out.light * (top - base)) / ...)`).
- Wrong: the cap of the face light (1.3 x) also cuts the body glow. The body emissive is 0.21, not 0.50. From the body
  colours, with no other light near, the body contrast on the dark background is about 4.6 (Taper), 4.7 (Bonkle),
  4.2 (Lug) and 4.1 (Fizz). With the setting off it is 8.3 to 9.7. DDC 2.2 and C4 ask for 7 : 1. A player with the
  safe setting sees the rival less well. This is a calculation, not a render. The muzzle flash adds some light.
- The code follows the words of DDC 4.3 ("follows the face curve"), so this is also a gap in the doc.
- Fix: let the body glow ramp over the same 6 ticks to its full 0.5 and cap only the face. The face stays over 1.5 x the
  body. Or log the lower number in the DDC. Decide before T-203 measures the reveal.

### 2. Minor: `reset()` does not put the rest pose back until the next step
- Where: `src/hero/lantern/motion.js`, `reset` and its comment in the returned object ("back to the rest pose: the start
  of a replay or of a round").
- Wrong: `reset()` followed by `apply()` still draws the old pose. After a knockout Taper still lies at 1.71 rad, Lug is
  still at 0.80 height, at the old place. A frame drawn between the reset and the next step shows it. T-204 will call
  this at `startReplay`.
- Fix: write the rest pose into both tick arrays in `reset`, as the constructor does. Or say in the comment that one
  step must come before the next `apply`.

### 3. Minor: small seeds all give the first idle quirk at 6.0 s
- Where: `src/hero/lantern/motion.js`, `nextQuirk`.
- Wrong: the first number of this generator is almost 0 for a small seed. Seeds 0, 1, 2, 3, 7, 8, 50 and 1000 all start
  the first quirk 6.0 s after the start. The default seed is 1. Two creatures on one menu screen then do their first
  joke at the same moment. Later waits are spread well.
- Fix: mix the seed first, for example throw away the first two or three numbers.

### 4. Minor: Bonkle still goes a little over the box in a real match run
- Where: `src/hero/lantern/motion.js`, the `over + rise > 0` branch in `step`.
- Wrong: I ran the motion on the real world (three maps, random input). On a landing while it runs, Bonkle's top is up to
  4.60 px over the hit box. The limit is 4 px. Only the bob gives way there. The rebound height (1.09) with the lean is
  still too tall. It is rare: 28 of about 7,000 checked Bonkle frames with the setting off. Taper reaches 4.13 px, Lug and Fizz 4.00.
- Fix: when the bob is at 0 and the top is still over, lower the height factor too. Add a landing at run speed to the
  `mixed` script (a shorter fall than the full jump).

## Round 1 findings
| Round 1 | Now |
|---|---|
| Tint pulses at 4 Hz with reduce on | Fixed. One tint start per 75 ticks. Hits at ticks 5, 20 and 35 give one tint (ticks 5 to 12) |
| Jump in light at the end of Bonkle's win | Fixed. The repo test now checks each step of the face light |
| `apply` before the first `step` draws nothing | Fixed for a new motion. See finding 2 for `reset()` |
| `dt` 0 breaks the trail | Fixed. The step returns at once |
| Taper stretch 1.135 | Open as planned: a line for the DDC decisions log |

## Checked and good
- `npm test`: 23 files, 328 passed (my own run). I did not run the build; `try-2-build.log` shows it passed.
- Real world run with a stub renderer: 3 maps, 4 seeds, 60 s each, reduce off and on, all four creatures. Every state was
  frozen. No NaN, nothing under the floor, all moments but the win seen (no code sets the win bit yet).
- Two ticks blend without NaN. A respawn in the same tick as a shot works. A win in the air works.
- The setting can change in the middle of a white flash: the next tick is not white.
- A rig swap and a team change in the knockout smoke give the right trail colours. `apply` after `dispose` does not throw.
- Odd seeds (NaN, text, null, negative) work. One hour of menu idle stays finite.
- No regression in the game: no file in `src/` imports `motion.js` or `rigState.js` yet.

## Notes, no action here
- With the setting on, the second and third hit of a fast burst show no tint. The lean and the held flare still show the
  hit. The 0.8 Hz rule needs this.
- With the setting on, the face light goes from 0.65 or 0.70 to 1.00 in one tick at a respawn. A respawn comes with a new round.

## Not checked
- `harness/research/` does not exist in this checkout, so there was no audit list to walk.
- Save, network, data loading and back stack do not apply: the module has none of them.
- No browser run: no game screen uses the module yet (T-203 wires it).
