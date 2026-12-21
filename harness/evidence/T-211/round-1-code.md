# T-211 round 1: code review

Reviewer: code (correctness, swarm.md section 5 rules, tests). I did not build it. I edited no project file.
Diff: `src/hero/lantern/glowups.js` (new), `src/config/progress.js`, `src/hero/lantern/motion.js`,
`src/scenes/LockerScene.js`, `tests/progress.test.js`. All are in the WP `owns` list.

## What I ran
- `npx vitest run`: 23 files, 708 tests pass (baseline 685, plus 23 new glow-up cases).
- `npx vitest run tests/progress.test.js -t "glow-up"`: 23 pass, 371 ms in all (every case under 1 s; it.each over creatures).
- A scratch script (outside the repo) that drives the Locker through the pointer path, as the tests do.
- Privacy scan of the evidence folder: no absolute path, user name or address found.

## Rule checks (swarm.md section 5)
| Rule | Result |
|---|---|
| Owned files only | Pass. The 5 changed files are in `owns`. No hot spot (main.js, build files) touched. |
| Shared file edits small | Pass. `progress.js`: one import and `switchGlowUp` (8 lines). `glowUps` was already in the state from T-212. |
| New parameters have defaults | Pass. No existing signature changed. `createMotion` gets the new `trim(on)` and `trimming` only. |
| Lint zero | Not measurable: the repo has no lint script or config. |
| Tests added | Pass. 10 wins opens, 9 does not, other wins do not (8 creatures); the 10th match win earns the card; touch rules of the switch; locked tap; on and off; hidden on preview; NOT SAVED; the trim of all 8 with reduceFlashing on and off; zone and match result unchanged. |
| Cosmetic only | Pass. No gameplay file changed. `rig.stats()` zone is the same with the glow-up on. `recordMatch` gives the same summary. |

## Findings

### 1. major: the glow-up peek and a cap or colour preview draw two rule lines on top of each other
- where: `src/scenes/LockerScene.js:131-136` (`pressGlow`) and `:172-183` (render)
- what: `pressGlow` sets `peek` but keeps `preview`. On the CAPS or COLOURS tab the switch stays visible while a locked
  item is previewed (`glowShown` hides it only on the HEROES tab). Steps: 9 wins with Bonkle, CAPS tab, tap a locked cap,
  tap GLOW-UP. Result (scratch run): `preview: "bucket", peek: true`, and the frame draws
  `LIGHT IT UP: WIN 10 DUELS WITH BONKLE` and `UNLOCKS AT 156 STARS · YOU HAVE 0` both at x 176, y 340. The title says
  BUCKET HAT, not BONKLE GLOW-UP. The count `9 / 10` sits under them.
- fix: make the two looks exclusive. At the top of `pressGlow` add `this.preview = null;` (`pick` already clears `peek`,
  so this closes the other order). Add one case to the "glow-up" describe: CAPS tab, tap a locked cap, tap `glow`, and
  expect one `LIGHT IT UP` line and no `UNLOCKS AT` line.

### 2. minor (handoff): the glow-up look shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js`, `src/ui/uiKit.js` (`renderHeroes`), `src/tower/fighterView.js`,
  `src/ui/lanternCard.js` (none owned by T-211)
- what: `wearsGlowUp` and `wearGlowUp` have callers in the Locker only. Home, Result and the match draw the plain look
  of a creature whose switch is ON. `glowUpOfCard` (the card hook) has no caller outside the tests, so a glow-up card
  still shows the plain creature. DDC 7.9 says the player switches the creature to its glow-up look, "equal in play".
  `LockerScene.dressHero` also calls the public `heroLayer.getActor` before the frame, which couples the scene to the
  layer.
- fix: the builder's handoffs 1 to 3 in `try-1-builder-notes.md` are correct and exact: an actor entry takes `glowUp`
  and `trim`, `#updateActor` calls `motion.trim` on a new boolean and `wearGlowUp(actor, Boolean(entry.glowUp))` before
  the pose; Home and Result pass `glowUp: wearsGlowUp(progress, hero)` for P1; `fighterView.js` calls
  `rig.setGlowUp(wearsGlowUp(loadProgress(), id))` on the P1 rig only; the card still calls `rig.setGlowUp(true)` when
  `glowUpOfCard(card.id)` is a creature. Then `dressHero` can go. Route to T-215 or T-216.

### 3. minor (handoff): Star Road step 240 still looks like the free BARE cap
- where: `src/hero/cosmetics.js`, `src/config/progress.js` `ROAD`, `src/hero/lantern/cards.js` `roadsEnd` (the reward
  needs files outside `owns`; `progress.js` alone cannot add a visible cap)
- what: the WP handoff line asks for another visible reward at 240 stars. Not done; the builder lists it as deferred.
- fix: the builder's proposed edit holds: a new cap id in `HATS` (with its shape in `buildLantern.js` `capGeometry`),
  the 240 step and `roadsEnd.items` point to it, `none` stays in `HATS` so old saves load, and the Locker lists `none`
  only when the save holds it.

### 4. minor: the evidence script reads the hero actor before it exists
- where: `harness/evidence/T-211/browser.mjs:85` and `:98` (`T.actor().rig`)
- what: the verifier's combined run failed once with `Cannot read properties of undefined (reading 'rig')`; the Locker
  part alone passed. The game code is not at fault: `dressHero` always gets an actor from `getActor`.
- fix: in the script, step frames until `T.actor()` is defined (with a short cap) before the first read.

## Verdict
pass = false: 0 blockers, 1 major (finding 1), 3 minors. The trim logic, the 10-win rule, the save path and the
NOT SAVED handoff are correct and tested. Finding 1 is a one-line fix in an owned file.
