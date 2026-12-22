# T-210 builder notes, try 1

Creature factory: Tuft, Dottle, Poff, Glint join the four starters (DDC 6.5). The roster now has 8 creatures, all ready.

## Result
- Red first: `check.mjs` failed 9 checks on the old code (try-0-baseline.log). Now 0 fail (try-1-checks.log).
- `npx vitest run`: 23 files, 651 tests pass. The build passes (built into a scratch folder, so `dist/` is not touched).
- Dev page (all eight, through the vite plugin below): 0 red readouts. No IoU over 0.70. Pairs over 0.60 have ratios more than 10 % apart.
- Voices: the loudest 50 ms of all 20 creature voices lie between -21.0 and -18.6 dB (2.4 dB). It was 4.7 dB.
- Match in the dark: the tell marks show (leaf, drop, dot, gem). A landing plays the voice of the creature that lands.

## The four (all through the template in `src/hero/lantern/creatures.js`)
| | Tuft | Dottle | Poff | Glint |
|---|---|---|---|---|
| Kin, class, side | moss, E, top | glowbug, D, back | spore, B, back | prism, A, back |
| Personality, trait | drift, pads | boing, sixLegs (3 legs a step) | snap, stubby | slab, blockLegs |
| Signature | moss crown spilling over its jar | lit tail tip hooked over its back | spore sacs on its back | tall crystal shard on its back |
| Face | three glow dots in the moss | two round dots | two soft dots | thin bright line in the crystal |
| Trailing | moss strand (4 beads) | glow segments (4 lime beads) | drift of 4 spore beads, rises | chain of cut beads (new `cut` bead) |
| Win | crownPuff (stretches) | wiggleDance (light show) | sporeRing (pops) | colourFan (thud) |
| Knockout | mossDroop (droops) | curlUp (curls into a ball) | flatOut (folds flat) | shardPop (pops) |
| Quirk | crownSlip | tailBoop | holdBreath | bestSide |
| Sounds (shot, hit, land, ko) | rustle, squelch, tap, rustle | chirp, squeak, click, buzz | pop, squeak, squelch, hiss | chime, ring, thud, ring |
| Tell mark | leaf | dot | drop | gem (new) |
| Earn | secret: any DEPOT secret | road: 80 stars | daily: 3 daily wins | variety: win with 3 creatures |
| Glow-up | tint #f6ffd8, lit bud in the moss | tint #f4ffcc, lit cheek | tint #f8eeff, lit sac | tint #eefaff, second light line |
| Body colour | #bee6ec (glass jar) | #f5f2d7 | #f6ebf6 | #e0fbfd |

Bios: in the defs, three lines each (LIKES, HIDES FROM, HABIT), 8 words or fewer.

## Choices
- Glint knockout: DDC 6.5 says "tips over (falls over)". Taper is class A and already "falls over". DDC 4.2 and
  `jokeShapeProblems` forbid one shape twice in a class. So the shard pops off its back, turns once and sticks in the
  floor; the block sits down; the light line blinks. Shape "pops". The DDC text needs this change (handoff).
- Dottle is a glow worm on six short legs, never a winged beetle: no wings, no standing on two legs.
- Poff has no cap: a smooth ball with a puff hole on top and warts, sacs at the back.
- Tuft's jar was #d4f5ec first; it was 18 from the accent colour (rule: 20). #bee6ec is pale glass blue, 22 away.
- Sizes and shapes were moved until the dev page had no red readout and every pose stayed inside the hit box + 4 px.
- Landings never sound like a shot: Taper land pop to tap, Lug land bong to thud, Fizz land tink to click.

## Engine changes (small, for the four)
- `buildLantern.js`: hull normals now count each face direction once (a flat box gets its rim at the sides; Lug's lid
  corner went from 0.08 to 0.58 sideways). Part option `flat` (cut faces) and `cs` (a colour per cut face).
  `feet.legs` (several legs per step). Shared `cut` bead.
- `motion.js`: 4 wins, 4 knockouts, 4 quirks. Legs follow the step. The Fizz smoke ring closes to a point
  (T-206 handoff). New `spores` channel: the Poff ring keeps its colour and comes home.
- `voices.js`: new marks leaf, dot, drop, gem; spark redrawn with ticks that do not cross (ink 0.92 at r 4, was 0.75 to 0.89).
- `synthAudio.js`: 9 new presets; `boost` now also trims a tone layer; puff boost 3.6; loudness inside 3 dB.
- `roster.js`: `PLANNED` is gone; the earn rules live in the defs.
- `lanternCard.js` `ROOM`: not changed; the card tests pass with all eight.

## Tests (owned files only)
- versusHeroLayer: 8 ids in the budget case; shared `cut` in the free case; new: tell mark ink at r 4 and 10 is over
  0.85 of the plain ripple; every hull grows to the side (|normal x| over 0.5 at the side edges).
- audioMusic: new case: 8 different shot sounds, no landing equals any shot.
- playerRoster: the 8-entry and earn cases already matched; they pass now.

## Name test (closest known names; no web search in this run)
| Name | Closest names | Verdict |
|---|---|---|
| Tuft | Tufty (road safety squirrel), Tuffy (Tom and Jerry mouse), Tufflet (none known) | OK: a moss jar, no animal |
| Dottle | Dottler (Pokemon, a bug), Dotty (common name), Doodle | RISK: one letter from Dottler, also a bug. Owner call |
| Poff | Poof (Fairly OddParents), Puff (the Magic Dragon), Poffin (Pokemon food, not a creature) | OK |
| Glint | Glimmet and Glimmora (Pokemon crystals), Glinda (Oz) | OK: other names, different shapes |

## Originality (DDC 6.6 rows, in each def; a critic still has to sign them)
- Tuft vs Morelull, Bulbasaur, soot sprites: moss in a jar, no cap or stalk; no animal body; pale jar, glow dots.
- Dottle vs Volbeat/Illumise, Caterpie, Wormmon: soft larva, no wings, no antenna or eye spots, no big eyes.
- Poff vs Foongus, Jigglypuff, Kirby: no cap, no ears or arms, violet sacs on the back, puff hole on top.
- Glint vs Carbink, Diancie, crystal golems: tall wedge with one shard, ice white, no eyes, no arms.

## How to run again
- `node harness/evidence/T-210/check.mjs`
- `node harness/evidence/T-210/browser.mjs [numbers|sheets|match]` (starts and stops its own server on 127.0.0.1:5187)
- `npx vitest run tests/versusHeroLayer.test.js tests/playerRoster.test.js tests/audioMusic.test.js tests/menuLayout.test.js`

## Pictures (11)
moments-large-lit, moments-large-dark, moments-40px-lit, moments-40px-dark-reduce, strip-win, strip-ko, strip-quirk,
all-eight, dev-page, match-dark-tuft-poff, match-dark-dottle-glint.
