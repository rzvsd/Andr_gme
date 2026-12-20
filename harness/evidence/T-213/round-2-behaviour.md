# T-213 round 2, behaviour

Result: PASS. 0 blockers, 0 majors, 3 minors (2 are handoffs). Score 4.8 of 5.

How it was checked: the code of `src/ui/lanternCard.js` and the diff of `tests/menuLayout.test.js`; an own full run of the
suite (23 files, 621 of 621 pass); an own run in headless Chrome at 891x411, 2 px per css px, with 10 state and failure
probes; an own Node script over the rigs with every cap. The scripts and pictures are in the scratchpad. The run used an
own server, stopped after it. `npm run build` was not run again: the verifier log of try 2 has exit 0.
Creature colours and parts were not judged.

## Round 1 findings
| Round 1 | Now |
|---|---|
| 1: a creature without a def shows the bio of Bonkle | Fixed. TUFT, DOTTLE, POFF and GLINT show their own rule, are not lit and give no live rig |
| 2: an error in a still stops the game | Fixed. The error is logged once, the game goes on, and `snapshot` is not called again. Kept stills stay. After the scene is left, new stills are made again |
| 3, handoff: an empty still after a lost WebGL context | Still open, finding 1 |
| 4, handoff: a bad date in the save stops the game | Still open, finding 2 |

## Findings
1. **minor, handoff.** `src/scenes/versus/versusHeroLayer.js:264` (`snapshot`), not owned by T-213.
   A still made while the WebGL context is lost is empty, and the cache keeps it. Probe: lose the context, draw a card,
   restore the context, draw 5 frames: the still has 0 painted pixels. After `cardStills.clear()` it is good again.
   Exact edit, in place of the first check of `snapshot`:
   `if (!this.isAvailable() || this.renderer.getContext().isContextLost()) return null;`
   The cache does not keep a null, so the next frame after the restore makes the picture.
2. **minor, handoff.** `src/config/progress.js:211` (`normalizeProgress`), not owned by T-213.
   `cardDates` keeps any value from the save. A number as a date makes `dateWords` throw ("key.slice is not a function"),
   and a render error stops the game when that card is opened. Only a damaged save can have this. Exact edit:
   `cardDates: Object.fromEntries(Object.entries(plain(raw.cardDates)).filter(([, day]) => /^\d{4}-\d\d-\d\d$/.test(day))),`
3. **minor.** `src/ui/lanternCard.js:285` (`cardRows`) and `:328` (`counted` in `drawCard`). A creature without a def whose
   rule is already met shows a full bar on an unlit card: GLINT says "LIGHT IT UP: WIN WITH 3 CREATURES, 3 / 3" over an
   empty glass. It looks like a broken unlock. Only a player who meets the rule before T-210 can see it, and no scene
   draws cards yet. T-215 comes after T-210, so this goes away without an edit if T-210 gives all four a def.
   Fix, if a creature can still be without a def when T-214 or T-215 ships: do not draw cards with `ready: false`.

## What works
| Check | Result |
|---|---|
| No regressions | No file in `src/` imports `lanternCard.js` yet, so no screen changes. Full suite passes |
| `harness/research/` audits | The folder is not in this checkout, so no audit list could be walked |
| Error in the WebGL draw of a prop still | The prop leaves the scene, the actors show again, the canvas keeps its size, and the live win draws after it |
| No WebGL | Glass, frame, text and count show; the game goes on |
| New creature, cap or paint | A new still each time, never the old look |
| 24 grid cards and two opened ones | 20 stills in the first frame, 0 in the next five |
| All 40 ready cards on one page, lit and unlit mixed | 22 stills, 0 made again: no churn in the cache |
| Caps on prop cards | 4 creatures with each cap, 48 to 264 px: the win still stays inside the gold edge. The tests only cover the default cap |
| Unknown hero, cap and paint | Falls back, no error |
| Cache when the scene is left | Empty, with `cardStills.clear()` in `onExit` |

Not checked: a phone, and the time of the first stills on a phone.
