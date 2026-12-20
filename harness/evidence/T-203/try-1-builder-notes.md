# T-203 builder notes (try 1)

Baseline: red. The 19 new cases failed and the query did not exist (`try-0-baseline.log`).

## What changed
- `src/tower/fighterView.js`: a def with `rig: "lantern"` gets the lantern view, any other def the old view. The old view has
  the same code as before. The lantern view steps the motion at the end of the world step, poses the rig, draws the dust,
  holds a pickup weapon at the muzzle anchor, sets the rim width before each render and frees only its own resources.
- `src/tower/towerWorld.js` (shared file), new line numbers:
  15 import; 214-218 new fields and view options; 290-293 shot; 320-334 hit and knockout; 341 respawn; 612-622 jump and
  landing; 682-685 `ev` clear at the top of `step`; 758 `endStep`; 778-782 `setWinner`; 938-942 dispose skips shared
  resources; 951 export; 954-957 rim before the render.
- `src/scenes/TowerScene.js` (shared file), new line numbers: 7 import; 56-62 `fighterDefs`; 132-133 use of the query;
  221 `setWinner`.
- `tests/towerMaps.test.js`: 19 new cases at the end. `runKoScript` and `muzzleWorld` take the two defs.

## Choices
- **Bits that are set between two steps.** `f.evNext` holds them. The next step starts with them, so the clear at the top
  of `step` does not lose the respawn bit. The win bit goes the same way: it shows one tick after the knockout.
- **Light on the body has a limit.** A muzzle flash burned the pale bodies white, and the face was gone for 7 ticks. Now
  light from outside stops at the level of the body's own glow, and the two do not add up. So the face stays the
  brightest part of the creature in the real match, not only in the 2.2 readout. The white hit frames stay white.
- **Own face.** 0.6 in the dark. Full under a burning lamp, because the body is lit there too.
- **The rival is hidden by the same rule as before.** Its face does not fade out after the reveal. A fade would show it for 6
  ticks more than an old fighter.
- **Replay.** The replay shows places, runs and the knockout. Shots and hits in the replay come with T-204.
- **A new `land` event** goes to the scene with the creature's name. Nothing reads it yet. T-206 needs it for the landing
  sound and does not own the world file.
- **The query works in dev builds only.** The result still counts for the fighter of the menu.
- **Dust.** `motion.js` says the view owns the dust and no other task has it, so it is here. One draw call per creature.

## Checks
| Check | Result | File |
|---|---|---|
| `npm test` | 533 pass | try-1-checks.log |
| `npm run build` | pass | try-1-checks.log |
| One rule broken at a time | 17 of 17 make a case fail | mutations.log |
| Same gameplay states, old and lantern, 3 maps, two pairs | equal | try-1-checks.log |
| Scene light count | 5 point lights, old and lantern | try-1-checks.log |
| 2.2 readout in the match, Taper | body 9.40 : 1, face 2.29 x | taper-bonkle-browser.log |
| 2.2 readout in the match, Bonkle | body 9.70 : 1, face 2.21 x | taper-bonkle-browser.log |
| Menu programs before and after a match | 5 and 5 | taper-bonkle-browser.log |
| Match programs, start and end | 13 and 13 | taper-bonkle-browser.log |
| Page errors | 0 | taper-bonkle-browser.log |
| Lint | this repo has no linter | package.json |

Bonkle's ring reads well in a lit room (`taper-bonkle-sheet.png`, first picture).
The Chrome check calls the game loop with its own clock.

## For other tasks
- Lug reads 6.83 : 1 on some motion poses and 8.44 : 1 at rest. Its body has two pale colours of about the same area, so the
  median jumps between them. A lighter `trim` in `creatures.js` should fix it (T-206, not tried).
- Lug's red rim shows as thin lines on its door, and Bonkle has a blue arc at its shine (T-206).
- From the three.js code (not measured): each match renderer leaves one listener on the shared bead, ring and gradient. They cannot be freed without a dispose
  that the menu would feel too (T-208).
- The menu's geometry count goes from 8 to 24 over a match, with the old fighters too (T-208 disposes on a swap).
