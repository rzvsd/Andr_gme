# T-211 round 2: code review

Reviewer: code (correctness, swarm.md section 5 rules, tests). I did not build it. I edited no project file.
Diff: `src/hero/lantern/glowups.js` (new), `src/config/progress.js`, `src/hero/lantern/motion.js`,
`src/scenes/LockerScene.js`, `tests/progress.test.js`. All five are in the WP `owns` list.

## What I ran
- `npx vitest run`: 23 files, 714 tests pass (baseline 685; 29 glow-up cases).
- `npx vite build` into a scratch outDir: built. Only the old chunk size warning.
- A scratch script (outside the repo) on `motion.js` for all 8 creatures: the per-tick change of `out.squash` in menu
  idle, when a trim starts during a quirk, and when a second tap comes after the swap.
- Privacy scan of the evidence folder: no absolute path, user name, temp folder or address. 13 pictures (cap about 15).

## Round 1 major: fixed
`pressGlow` sets `this.preview = null` first (`LockerScene.js:133`). The CAPS and COLOURS cases in
`tests/progress.test.js` check one rule line (`LIGHT IT UP`, no `UNLOCKS AT`), the peek title and one `7 / 10`.
The locked switch no longer gets the mint border (`ctl.highlight = on`).

## Rule checks (swarm.md section 5)
| Rule | Result |
|---|---|
| Owned files only | Pass. No hot spot touched (`main.js`, build files, `versusHeroLayer.js`, `uiKit.js` unchanged). |
| Shared file edit small | Pass. `progress.js`: one import and `switchGlowUp` (8 lines). No import cycle: `glowups.js` reads `cards.js`, `creatures.js`, `roster.js`, none of which import `progress.js`. |
| New parameters have defaults | Pass. No existing signature changed. `motion` gains `trim(on)` and `trimming`; reset sets `trimT = -1`. |
| Lint zero | Not measurable: the repo has no lint script or config. |
| Tests added, fast | Pass. it.each over the roster and over `CREATURES`; the glow-up describe runs well under 1 s per case. |
| Cosmetic only | Pass. Only `LockerScene.js` and the progress helpers read `glowUps`; no match file reads it. `rig.stats()` zone and the `recordMatch` summary are the same with it on. |

## Correctness notes (checked, no finding)
- Inverse smoothstep in `trim()` (`motion.js:1340`): `0.5 - sin(asin(1 - 2d) / 3)` gives 0 at d 0, 0.5 at d 0.5,
  1 at d 1. A second tap after the swap restarts at the same dip, so the light does not jump. The second-tap cases
  (tick 5 and tick 20, reduceFlashing off and on) cover both branches.
- With reduceFlashing the dip slope is at most 0.034 per tick, under `CALM_STEP` 0.05.
- `dressHero` and `renderHeroes` pass the same look id, so `getActor` returns the actor the layer then draws.
  `trimTo` is consumed even when the layer is off, so a later frame does not replay an old trim.
- `glow` rect x 532 to 675: 8 px from the pager (ends 524) and from DONE (starts 683). The test checks `HIT.gap`
  against every other control on every tab and with a pager.
- If one long frame (MAX_FRAME 0.1 s) passes the end of the trim, the next frame's `wearGlowUp` sets the saved look.
  At most one frame late; not a defect.

## Findings

### 1. minor: a tap during an idle quirk cuts the quirk pose in one tick
- where: `src/hero/lantern/motion.js:1343` (`trim()` sets `s.quirkT = -1`) and `:1019-1027`
- what: if the switch is tapped while a menu quirk runs, the next tick drops the quirk pose and starts the trim from
  the rest pose. Scratch run over 8 creatures: the largest one-tick change of `out.squash` is 0.079 at a trim start,
  against 0.047 in plain menu idle with quirks. A second tap after the swap is fine (0.035). Small, one tick, and the
  match already cuts quirks this way on a move, so it is not a blocker for a cosmetic switch.
- fix (optional): in the first ticks of a trim, blend from the last pose, for example
  `s.sit = lerp(lastSit, trimSit, smooth(t, 0, 0.08))` and the same for `s.tilt`, or let `trim()` set a short
  `s.breathing`-style fade. Keep the reduceFlashing step limit.

### 2. minor (handoff, carried from round 1): the glow-up look shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js` (`renderHeroes`), `src/tower/fighterView.js`,
  `src/ui/lanternCard.js` (none owned by T-211)
- what: `wearsGlowUp` and `wearGlowUp` have callers in the Locker only; `glowUpOfCard` has no caller outside tests.
  Home, Result, the match and the glow-up card draw the plain look. `LockerScene.dressHero` reaches into the layer
  with `heroLayer.getActor`.
- fix: as in `try-1-builder-notes.md` handoffs 1 to 3: an actor entry takes `glowUp` and `trim`; `#updateActor`
  calls `motion.trim` and `wearGlowUp(actor, Boolean(entry.glowUp))` before the pose; Home and Result pass
  `glowUp: wearsGlowUp(progress, hero)` for P1; `fighterView.js` calls `rig.setGlowUp(wearsGlowUp(loadProgress(), id))`
  on the P1 rig; the card calls `rig.setGlowUp(true)` when `glowUpOfCard(card.id)` is a creature. Then `dressHero`
  can go. Route to T-215 or T-216.

### 3. minor (handoff, carried from round 1): Star Road step 240 still looks like the free BARE cap
- where: `src/hero/cosmetics.js`, `src/config/progress.js` `ROAD`, `src/hero/lantern/cards.js` `roadsEnd`
- what: the WP handoff line asks for another visible reward at 240 stars. It needs a new cap shape in files outside
  `owns`; the fixer lists it as deferred with that reason.
- fix: a new cap id in `HATS` with its shape in `buildLantern.js` `capGeometry`; the 240 step and `roadsEnd.items`
  point to it; `none` stays in `HATS` so old saves load; the Locker lists `none` only when the save holds it.

### 4. minor (evidence, carried from round 1): `browser.mjs` reads the hero actor before it exists
- where: `harness/evidence/T-211/browser.mjs:85` and `:98` (`T.actor().rig`)
- what: a combined run can fail with `Cannot read properties of undefined (reading 'rig')`. The game code is not at
  fault. The fixer could not edit evidence this round.
- fix: step frames until `T.actor()` is defined (cap 100) before the first read.

## Verdict
pass = true: 0 blockers, 0 majors, 4 minors (one new, optional; three carried handoffs or evidence). The round 1
major is fixed and tested. Tests 714 pass, build passes.
