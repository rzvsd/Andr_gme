# T-216 round 1: behaviour review

Reviewer: behaviour lens. I did not build this WP. I edited no project file.

Result: PASS. 0 blockers, 0 majors, 4 minors. Score 4.7 / 5.

## What I ran

| Check | Result |
|---|---|
| `npx vitest run` (= `npm test`) on the current tree | 23 files, 780 tests pass (769 at 990f5ca) |
| `npx vite build` into a scratch outDir | pass, `dist/` untouched |
| `git status`: generated folders | `dist/` and `android/app/src/main/assets/public/` not touched |
| grep for the removed calls (`composeDef`, `wearableLayers`, `createLegacyView`, `dressHero`, `onShoot`, `driveKo`, `setFace`) outside the hero lab | no caller left |
| Usage map (`usage-map.md`) | no old rig file in the game build; old rig files listed as dev page only |

`harness/research/` does not exist in this worktree, so there is no audit list to replay. I checked every user
action that this diff touches instead, with the failure paths below.

## Actions checked (code read plus the tests named)

| Action | Before | After | Verdict |
|---|---|---|---|
| Play a match (move, jump, land, shoot, hit, knockout) | old view calls were no-ops for lantern rigs | calls removed; `EV` bits and the land rule `landVy < -7` unchanged | same behaviour |
| Replay after a round (locker, knockout) | `applyReplayRow(row, dt, first)` | `applyReplayRow(row, dt)`; the lantern view never read `first` | same; test "replays the locker and the knockout" |
| Match glow-up on P1 | `loadProgress()` in the first game tick | read once in `TowerScene.onEnter`, passed to team 0 only | better; no plain first frame; bot stays plain (test) |
| Locker GLOW-UP switch, trim moment | `dressHero` on the layer actor | `glowUp` and `trim` on the actor entry; `trimFromRig` in the layer | same; test "hands the look and the trim to the hero layer" |
| Locker preview of another creature | plain look | plain look | same |
| Locker CAPS tab with an old `none` save | no ON chip | BARE shows ON, tab opens on its page | fixed (test) |
| Locker LANTERN BOOK button | beside HEROES tab | next to BACK at x 152 to 312 | clear of tabs and switch (test, `locker-891.png`) |
| Result: tap big card during moment, then again | second tap opened the book | a tap within 0.3 s after a skip does nothing | fixed (test); `this.t` grows in `update`, `seen` entry keeps `skippedAt = -Infinity` |
| Result card disabled with no book scene | disabled | unchanged | same |
| Book from Result (`payload.card`) and BACK | tab set before `showCard` | same order; `showCard` uses the pair row | same; opens at the card |
| Book CREATURES: tap, drag sideways, drag up | one shelf a row | two shelves a row; pointer x picks the half; odd last row has no right shelf (index guard) | works (tests "two families a row", "scrolls the shelf of the half") |
| Book card pictures | key built twice, by hand | one `stillKey`; `picture: false` in place of `ready: false` | same key; the detail side now keeps its bio rows while the still is pending (before, a `ready: false` copy dropped them) |
| Settings `reduceFlashing` | dropped on every load | kept, coerced, off by default | fixed (test); pause overlay save keeps it |
| Hero lab and dev pages | used `composeDef` from cosmetics.js | functions moved into heroLab.js | build passes (`try-1-devpages-build.log`) |

## Failure paths

- Failed save: the Locker switch still compares `loadProgress()` with the pick and shows NOT SAVED. Unchanged.
- No WebGL: the Locker lost the `isAvailable()` guard of `dressHero`, but `renderHeroes` goes through
  `heroLayer.safeRender`, which skips the actors. No throw.
- Garbage in the save: `wearsGlowUp` reads normalized progress; `reduceFlashing: "true"` and `0` coerce (test).
- Data not loaded on entry: the match reads the save once in `onEnter`; the book reads it in `onEnter`.
- Empty data: a CREATURES tab with no shelf gives 0 rows and no scroll (`rowsOf(0) = 0`).
- Back stack: Result -> book -> BACK and Locker -> book -> BACK use `payload.back` as before.

## Findings

| # | Severity | Where | What is wrong | Fix |
|---|---|---|---|---|
| 1 | minor | `harness/evidence/T-216/phone-run.md` section 2 | It says "On Home, tap the top-left corner three times", then "Turn it on right after the match starts". An owner who turns it on at Home turns it OFF with the next triple tap in the match. In the match the top-left 90 x 90 px is inside the move stick zone (x under 330), so the taps also move the creature. | Say: turn it on in the match, after the intro, while you stand still; if it already shows, triple tap twice (off, on) to reset the numbers. |
| 2 | minor | `src/tower/towerReplay.js` (`ROW.tilt`), `src/tower/fighterView.js:166` | Every replay row still writes a `tilt` column of 0 that nothing reads. Dead data, no visible effect. Outside `owns`; the builder wrote a handoff. | Drop the column and the `tilt` argument of `writeRow` in a follow-up. |
| 3 | minor | `src/scenes/scenePointerUtils.js` | Used by nothing (usage map). Not in the game build, outside `owns`. | Remove with the old match scene (T-42). |
| 4 | minor | T-216 deliverable "a release build for the phone" | No APK was built. This is right under the run rules (no `cap sync` into generated output, signing is the owner's job), and `phone-run.md` section 1 gives the steps. Pending owner work, not a defect. | The owner builds the debug APK in the phone run. |

Phone run items (A-65 fps, Q-2, BUG-044, BUG-045, bot strength, faint glow-ups, 120 Hz picture, first frames of the
Result and the book) are pending owner work. `phone-run.md` covers each one with a step and a place to write the
answer.

## Score

4.7 / 5. Every action the diff touches still works or works better, with tests for each new rule. The points off are
for the unclear FPS overlay step and the leftover dead replay column.
