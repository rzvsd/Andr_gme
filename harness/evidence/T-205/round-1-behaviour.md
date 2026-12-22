# T-205 round 1: behaviour review

Verdict: pass. No blocker, no major, 2 minor. Score: 4.8 of 5.

The reviewer did not build this WP and changed no project file. `harness/research/` does not exist in this checkout, so
the list of actions comes from the scene code and from the T-204 behaviour review. "Before" is the code of HEAD, served
from a copy outside the repo.

## What ran

| Check | Result |
|---|---|
| `vitest run`, whole suite | 589 of 589 pass, 23 files. The worker crash in `try-1-checks.log` did not come back |
| Production build (to a folder outside the repo) | passes |
| Frame log of the real page at 120 Hz, play | after: camera, fighter and bullet change in every frame (0 of 44, 0 of 44, 0 of 51 the same). Before: 22, 22 and 26 the same |
| The same in the replay | after: 0 frames the same. Before: 12 of 23 for camera and fighter, 38 of 57 for the bullet |
| Picture at whole ticks, 6 hashes | equal before and after, so nothing moved at alpha 1 |
| Frame time, median of two runs each, run in turn | page: before 119.6 and 134.3 ms, after 127.6 and 129.8 ms (mean x 1.01). Script only: 0.177 and 0.210 ms, after 0.221 and 0.193 ms (mean x 1.07). Inside 1.1 x, but single runs spread by about 20 % |
| A match to the end on TOWER, DEPOT and SPIRE at 120 Hz, with seven pickup weapons | each reaches the Result screen, no bad number, no jump of the drawn player inside a phase |
| Pause with Escape (Android Back) in play and in the replay | the picture holds still. See finding 1 for the resume |
| Resize in play, in a pause and in the replay | the camera, the HUD marks and the picture agree, and the next round starts right |
| SKIP in the replay | the next round starts at the spawn point, no shot is left over |
| Quit from a paused replay, then a new match | menu opens, the world is freed, the new match runs and is not paused |
| Storage refuses reads and writes | the match still ends on the Result screen; only the storage warnings |
| Page errors | none, other than the forced storage warnings |

Not run: the owner's phone (T-216), and a real 120 Hz display. The log uses the real `Game.loop` with a scripted clock.
There is no network call in this WP.

## Findings

### 1. Minor: the picture can step back for one frame after a pause
- Where: `src/scenes/TowerScene.js:497` (`render`).
- What: the loop clock runs on in a pause. If the first frame after the resume has a smaller alpha and no tick, the
  picture goes back by a part of one tick. It happened in 3 of 18 pauses at 144 Hz. The largest step back was 0.039 u
  for the fighter and 0.14 u for the camera. In the replay it was 0.034 u and 0.12 u. The code before never stepped back.
  It lasts one frame and changes no rule of the game.
- Fix: let alpha only grow between two ticks. In `update`, right after the `if (this.paused) { ... }` block, add
  `this.alpha = 0;`. In `render`, write `if (!this.paused) this.alpha = Math.max(this.alpha, alpha);`. With this patch
  put on the running page, 0 of the same 18 pauses in play stepped back.

### 2. Minor: the saved replay picture is not a replay picture
- Where: `harness/evidence/T-205/after-replay.png`, made by `harness/evidence/T-205/browser.mjs:167`.
- What: the picture shows no fighters and no shot, and the ladders do not fit the frame on the mini map. The game is
  right: a correct capture shows both creatures and the shot. The script is wrong. `T.seen.renderer` is still the one of
  the last match when `draw` is read, so the new renderer gets the old renderer's `render`, and the canvas keeps an old
  picture.
- Fix: draw one frame of the new match before `draw` is read: put `T.frames(1);` before
  `const draw = T.seen.renderer.render;`, then run `ONLY=shots` again.
