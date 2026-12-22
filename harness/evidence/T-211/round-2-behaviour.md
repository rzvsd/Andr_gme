# T-211 round 2, behaviour review

Reviewer: behaviour (did not build). Branch claude/festive-wiles-c20464, HEAD a2f5934 plus the working tree diff.
Score: 4.6 / 5. Pass: yes (no blocker, no major).

## What I ran
| Check | Result |
|---|---|
| `npx vitest run` (full suite) | 23 files, 714 tests pass (round 1: 708) |
| `npx vite build` into a scratch outDir | pass (chunk size warning only) |
| Scratch probe in headless Chrome, 844x390, the T-211 `vite.mjs` server on port 5187, scripted 60 Hz clock, real pointer events (script and log in the scratchpad, not here) | results below |
| Privacy scan of the T-211 text evidence | only the loopback address in `vite.mjs` and `browser.mjs`, as the run rules ask |

`harness/research/` does not exist in this worktree, so there is no audit list to replay. I replayed the Locker actions
that were there before T-211: BACK, DONE, the three tabs, pick, locked preview, the seen list on exit.

## Probe results
| Path | Result |
|---|---|
| Failed save (setItem throws), tap the open switch | NOT SAVED ON THIS PHONE shows, the switch says ON, the rig wears the look. Leave and come back with storage working: OFF and the plain look. Only the expected storage warnings in the console. |
| BACK in the middle of a trim | Menu opens, no error. The Home actor is plain (handoff, finding 2). Back in the Locker: ON, rig on, no trim left over. |
| Open switch on Bonkle, pick Lumbit (3 wins) | The switch shows the lock and `3 / 10`. A tap shows `LUMBIT GLOW-UP` and `LIGHT IT UP: WIN 10 DUELS WITH LUMBIT` (A-13 name holds) and saves nothing. Pick Bonkle again: ON, rig on, `glowUps` still `["bonkle"]`. |
| HEROES tab, a locked creature previewed | The switch is disabled; a tap on its place changes nothing (no peek, no save). |
| Switch on, then CAPS, COLOURS, DONE | Look stays on, DONE goes to the menu. |
| Garbage save (`glowUps` a string, `heroWins.bonkle` a string) | Loads; `glowUps` is `[]`; the switch shows `0 / 10`. |
| Round 1 major (cap preview then the locked switch) | Fixed: `pressGlow` clears `preview` first (LockerScene.js:134). Covered by new tests and `try-2-locker-cap-then-glow.png`. |
| Round 1 minor 5 (second tap in the first 0.25 s) | Fixed for taps on different frames (tests at tick 5 and 20, reduceFlashing on and off). See finding 1 for two taps in one frame. |
| Round 1 minor 4 (`getActor` outside the guard) | Fixed: `dressHero` wraps it in try/catch (LockerScene.js:261-268). |
| Gameplay numbers | No file under `src/tower/`, nor `rules.js`, `creatures.js`, `rigState.js`, in the diff. `trimT` starts at -1 and only the Locker calls `trim`, so a match never enters the trim branch. The test "changes no gameplay number" covers the body zone of all 8 and the match summary. |
| Unlock rule | `it.each` over the roster: opens at 10 wins with that creature, not at 9, not with other wins (tests/progress.test.js:799). IoU at 40 px: 0.992 or more for all 8 (`iou.json`). |

## Findings

### 1. minor: two taps on the open switch in one frame show the ON look for 0.25 s on an OFF rig
- where: `src/scenes/LockerScene.js:132-144` (`pressGlow` sets `trimTo`) and `:256-263` (`dressHero`);
  `src/hero/lantern/motion.js:1332-1345` (`trim`, `s.trimFrom = running ? s.trimTo : !on`).
- what: both taps land before one render. The save ends OFF and `trimTo` is `false`, so the next frame calls
  `trim(false)` on a rig that shows OFF. A new trim sets `trimFrom = !on = true`, and `apply` swaps the rig to ON for
  the first 15 ticks, then back to OFF. Probe: look per frame `111111111111111000...`, saved `[]`. A real phone needs two
  taps inside about 16 ms (or a hitch frame), so it is rare, and the light still dips with no flash.
- fix: take the start look from the rig, not from `!on`. For example in `dressHero`:
  `if (trimTo !== null && actor.rig.state.glowUp !== trimTo) actor.motion.trim(trimTo);` (no trim when the look does not
  change), or give `trim(on, from)` the rig's current `glowUp` and set `s.trimFrom = running ? s.trimTo : from`.

### 2. minor (handoff, files not owned): the glow-up look shows only in the Locker
- where: `src/scenes/versus/versusHeroLayer.js` (`#updateActor`), `src/ui/uiKit.js` (`renderHeroes`),
  `src/tower/fighterView.js`, Home and Result scenes, `src/ui/lanternCard.js`.
- what: with GLOW-UP ON the Home actor `home-p1` has `glowUp: false` (probe). Result, the match and the card stills are
  plain too. `glowUpOfCard` has no caller yet.
- fix: builder handoffs 1 to 3 in `try-1-builder-notes.md`, as written: the hero layer takes `glowUp` on an actor entry
  and calls `wearGlowUp(actor, Boolean(entry.glowUp))` before it poses; Home and Result pass
  `glowUp: wearsGlowUp(progress, hero)` for P1; the match calls `rig.setGlowUp(wearsGlowUp(loadProgress(), id))` on the
  P1 rig; the card uses `rig.setGlowUp(true)` when `glowUpOfCard(card.id)` is a creature. Then
  `LockerScene.dressHero` can go.

### 3. minor (handoff, files not owned): Star Road step 240 still gives NO CAP
- where: `src/hero/cosmetics.js` (`HATS`), `src/hero/lantern/buildLantern.js` (`capGeometry`),
  `src/hero/lantern/cards.js` (`roadsEnd`), `ROAD` in `src/config/progress.js`.
- what: the TASKS handoff line asks for a visible reward there. It needs files T-211 does not own.
- fix: the builder's proposed edit (Deferred in `try-1-builder-notes.md`) in one WP that owns all four files; keep
  `none` valid for old saves.

## Score
4.6 / 5. Every Locker action and failure path I tried works, the round 1 major and the in-scope minors are fixed, the
tests and the build pass. Off 0.4 for finding 1 (a rare look pop) and because the glow-up is not yet seen outside the
Locker (handoff).
