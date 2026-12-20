# T-208 builder notes (try 1)

Baseline: red. 10 of 16 browser checks failed: lights went 4, 10, 26; geometries grew 8 per match; no `snapshot` (`try-0-baseline.log`).

## What changed
- `src/scenes/versus/versusHeroLayer.js`: draws creatures only. Two lights, made once. Motion on its own 60 Hz clock, with
  alpha between ticks. The rim is set before each draw. A rig is freed after the draw that replaces it. New: `snapshot`.
- `src/hero/lantern/buildLantern.js` (44 to 60, 309, 630 to 641): live rigs are counted per shared bead, ring and gradient.
- `src/ui/uiKit.js` (shared file): settings import, `reduceFlashing`, shorter actor entries, new `win` flag.
- `src/ui/itemNames.js` (shared file): hero names come from `ROSTER`, so TUFT and the others show their own name.
- `tests/versusHeroLayer.test.js`: the hero layer cases are new, plus one for the shared resources.

## Choices
- **The old rig code left the layer now, not in T-216.** `getHeroDef` gives creature defs for every id, so nothing could reach
  it. Two old cases (`deriveActorEvents`, `GAME_TO_RIG_VELOCITY`) tested only that code and went with it. The old match
  scene is not registered in `main.js`; it still imports the layer.
- **Rig height** is one number, 1.9 u. Every creature has the same hit box.
- **Shared resources and the end of a match.** When the last rig goes, they wait for the next build. A match still frees
  nothing shared itself (DDC 3.1, case in `tests/towerMaps.test.js`), and the next screen lets the old renderer go.
- **Freed after the draw.** The new rig takes over the shaders, so a swap builds no shader again.
- **Rim colour in the menu** is the player's red, as in the match. It was the accent green.
- **Own glow of the body** is 0.1 here, not 0.5, so the face stays 1.5 x the body or more in a win.
- **`snapshot(def, pose, w, h)`**: poses `idle`, `win`, `unlit`. It returns the bitmap at once, not a promise. `unlit` is
  there because DDC 7.7 needs it and T-213 does not own the layer. The caller calls `close()`.
- **`win: true`** on an actor plays the full win once. DDC D-21 and 7.8 need it on the Result screen.

## Checks
| Check | Result | File |
|---|---|---|
| `npm test` | 557 pass | try-1-checks.log |
| Build | pass | try-1-checks.log |
| One rule broken at a time | 17 of 17 make a case fail | mutations.log |
| Lights with 1, 4, 12 actors and after 20 swaps | 2 | try-1-browser.log |
| Memory and programs after 20 swaps | same as before | try-1-browser.log |
| Rim in the match before and after a Locker visit | 2 px and 2 px | try-1-browser.log |
| Menu memory and shared listeners over 3 matches | the same each time | try-1-browser.log |
| Face over body in the menu | 1.65 x or more | try-1-browser.log |
| Page and shader errors | 0 | try-1-browser.log |
| Lint | this repo has no linter | package.json |

Pictures: `try-1-browser-*.png`. Run again: `npx vite --config harness/evidence/T-208/vite.mjs`, then `browser.mjs`.
