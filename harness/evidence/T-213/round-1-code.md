# T-213 round 1, code review

Result: FAIL. 0 blockers, 2 majors, 3 minors.

How it was checked: read `src/ui/lanternCard.js` and the diff of `tests/menuLayout.test.js` against DDC 7.7 and the WP
row. Own Node script over the real rigs (all vertices at every tick of the win) and an own run in headless Chrome at
891x411, 2 px per css px. Full suite 613 of 613, `npm run build` passes. Creature colours were not judged.

## Findings

1. **major.** `src/ui/lanternCard.js:294` (`cardBox`) with `:418` (`cardRig`), picture `round-1-code-live-taper.png`.
   On the opened TAPER card the live win leaves the card: the beads at the tip of the flame cross the brass frame and
   stand outside it. The hero layer lies over the 2D canvas, so nothing clips it. In 21 of 80 samples over 4 s the rig
   covers the edge zone (5 px inside the card edge); the most is 167 device px. By geometry the beads go 8.1 css px past
   that zone at 264 px and 6.8 at 225 px, so about 3 and 2 px outside the card. Bonkle, Lug and Fizz stay inside.
   Cause: `unit` is sized for a still 2.8 units high (tick 42), but the live win goes higher later (tick 91).
   The test "stands the live creature inside the glass" checks only the hit box height (`HERO_RIG_HEIGHT_UNITS`), not
   the drawn rig, so it passes.
   Fix: on the detail side of a creature card use a larger height divisor (about 3.0, measure it), and let the test
   step the win of every creature with `createMotion` and check its vertices against the arch.
2. **major.** `src/ui/lanternCard.js:294` (`cardBox`) and `:159` (`PROP_SHIFT`), picture
   `round-1-rubric-taper.png`. Confirms rubric finding 1 from the geometry. With Taper equipped, the flame on a lit prop
   card goes past the inside of the gold edge: 4.9 css px at 88 px and 8.1 at 225 px (detail side). `cardBox` limits by
   width and height, not by the arch, and the prop layout moves the creature 0.53 units left, under the curve.
   Fix: limit `unit` by the arch for prop cards too, and check every creature (not only the default one) in the test.
3. **minor.** `src/ui/lanternCard.js:278` and `tintOf` at `:246`. A card with `ready: false` gets Bonkle's data, because
   `getHeroDef` gives Bonkle for an unknown id. Proved: with one DEPOT secret found, the detail side of TUFT says
   "LIKES: thunderstorms, HIDES FROM: dusters, HABIT: hums when it thinks". T-214 can run before T-210 adds the defs.
   Fix: read the bio and the tint only when `card.ready`; else leave the bio out and use `KIN[kin]` for the tint.
4. **minor.** `src/ui/lanternCard.js:156` (`STILL_UNITS.creature` 2.1). The still ends 1.05 units from the middle, but a
   spark of Fizz's win reaches 1.28 units at tick 42, so one spark is missing on his card. The cut is clean, no half
   spark. Fix: nothing is needed for the look; if the spark should show, widen the still and size it inside the arch.
5. **minor.** `tests/menuLayout.test.js` (text test). It paints the TUFT card lit with the wrong bio and passes, as it
   looks only for `undefined`, `NaN`, `null` and `?`. Fix: with finding 3, add one case for a card that is not ready.

## Checked and fine
- Owned files only: `src/ui/lanternCard.js`, `tests/menuLayout.test.js` and the evidence folder. No hot spot touched.
  The new options of `drawCard` have defaults. The project has no lint script.
- Cache: LRU order, 24 stills and 24 MB, `close()` on evict and on `clear()`, null without WebGL is not kept.
- A prop is in the hero scene only for its still, above the live view, and it is freed also when the still throws.
- `isCardLit` follows `kindled`; `cardFinish`, `cardProgress` and `cardHints` come from `cards.js`, no second rule table.
- Ratio and arch, 11 px text, finishes, reduceFlashing and one prop mesh per `CARD_PROPS` id have tests that run fast.
- Evidence: no user name, home path or local network address; 12 pictures with this one.
