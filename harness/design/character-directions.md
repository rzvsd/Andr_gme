# Character directions for Blind Duel (T-65, draft v1, 2026-12-11)

Input: `harness/research/` (audit-characters, browse-reference-sites, character-appeal, movement-feel,
webview-character-playbook). Those notes stay local (public repo); this brief carries what the build needs.
Status: draft v1, before the critic panel. The owner picks one direction on the options page.

## 1. What every direction must do (shared rules)

These hold for every fighter in every direction. A reviewer can check each one.

1. **Match size.** A fighter is 1.9 world units tall, which is 40 px on the 411 px frame (21 px per unit,
   `src/tower/towerWorld.js:16`). Design and judge at 40 px. Show 40 px and large side by side.
2. **One body class each.** Inside a direction, every fighter has a different main shape (tall wedge,
   round ball, wide block, small bean). Black-fill silhouettes of any two fighters at 40 px overlap by
   IoU 0.70 or less, and their width-to-height ratios differ by 10 % or more.
3. **One signature part** that breaks the outline, at least 25 % of the height in one direction (10 px),
   and that no other fighter in the direction has. Cosmetics never cover it.
4. **The face is a light.** No drawn mouth at match size. The face is one emissive shape (two dots, a
   slot, a ring, a flame). It is the brightest part and it is the shoot tell.
5. **One trailing part** on a bead chain (tail, ribbon, antenna, cable, flame tip). It shows facing and
   speed, and lags by the fighter's personality numbers.
6. **Light colours on black.** The main body colour has contrast 7:1 or more against the arena black
   `#05060a`. At most 3 hues per fighter. Team colour (P1 red, P2 blue) goes on the rim, the face light
   rim and the bullet, never on the whole body. A shape cue backs the colour (the team marker).
7. **Equal in play.** Speed, jump, gravity, hit box (1.1 x 1.9 u), bullet start point, bullet speed and
   colour rule, reveal times and sound loudness are the same for all. The drawn body stays inside 0.75 to
   1.25 of its height and within 3 px of the hit box centre; lean 12 degrees at most.
8. **One motion personality each** from section 2, so the four fighters of a direction feel different.
9. **Eight moments, all on the rig:** idle, run (feet or a step bob, not a slide), jump (stretch),
   land (squash), shoot (recoil pose, face flash), hit (lean and white flash), knockout (falls, trailing
   part goes limp, lies on the floor, not in it), win (one short pose with one joke).
10. **Safe for Everyone 10+ / PEGI 7.** Not human, no blood, no teeth, no skulls, nothing that looks
    scary in the dark. Shots are sparks, pellets or light, not real guns.
11. **Original.** No bean with a visor, no white face panel, no horned mask, no hooded archer, no duck,
    no known mascot shape or colour pair.
12. **Phone budget.** 20 draw calls or fewer per fighter, 6,000 triangles or fewer, no extra real lights
    per fighter, shared materials where the colour allows. No allocation in the per-frame loop.

## 2. Motion personalities (same gameplay, different feel)

From the movement research. Only the visual layer changes. Numbers are the starting values.

| | Snap | Drift | Slab | Boing |
|---|---|---|---|---|
| Idea | stops like a switch | seems to hang in the air | lands like a sack | rubber, rings |
| Squash spring k / c | 400 / 28 | 120 / 11 | 260 / 29 | 220 / 9 |
| Landing squash | 0.90 | 0.92 | 0.78, holds 2 ticks | 0.80 then 1.12 then 0.95 |
| Jump stretch | 1.10 | 1.20, holds 1.12 at apex | 1.04 | 1.20 |
| Lean at full run | 11 deg | 5 deg | 4 deg | 8 deg plus 3 % step bob |
| Shot recoil | 0.93 for 2 ticks | 0.92 for 3 ticks | 0.96 for 4 ticks | 0.88 then 1.06 |
| Trailing part spring | stiff 140 / 14 | soft 50 / 6 | damped 120 / 16 | loose 70 / 5 |
| Breathing | 1 % at 1.1 Hz | 2 % at 0.6 Hz | 2.5 % at 0.5 Hz | 1.5 % at 0.9 Hz |
| Landing dust | 3 sharp puffs sideways | 2 thin wisps up | 7 puffs in a ring | 4 puffs that pop |
| Hit lean, back in | 0.5 rad, 8 ticks | 0.6 rad, 16 ticks | 0.25 rad, 10 ticks | 0.5 rad, wobbles twice |

## 3. The directions

Each direction has four fighters, one per personality. Names are working names.

### Direction 1: Lantern Folk (the light is the character)
Small creatures built around their own light. The reveal and the character are the same thing: when a
lantern shoots, its own light flares. Warm and cool glass tints. Cosmetic slot: glass tint and a cap.

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Wick | tall wedge (candle) | flame on top that leans back when it runs | two dots under the flame | the flame tip | Snap | flame flares tall / flame goes out, a smoke wisp, then relights |
| Bulb | round ball (glass) | screw base under the body | ring filament | a short cord | Drift | slow deadpan blink / flickers off |
| Lug | wide block (iron lantern) | swinging handle on top | slot window | the handle | Slab | sets itself down with a thud / falls flat, door swings open |
| Fizz | small bean (match head) | big round match head | two sparks | spark trail | Boing | hops twice, fizzes / burns out to a black tip, wobbles |

### Direction 2: Paper Masks (cool by not trying)
Pale, soft bodies; each wears a flat dark mask with a geometric cut-out that light shines through. The
mask is the head and the signature. Deadpan by nature; the body is the clown under the still face. Oldest
skewing. Cosmetic slot: earned masks (the cut-out shape stays per fighter, only the paper colour and edge
change).

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Slot | tall wedge | tall narrow mask | one long slot | a ribbon from the mask knot | Snap | tilts the mask 10 deg / mask slips off and spins |
| Ring | round ball | round mask | a ring | two string ties | Drift | floats up 2 px and settles / folds like paper |
| Zig | wide block | wide triangle mask, point up | zigzag cut | a paper tassel | Slab | crosses arms / falls flat like a dropped book |
| Dots | small bean | small half-moon mask worn sideways | three dots in a row | a pom-pom on a string | Boing | the three dots blink in a wave / mask bounces away |

### Direction 3: Tower Critters (things in the walls)
Small tower animals simplified to rig shapes. Ears, tails and antennae are natural signatures. Eyes do the
acting. Safest for ratings; risk is "too young", so no baby proportions and no pastel-only palettes.
Cosmetic slot: the present hats (they sit between the ears or antennae).

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Gecko | tall wedge, leaning forward | long curled tail | two side eyes | the tail | Snap | tail curls into a spiral / flips on its back, tail limp |
| Moth | round ball, fuzzy | two feather antennae | two big round eyes | the antennae | Drift | wings flutter once / drifts down like a leaf |
| Owl | wide block | ear tufts and wide square body | two big round eyes, very slow blink | none on the body, a feather tuft on the head | Slab | one slow blink / tips over like a box |
| Squeak | small bean (mouse) | two big round ears | two dot eyes | long thin tail | Boing | spins on the spot / bounces, lands on its back |

### Direction 4: Wind-ups (tin toys from the attic)
Old tin toys, still running. Each has a small wind-up key as the family mark plus its own signature. The
spring rig fits the theme, so squash and stretch look right. Knockout is the best moment: the key slows, the
toy winds down and tips over, a spring pops out. Nobody is hurt because nobody is alive. Counter "childish"
with worn, slightly dented, deadpan machines. Cosmetic slot: paint and a sticker.

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Rocket | tall wedge | three fins at the base | round porthole | exhaust puff chain | Snap | a short hover / tips over, fins up |
| Drum | round ball | two drumsticks on the back | two dots | drum cord | Drift | one drum roll / rolls away and wobbles to a stop |
| Boxer | wide block (tin robot) | one antenna with a ball | slot visor (square ends, not a rounded visor) | the antenna | Slab | raises one arm, jerky / winds down, falls forward |
| Jack | small bean on a box (jack in the box) | spring neck that stretches at the jump apex | two dots | the spring | Boing | springs up and down / spring pops out, head wobbles |

## 4. How the options page shows them

- One dev page (`character-options.html`, not in the game build), on the real three.js stack.
- A tab per direction; four fighters on a stage at once.
- Buttons: IDLE, RUN, JUMP, SHOOT, HIT, KNOCKOUT, WIN, PLAY ALL (loops the eight moments).
- Toggles: LIGHTS (lit stage or black arena with the game's reveal rule: the fighter shows for 0.3 s after
  a shot and 0.5 s after a hit), SIZE (match 40 px or large), TEAM (P1 red or P2 blue rim), SILHOUETTE
  (black-fill on white, for rule 2).
- A small readout per fighter: draw calls, triangles, the silhouette IoU against the others.
- A side-by-side strip at 40 px of all four directions, so the owner can compare in one look.

## 5. Decisions taken without asking (the owner can overrule)

| Topic | Default | Why |
|---|---|---|
| Fighter size | Judge at 40 px (the real match size), not 48 px | The 48 px number is from the retired arena |
| Power | All fighters equal in play | Fair duel, no "best" pick |
| Cast | 4 per direction now; 6 at launch after the pick | Enough contrast; 2 more come from the Star Road |
| Hats | Each direction has its own cosmetic slot; Critters keep the present hats | Rule 3: cosmetics never cover the signature |
| Old fighters | Pudd, Chonk, Ninja and Vector stay until the new cast lands, then a save migration maps them | Nothing a player won is lost |
| Shots | Sparks or light pellets, same speed and a bright colour for all | Rating and fairness; the Ninja bullet breaks the "no dark bullet" rule today |
