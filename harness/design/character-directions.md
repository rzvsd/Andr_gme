# Character directions for Blind Duel (T-65, v2, 2026-12-11)

Input: `harness/research/` (kept local; the repo is public). v2 folds in the critic panel (player, design
director, platform engineer): `harness/evidence/T-65/round-1-critic-*.md`. The critique log is section 7.
The owner picks one direction on the options page.

## 1. Shared rules (every fighter, every direction)

Size and fairness
1. **Match size.** The hit box is 1.1 x 1.9 units: 23 x 40 px on the 411 px frame (21 px per unit). Judge
   every fighter at 40 px. Show 40 px and large side by side.
2. **Body zone and soft parts.** Each fighter has a body zone that fills the hit box: drawn 36 to 44 px tall
   and 18 to 30 px wide in idle. Soft parts (flame, ears, antennae, tails, ribbons, fins) may stick out by
   up to 10 px, never count for hits, and are thinner than 6 px or semi-transparent. A small body class gets
   its height back from its signature part, so it never looks harder to hit than it is.
3. **Lean and stretch.** Run and idle lean 12 deg at most. Hit lean up to 35 deg for 16 ticks or less.
   Squash and stretch between 0.75 and 1.25, back inside 0.9 to 1.1 in 12 ticks. In every pose the drawn body
   stays inside the hit box plus 4 px.
4. **Shared muzzle.** Every fighter shoots from one shared point: x 0.75 u in front of the centre, y 1.15 u
   above the feet. The bullet and the muzzle flash both start there, never from an animated hand. The face
   light sits within 0.15 u of that height. The drawing follows the simulation, never the other way.
5. **Weapon anchor.** Fighters without hands get two small floating hands (spheres), or the weapon floats at
   the muzzle. Pickup weapon models attach to that anchor.
6. **Equal in play.** Speed, jump, gravity, hit box, bullet speed, reveal times and sound loudness are the
   same for all. Only the look, motion, sound colour and moments differ.

Silhouette
7. **One body class each** inside a direction (tall wedge, round ball, wide block, small bean with a tall
   signature). Black-fill at 40 px in the fixed idle pose, aligned at the feet: IoU 0.70 or less for every
   pair, and width-to-height ratios 10 % or more apart. Also check one frame of the run.
8. **One signature part** that breaks the outline, at least 8 px (20 % of height) in one direction, unique
   in the direction, at the top or the back (not under the body). Cosmetics never cover it.
9. **One trailing part** on a bead chain (3 to 5 beads, one draw call) that shows facing and speed.

Light and colour
10. **The face is a light.** No drawn mouth at match size. The face is one emissive shape at least 4 px in
    its smaller size. Friendly shapes only: no teeth, no slits that read as angry eyes, no skulls.
11. **Light order on a reveal frame:** hit flash > bullet > face light > body > rim. The face light is at
    least 1.5 times as bright as the body.
12. **Body colour** has contrast 7:1 or more on `#05060a` **as lit in a reveal** (the reveal light, not a
    lit studio). At most 3 hues per fighter, not counting the team colour. Fighter hues stay 40 deg or more
    away from P1 red `#ff5e57` and P2 blue `#4ea3ff`; flames and glass are near-white warm or cool tints.
13. **Team signal.** A team rim at least 2 px wide, plus one shape marker for all directions: a band on the
    trailing part, solid for P1, two segments for P2. In greyscale, 19 of 20 team calls are right.

Motion and moments
14. **One motion personality each** (section 2). Personalities are mixed across body classes, so no body
    class always gets the same feel. Each pair of personalities differs by 3 px or more in at least two of:
    run lean (top shift), recoil depth, trailing part lag (tip offset at full run), hit lean.
15. **Eight moments on the rig:** idle, run (feet or a step bob, never a slide), jump, land, shoot (recoil,
    face flash, bright pellet), hit (lean and white flash), knockout, win.
16. **Knockouts are comic, not death.** The fighter stays on the spot (6 px of travel at most), lies on the
    floor (never in it), and its face light blinks once after it settles, so it is clearly "out", not dead.
    Nothing comes off that shows an undefined face. A win is short, readable at 40 px, and has one joke.

Safety, originality, budget
17. **Everyone 10+ / PEGI 7.** Not human, no blood, nothing scary in the dark (no jump scares, no lit teeth,
    no blank white mask). Shots are sparks or light pellets.
18. **Original, as a test.** For each fighter, write the three closest known characters and three
    differences from each (shape, colour, face). No bean with a visor, no white face panel, no horned mask,
    no round-eared mouse, no candle with a wax face, no duck, no hooded archer.
19. **Phone budget.** 12 draw calls per fighter as the target, 16 at most; 6,000 triangles at most. No
    `THREE.Light` per fighter: glow and rim are emissive meshes or outline colour. Per-fighter copies only of
    the materials that dim, flash or take the team colour; everything else shared. No allocation per frame.
    Everything is disposed on rebuild.
20. **Cosmetic slot.** Each direction has one slot with fixed anchors that never cover the signature.
    Earned with wins of that fighter, never random, never sold.

## 2. Motion personalities (only the visual layer changes)

Breathing and landing squash are for the menu stage; in the match the player sees run lean, recoil, trailing
lag and hit reaction, so those carry the differences.

| | Snap | Drift | Slab | Boing |
|---|---|---|---|---|
| Idea | stops like a switch | seems to hang in the air | stubborn, lands like a sack | rubber, rings |
| Run lean | 12 deg | 6 deg plus a 2 px float bob | 0 deg, upright | 8 deg plus a 6 % step bob |
| Shot recoil | 0.88 for 3 ticks | 0.92 and slides back 3 px | 0.97 plus a 7-puff floor dust | 0.85 then 1.08 |
| Trailing part | stiff, tip 3 px behind | soft, tip 10 px behind | damped, hangs down | loose, whips past and back |
| Hit lean | 20 deg, back in 8 ticks | 30 deg, back in 16 ticks | 8 deg, back in 10 ticks | 25 deg, wobbles twice |
| Jump stretch | 1.10 | 1.20, holds 1.12 at the apex | 1.04 | 1.20 |
| Landing squash | 0.90 | 0.92 | 0.78, holds 2 ticks | 0.80, then 1.12, then 0.95 |
| Squash spring k / c | 400 / 28 | 120 / 11 | 260 / 29 | 220 / 9 |
| Breathing (menu) | 1 % at 1.1 Hz | 2 % at 0.6 Hz | 2.5 % at 0.5 Hz | 1.5 % at 0.9 Hz |
| Landing dust | 3 sharp puffs sideways | 2 thin wisps up | 7 puffs in a ring | 4 puffs that pop |

## 3. The directions

Four fighters each. The tag says which one is the cool pick and which one is the odd one.

### Direction 1: Lantern Folk (the light is the character)
Small creatures built around their own light. Why can you not see them in the dark? They keep their light
shuttered and only flare it when they shoot or get hit: the reveal rule is the character. Light glass tints
(warm white, mint, lilac, pale gold). Cosmetic slot: glass tint and a small cap on a side anchor.

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Taper (odd) | tall wedge: a thin taper in a ring holder | tall pale flame on top, leans back on the run | two dots under the flame | the flame tip | Drift | flame stretches tall and does a slow curl / flame shrinks to a tiny ember that blinks once, a smoke wisp |
| Bulb | round ball of glass on a screw base | the screw base and a coil filament inside | the filament glows as a ring | a short cord with a plug | Boing | flickers on and off like a disco / buzzes, goes dim, gives one last tiny flicker |
| Lug (cool) | wide block: an iron lantern with a pale door frame | swinging handle on top | a tall window slot | the handle | Slab | sets itself down with a thud and the window glows once / tips onto its back, door swings open, light blinks |
| Fizz | small body, tall match stick: the head is the signature | big round match head | two sparks | spark trail | Snap | strikes itself on the floor, a big spark / head goes to a grey puff, it pats the puff out |

### Direction 2: Signal Masks (cool by not trying)
Soft coloured bodies; each wears a light, painted mask with one cut-out shape that light shines through. The
mask is the head and the signature. Masks are light (not dark), coloured and never plain triangle or circle
holes. Deadpan face, clown body. Cosmetic slot: earned masks (paint and edge; the cut-out stays per fighter).

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Crescent (cool) | tall wedge | tall mask with a crescent cut-out | the crescent | a long ribbon from the mask knot | Snap | tilts its head 10 deg, ribbon snaps / mask slides down over the cut-out, light goes dark, ribbon flops |
| Keyhole | wide block | broad mask with a keyhole cut-out | the keyhole | a paper tassel | Boing | does a little stomp-stomp / falls flat like a dropped book, tassel bounces |
| Star | round ball | round mask with a 5-point star cut-out | the star | two string ties | Drift | floats up 3 px and turns once / folds slowly like paper |
| Leaf (odd) | small body, tall leaf-shaped mask | the leaf mask with a stem on top | a leaf vein light | a pom-pom on a string | Slab | the stem sways while the body stays still / mask tips forward, pom-pom drops |

### Direction 3: Tower Critters (things in the walls)
Small tower animals simplified to rig shapes. Light coats (cream, sage, sand, pale lilac), round soft eyes,
no baby proportions. Keeps the present hats on an anchor between the ears or antennae. Each critter has a
different outline breaker (tail, antennae, tufts, eye bulges).

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Gecko (cool) | tall wedge leaning forward | long tail that curls up behind | two side eyes | the tail | Snap | tail curls into a spiral, it does a push-up / lands on its belly, tail flicks once, eyes blink |
| Moth | round ball, fuzzy | two big feather antennae | two big round eyes | the antennae | Drift | wings flutter once and it hovers 3 px / sits down dizzy, antennae droop, eyes blink |
| Owl | wide block | two ear tufts | two big round eyes, very slow blink | a short tail-feather fan | Slab | one very slow blink / tips over like a box, one eye opens |
| Hop (odd) | small body, tall eye bulges (tree frog) | the two eye bulges on top | the eyes | a long sticky tongue on the win only; a back toe-chain | Boing | catches a fly with its tongue / bounces once, lands on its back, legs kick |

### Direction 4: Wind-ups (tin toys from the attic)
Old tin toys, still running: worn, dented, deadpan. The key is only on Boxer (no fifth bump on every toy).
Knockout: the toy winds down and tips over, nobody is hurt because nobody is alive. Pale tin paint (cream,
pale mint, pale gold, lilac) with dents. Cosmetic slot: paint and a sticker on the body front.

| Fighter | Body class | Signature | Face light | Trailing part | Personality | Win / knockout |
|---|---|---|---|---|---|---|
| Fin | tall wedge, tin rocket | three fins at the base, nose cone | round porthole | exhaust puff chain | Boing | short wobbly hover / tips over, fins up, one puff |
| Drum | round ball, tin drum | two drumsticks crossed on its back | two dots | the drum cord | Slab | one drum roll / tips onto its side and rocks in place |
| Boxer (cool) | wide block, tin robot | the big wind-up key on its back and one antenna | a square-ended visor slot | the antenna ball | Snap | jerky raise of one arm / key slows, it winds down and falls forward, key turns once |
| Tock (odd) | small body, tall tin bird | tall crest and beak | two dots | a tail feather chain | Drift | pecks the floor twice / tips over slowly, legs up, a spring "boing" sound |

## 4. The options page

- A dev page (`character-options.html`, not in the game build) on the real three.js stack, with the match's
  scale, camera and reveal lighting (not the menu's studio lights).
- Opens on the **black arena at 40 px**: the real view. A tab per direction, four fighters on a stage.
- Buttons: IDLE, RUN, JUMP, SHOOT, HIT, KNOCKOUT, WIN, PLAY ALL.
- Toggles: LIGHTS (black arena with the reveal rule, or lit stage), SIZE (40 px or large), TEAM (P1 and P2
  in the same frame), SILHOUETTE (black-fill on white), GREYSCALE, BLIND GLANCE (a 0.3 s flash at a random
  spot, then black: can you tell who it was?).
- A compare tab: all four directions at 40 px in one strip, plus today's Pudd, Chonk, Ninja and Vector as a
  baseline row.
- A readout per fighter: draw calls, triangles, silhouette IoU against the other three (fixed idle pose,
  40 px), body contrast as lit in a reveal, size of the body zone in px. A value that breaks a rule shows red.
- All four directions are built to the same finish, so the owner judges the idea, not the build.
- Results on `window.__options`. Fixed random seed.

## 5. Decisions taken without asking (the owner can overrule)

| Topic | Default | Why |
|---|---|---|
| Size | Judge at 40 px, the real match size | 48 px was the retired arena |
| Power | All fighters equal in play | Fair duel, no "best" pick |
| Cast | 4 per direction now; 6 at launch after the pick | Two more come from the Star Road |
| Reason to switch | Wins with a fighter unlock its own cosmetic and a 2nd and 3rd win pose; the Locker shows wins per fighter | Earned, never random |
| Old fighters | Stay until the new cast lands; save version 2 maps them to the new cast | Nothing a player won is lost |
| Shots | Bright light pellets, same speed for all | Rating and fairness |

## 6. Build notes for after the pick (from the engineer critic, not needed for the options page)

The match needs: a shared muzzle constant in `towerWorld.js` (bullet and flash), a `rigStateOf()` driver with
knockout, win and respawn hooks, event bits in the replay recorder, drawing between ticks with alpha, a
dispose path in the menu hero layer, no per-shot point lights (a fixed flash pool), a save v2 migration, and
roster lists in the Locker and Home read from `ROSTER`. Several of these files belong to other threads; they
get handoff requests.

From the Home and Settings swarm: when `getSettings().reduceFlashing` (`src/config/settings.js`) is on, fighter
effects use no flicker, no white flash frames and no screen shake (a colour tint and a still pose instead).

## 7. Critique log (round 1)

| Id | Point (short) | Verdict | How |
|---|---|---|---|
| P-01 | Dark masks with circle, triangle, slot holes look like a known 18+ show | Adopted | Light coloured masks, crescent, keyhole, star and leaf cut-outs |
| P-02 | Round-eared mouse is a famous mascot | Adopted | Squeak replaced by Hop, a tree frog |
| P-03 | Candle close to a known candle creature | Adopted | Taper: thin taper in a ring holder, pale flame, no wax face |
| P-04..P-05 | Zig zigzag reads as lit teeth | Adopted | Keyhole cut-out |
| P-06 | Knockouts read as death | Adopted | Rule 16, comic knockouts with an after-blink |
| P-07 | Wins too quiet | Partly | Each win has one bigger joke; must still read at 40 px |
| P-08 | No reason to switch fighters | Adopted | Section 5, per-fighter unlocks |
| P-09..P-10 | Same body and motion grid in every direction; no cool pick | Adopted | Personalities mixed; cool and odd pick named |
| P-11 | Names are labels; Wick and Rocket collide | Adopted | Taper, Fin; the name test runs again after the pick |
| P-12 | Jack in the box is a jump scare | Adopted | Replaced by Tock, a tin bird |
| P-14 | Why is a lantern hidden? | Adopted | Direction 1 intro |
| P-13, P-15..P-20 | Smaller player points | Partly | Read by the options page review; full list in the critic file |
| D-01 | Body classes break the fair hit box | Adopted | Rule 2, body zone 36-44 x 18-30 px |
| D-02 | No light order | Adopted | Rule 11 |
| D-03 | Team signal undefined, too thin | Adopted | Rule 13 |
| D-04, D-06 | Team hues not reserved; dark themes fail 7:1 | Adopted | Rule 12, pale tints |
| D-05 | Hue count unclear | Adopted | Rule 12 |
| D-07 | Dark masks vanish on black | Adopted | Light masks |
| D-08 | Critters repeat the same outline breaker | Adopted | Tail, antennae, tufts, eye bulges |
| D-09 | Wick and Fizz same idea | Partly | Taper is tall and floaty, Fizz small and snappy with a big head; checked by IoU |
| D-10 | Key is a fifth bump on every Wind-up | Adopted | Key only on Boxer |
| D-11 | Signature under the body | Adopted | Rule 8, top or back |
| D-12 | Face lights too small, some scary | Adopted | Rule 10 |
| D-13 | Personality differences under 1 px | Adopted | Rule 14 and the new section 2 values |
| D-14 | Hit lean vs lean cap | Adopted | Rule 3 |
| D-15 | Knockouts that confuse the read | Adopted | Rule 16 |
| D-16 | 20 draw calls too many | Adopted | Rule 19: 12 target, 16 cap |
| D-17 | Rule 2 needs a setup | Adopted | Rule 7 |
| D-18 | Originality is a list, not a test | Adopted | Rule 18 |
| D-19 | Six at launch needs two more classes | Partly | Decided after the pick |
| D-20 | Page must default to the real view and be fair | Adopted | Section 4 |
| E-01 | Bullet start not equal today | Adopted | Rule 4; code fix after the pick |
| E-02 | No arms or gun defined | Adopted | Rule 5 |
| E-03 | Signature clashes with the height limit | Adopted | Rule 2, soft parts |
| E-04 | Rigs are 1.5 u, not 1.9 u | Adopted | Section 6; the options page builds at 1.9 u |
| E-05..E-07 | New body primitives, chain helper, motion numbers | Adopted | Options page builder; section 2 rewritten |
| E-08..E-10 | Thin rig driver, replay, 120 Hz | Adopted | Section 6, after the pick |
| E-11..E-12 | Leaks, shared materials, lights | Adopted | Rule 19, section 6 |
| E-13 | 7:1 fails in a dark reveal | Adopted | Rule 12, measured as lit in a reveal |
| E-14 | Save migration | Adopted | Section 5 and 6 |
| E-15 | Cosmetic slots need anchors | Adopted | Rule 20 |
| E-16..E-17 | Options page must be a real test with match lights | Adopted | Section 4 |
| E-18 | Draw-call formula | Adopted | Given to the builder |
| E-19 | Seams in other threads' files | Adopted | Section 6, handoff requests |
