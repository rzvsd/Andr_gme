# T-213 round 1, behaviour

Result: PASS. 0 blockers, 0 majors, 4 minors. Score 4.6 of 5.

How it was checked: the code of `src/ui/lanternCard.js` and the diff of `tests/menuLayout.test.js`; `npm test` (23 files,
613 of 613 pass); an own run in headless Chrome at 891x411, 2 px per css px, with eight failure and state probes.
The probe script is in the scratchpad. It ran on an own server on port 5198, stopped after the run.
Creature colours were not judged.

## Findings

1. **minor.** `src/ui/lanternCard.js:32` (`isCardLit`). A creature without a def is drawn as earned, with the bio of Bonkle.
   `kindled(state)` also names TUFT, DOTTLE, POFF and GLINT when their rule is met, but `progress.js` (`missingCards`)
   holds their card back until `card.ready`. Measured with 300 stars and the secrets found, card not in the save:
   the DOTTLE detail side says "GLOWBUG FAMILY, LIKES: thunderstorms, HIDES FROM: dusters". Those lines are Bonkle's,
   because `getHeroDef` falls back to Bonkle. The MET tint (`tintOf`) falls back the same way.
   No scene draws cards yet, and T-210 gives all four a def before T-215 opens the book, so this is not a major.
   The text test draws these cards with a full save and passes, because it does not look at whose bio it is.
   Fix: add `card.ready &&` before the `kindled` part of `isCardLit`, and one assert that `creature.dottle` with the full
   save shows its rule and not a bio.
2. **minor.** `src/ui/lanternCard.js:389` (`drawStill`). An error while a still is made stops the whole game.
   Probe: `heroLayer.snapshot` throws once, and `game.running` is false after that frame, because `Game.loop` stops on a
   render error. The clip of the card also stays on the canvas. Every other use of the hero layer goes through
   `safeRender`, which never throws into the loop. No natural cause was found: no WebGL and a lost context do not throw.
   Fix: catch the error in the `make` call of `drawStill`, log it once and return null. The card then has no picture.
3. **minor, handoff.** `src/scenes/versus/versusHeroLayer.js:264` (`snapshot`), not owned by T-213.
   A still made while the WebGL context is lost is empty, and the cache keeps it. Probe: lose the context, draw two new
   cards, restore the context, draw 5 frames: both stills still have 0 painted pixels, until the scene is left.
   Stills made before the loss stay good. Exact edit, first line of `snapshot`:
   `if (!this.isAvailable() || this.renderer.getContext().isContextLost()) return null;`
   The cache does not keep a null, so the next frame after the restore makes the picture.
4. **minor, handoff.** `src/config/progress.js:211` (`normalizeProgress`), not owned by T-213.
   `cardDates` keeps any value from the save. A date that is not a string makes `dateWords` throw ("key.slice is not a
   function"), and that stops the game when the card is opened. The other fields of the save are repaired on load.
   Only a damaged save can have this. Exact edit:
   `cardDates: Object.fromEntries(Object.entries(plain(raw.cardDates)).filter(([, day]) => /^\d{4}-\d\d-\d\d$/.test(day))),`

## What works

| Check | Result |
|---|---|
| No regressions | No file in `src/` imports `lanternCard.js` yet, so no screen changes. Full suite passes |
| `harness/research/` audits | The folder is not in this checkout, so no audit list could be walked |
| No WebGL | The card shows glass, frame and text, and the game goes on. Home also shows no creature then |
| Lost context | No error, the game goes on; finding 3 |
| Empty data (a fresh save) | Free creatures lit with "0 WINS" and no date; all other cards unlit with their rule |
| Card not in the save yet, creature earned | Lit, as DDC 7.7 asks; finding 1 is the one exception |
| Unknown hero or cap in the save | Falls back to Bonkle, no error |
| 30 cards on one screen | 15 stills made in the first frame, 0 in the next ones: no churn in the cache |
| Still and live creature on the detail side | Same place and same size |
| Cache when the scene is left | Empty, with `cardStills.clear()` in `onExit` (log of the verifier) |

The probe counted 13 calls to `snapshot` for 15 kept stills: 2 were in the cache from the probe before.
The flame of Taper over the frame is finding 1 of `round-1-rubric.md`; it is not counted again here.
Not checked: a phone, and the time of the first stills on a phone.
