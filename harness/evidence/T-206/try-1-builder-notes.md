# T-206 try 1, builder notes

## What changed
- Colours (`creatures.js`): Bonkle body `#eff7dc`, Lug body `#dee9fb`, trim `#c9d3e6`, links `#d3dcea`, Fizz body
  `#f4e7cc`, head `#f1e0a4`. Paints, kin tints and Taper did not change. Nearest paint: 6.15, 6.33, 7.82 (Taper 6.81).
- Lug: the door, its frame, the inner glass, the posts and the knob have no team rim now. The posts moved in by
  0.025 u, so the rim of the box goes round them. Bonkle: the shine has no rim.
- Bonkle: the ring sits 0.05 u further off the glass. The two thin filament legs are gone: they made the notch.
- `voices.js`: the sound of a creature per moment, and the four tell marks. Every mark has the line length of the plain
  ripple (4.49 r), the same line width and the same alpha.
- Sounds: 11 presets. Their envelope peaks add up to one number (`VOICE_PEAK`). Measured in an offline audio context,
  the loudest 50 ms of all presets lie inside about 4 dB.
- The own creature in the dark: the lit body stops at 0.30 of its colour, not 0.50. Face over body in a real match
  picture: 2.25 (Taper) and 2.18 (Lug). It was about 1.3.
- The dev page: direction 1 is the game's data, rig, motion and match light, measured with `measureRig`.

## Choices to check
- A hit and a knockout keep the old shared blow, and the voice comes after it (0.08 s and 0.30 s). A voice alone is
  about 13 dB quieter than the old hit, so the player would lose that feedback. Shot: the voice takes the place of the
  old sound. Landing: new sound, both sides.
- The voice also sounds for a shot with a pickup weapon.
- Two starters share a landing sound (`bong`: Bonkle and Lug), and Lug's hit is `bong` too. DDC 6.7 names the presets.

## Not done here
- Fizz's smoke ring: the puffs are made in `motion.js`, which this task does not own. The edit is in the handoff. It
  was tried on a copy of the file: the hero layer and tower tests pass with it, and no thin dashes are left at the end.
- Nobody has listened to the sounds. Only the levels are measured.

## Run again
1. `node node_modules/vite/bin/vite.js --config harness/evidence/T-206/vite.mjs`
2. `node harness/evidence/T-206/browser.mjs [numbers|sheets|match]`
3. `node harness/evidence/T-206/check.mjs`

In the dark sheets the creature is drawn as the own creature: low face, own light only.
