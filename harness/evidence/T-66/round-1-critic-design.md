# T-66 round 1 critic: design director

Doc judged: `harness/DESIGN-DIRECTION-CHARACTERS.md` v1 (DDC). Also read: `harness/design/character-directions.md` v2
(CD r1..r20), `DESIGN.md`, `~/.claude/design.md`, T-67..T-69 and T-200..T-211 in `harness/TASKS.md`,
`src/theme/tokens.js`, `src/hero/cosmetics.js`.
Lens: testable rules, a system that scales to 30+ creatures, a template an agent can follow, card and book design,
originality, contradictions with CD r1..r20.

Count: 22 points. 4 blocker, 11 major, 7 minor.

---

## D-01 Same-class silhouette rule does not scale past 2 creatures per class (blocker)
- Problem: P7 allows a same-class pair if the signatures sit on different sides (top vs back) or the "signature-only
  IoU" is 0.50 or less. There are only two sides. At 30 creatures in 6 classes (about 5 per class), at least 3
  creatures in a class share a side. "Signature-only IoU" has no definition (which pixels are the signature?).
- Why: the side rule fails by arithmetic at scale. The fallback cannot be measured, so the IoU matrix cannot go red
  for it. Look-alikes pass.
- Fix: tag every part with a role (`body`, `signature`, `face`, `soft`, `trailing`) in the def. Define
  signature-only IoU as the IoU of the black-fill masks of the `signature` parts, feet aligned, in idle. Add a
  third measure that scales: the signature bounding-box centre of a same-class pair differs by 6 px or more in x or
  y. Add a cap: 6 creatures per class at most; a 7th needs a new class decided in the doc.

## D-02 Same-class IoU 0.80 and the dropped width-to-height rule contradict CD r7 (major)
- Problem: CD r7 says IoU 0.70 or less "for every pair" and width-to-height ratios 10 % or more apart. P7 loosens the
  in-class limit to 0.80 and drops the ratio rule with no log entry. Two creatures at IoU 0.80 look alike at 40 px.
- Why: the doc says CD r1..r20 are the inputs. A silent change to a shared rule is a contradiction an agent cannot
  resolve.
- Fix: log the change as a decision (D-18: "CD r7 is amended for a roster of more than 4"). Keep the ratio rule
  across classes. Set the in-class IoU to 0.75 or less, plus D-01. Rerun the matrix on the four factory drafts
  before v1.1 to show the limits hold.

## D-03 Class F "only class with a hole" is already false (major)
- Problem: 7.2 says the class F silhouette has a hole of 4 x 6 px or more "which no other class has". Lug's
  swinging handle is a loop on top. Taper's holder has a finger ring. Both can make holes in a black fill. Coop's
  cage bars at 40 px are thinner than 1 px and alias away, so the hole may not show.
- Why: the rule that makes class F distinct fails for the starters and may fail for Coop too.
- Fix: measure holes on the `body` parts only (role tags of D-01), not on soft or signature parts. Set a minimum bar
  width of 2 px at 40 px for class F frames. Add a test: the class F body mask has one enclosed hole of 4 x 6 px or
  more; no other class has an enclosed hole of 12 px² or more in its body mask.

## D-04 Kin glass colours are not distinct; 4 of 7 are the same warm white (blocker)
- Problem: Wick "warm white", Filament "pale gold", Oil "soft amber white", Strike "gold white". At lightness 85 % or
  more, these four cannot be told apart, on a card frame or a shelf. 7.3 says a kin "shows as a word and a glass
  tint", so the tint carries meaning that the eye cannot see.
- Why: kin is the main grouping of the Lantern Book and the card frame colour. With 30+ creatures the families
  blur.
- Fix: give each kin one token in `src/theme/tokens.js` (`KIN.wick` and so on), not a word. Require CIEDE2000
  delta E of 12 or more between any two kin tokens, and 20 or more from `accent` `#5ef0b8` and both team colours.
  Add a unit test over `KIN`. If seven tints cannot meet that at high lightness, show kin as a word only and drop
  the tint role.

## D-05 Palette rules break the old palettes and collide with the UI accent (major)
- Problem: 6.7 maps palette `coral` (`#ff8a7a`, hue about 7 deg) and `sky` (`#7fd3ff`, hue about 201 deg) to tints.
  Both sit within 40 deg of a team hue, so the rule forces saturation of 25 % or less at lightness 88 % or more.
  Coral and sky become near white and look the same as `bone`. Separately, the `mint` tint and the Moss kin "pale
  mint" sit next to the one UI accent `#5ef0b8`, which DESIGN.md reserves for the primary action and selection.
- Why: P14 says nothing is lost, but a player who won "coral" gets a tint that looks like "bone". A mint creature in
  a mint selection ring loses the selection read.
- Fix: list the six tint hexes in the doc and run the hue and delta E checks on them now. Shift coral to a peach
  (hue 25 deg or more) and sky to a pale teal (hue 175 deg or less), keep the ids, and log it. Add a rule: creature
  and tint colours stay 20 or more delta E from `accent`, and the Locker selection ring has 3 : 1 contrast against
  every tint.

## D-06 "Hue" is undefined for the near-white palettes, so the hue rule tests nothing (major)
- Problem: every body hex in section 2 is near white or near grey (for example `#dfe6dc`). Their hue is noise. The
  rule "40 deg away or saturation 25 % or less" passes all of them by the saturation branch. "At most 3 hues" is also
  untestable for greys.
- Why: at 30+ creatures, colour then gives no identity at all. Every creature is pale cream on black. Identity
  rests on silhouette alone, but the doc never says so.
- Fix: say it plainly: identity comes from silhouette, signature, face light shape and kin tint, not body colour.
  Replace "3 hues" with a count of colours with saturation over 25 %: 1 at most per creature (the kin tint or one
  accent). Define "hue" only for colours with saturation over 25 %.

## D-07 Soft parts limit contradicts CD r2, and Taper breaks both (major)
- Problem: CD r2 lets soft parts stick out by up to 10 px (50 px above the feet for a 40 px hit box) and requires
  them thinner than 6 px or semi-transparent. P5 says "at most 52 px above the feet" and drops the thickness rule.
  Taper is drawn 51 px tall. "Stick out by 10 px" from what: the hit box or the body zone (which can be 44 px)?
- Why: two numbers for one rule. An agent will pick the looser one. A thick signature can then read as body and
  make a creature look bigger than its hit box.
- Fix: one rule: soft parts end at 50 px above the feet or less, each soft part 6 px wide or less at 40 px or
  opacity 0.6 or less. Measure on parts with role `soft`. Taper's flame tip is shortened by 1 px or the change to
  52 is logged as an amendment of CD r2.

## D-08 Face light "one shape" vs two dots and two sparks (minor)
- Problem: CD r10 and template field `faceLight` say one emissive shape, 4 px or more in its smaller size. Taper has
  two dots, Fizz two sparks. At 40 px each dot may be under 4 px.
- Why: the readout cannot tell whether to measure one dot or the pair.
- Fix: define a face light as one to three emissive marks; each mark 3 px or more in its smaller size at 40 px; the
  marks together 4 x 4 px or more of bounding box. Put the measured mark size in the section 2 table.

## D-09 Luminance and contrast measures have no method (major)
- Problem: P4 "face light 1.5 x the body luminance" and the 7 : 1 body contrast give no sample rule. Mean of which
  pixels? Peak? Which frame of the reveal curve? Section 2 reports 2.11 and 9.9 : 1 from the options page, which the
  doc says used a light the match does not have.
- Why: every number in the light order and contrast rows depends on the method. Two agents get two answers.
- Fix: one method in `rules.js` and the doc: render at 4 x size, take the median relative luminance of the pixels
  of parts with role `face` and of role `body`, on the frame 2 ticks after the shot tick (`setReveal(1)`), with the
  match lights (hemi 0). Contrast = (Lbody + 0.05) / (0.05 + L of `#05060a`). Re-measure section 2 in that setup
  before v1.1.

## D-10 Creature template is not precise enough to add a creature well (blocker)
- Problem: `colors: {}`, `groups: {}`, `parts: []`, `chains: []`, `feet: {}` have no schema. `signature`, `faceLight`,
  `trailing` are free text, so no test can tie them to geometry. `sounds` are free text. Nothing says which
  starter to copy for which body class. There is no rule that stops two creatures sharing the same class,
  personality and signature side.
- Why: the template is the scaling tool for 30+ creatures. A free-text template gives 30 agents 30 readings.
- Fix: write the full schema with types and one complete worked example (Bulb) in the doc. Parts carry `role` and
  `prim`. `signature` names the part ids with role `signature`. Add a uniqueness key and a test: no two creatures
  share (bodyClass, signature side, personality); 6 x 2 x 4 = 48 slots, enough for the growth target. Add a
  starting point per class ("class B: copy Bulb, then change ..."). List the allowed sound presets by name.

## D-11 Crinkle shares Bulb's class and signature side (major)
- Problem: Crinkle (class B, folded ribs and a top hook) and Bulb (class B, screw cap on top). Both signatures sit on
  top. Ribs sit inside the outline, so they do not break it by 8 px; only the hook can.
- Why: the first factory creature already fails the side rule and relies on the undefined fallback of D-01.
- Fix: move Crinkle's signature to the back (a folded paper fin or a back tassel loop that breaks the outline by
  8 px), or move Crinkle to class E. Rerun IoU against Bulb and Lug (Bulb vs Lug is already the closest pair, 0.63).

## D-12 The card ratio 5 : 7 matches the standard trading card size (blocker)
- Problem: 7.8 sets a "tall rounded card (ratio 5 : 7)". The common trading card is 63 x 88 mm, ratio 0.716. 5 : 7 is
  0.714. The same shape, rounded corners, a framed art window and a name line is the base layout of the known card
  games. P13 bans "any layout of a known trading card game".
- Why: the silhouette of the card is the strongest cue of all. The ban and the spec contradict.
- Fix: make the card a lantern window in shape, not a card: an arched top (half circle on the top edge), a flat
  base, ratio 3 : 4. Art fills the arch; the name sits on the base plate, below the glass, not on a banner above
  the art. Add the shape as a render to the doc and a test of the aspect ratio in `lanternCard.js`.

## D-13 Kin-coloured frames repeat the colour-per-type frame of a known card game (major)
- Problem: "a thin frame in the kin's glass colour". With 7 kin, the frame colour is a type code, the pattern of a
  known franchise's card frames. P13 bans type icons, but a colour code is the same idea without the icon.
- Why: originality, and D-04 shows the colours do not even read apart.
- Fix: one frame colour for every card (the `structure` grey `#8fa3bf` at low alpha, or a pale brass token). The
  kin shows only as a word on the base plate. The glass behind the creature may take the creature's own light
  tint, which is per creature, not per kin.

## D-14 Finishes Plain, Gilt, Glow are a rarity ladder with a foil effect (major)
- Problem: three tiers, the top tier with an animated shimmer on the frame edge. That is rarity plus holo foil
  under new names. P13 bans "rarity symbols" and "a holo rainbow"; the finish does the same job.
- Why: the doc says finish shows difficulty, not power, but players read a shiny edge as rare. Restraint also: an
  animated edge in a grid of 30+ cards is noise, and DESIGN.md allows full saturation only for bullets, hits and the
  primary button.
- Fix: keep two finishes at most (Plain, Gilt). Gilt is a still 2 px edge in a token colour with saturation 40 % or
  less. No animation in the grid. Glow, if kept, plays only on the opened card, period 3 s or longer, alpha change
  0.15 or less, and is a still gradient with reduceFlashing. Put the exact values in the doc.

## D-15 The card "fun line" is a tagline, which DESIGN.md bans (minor)
- Problem: the card front has "one fun line (12 words at most, original)". DESIGN.md: "No help text, control hints,
  taglines or meta text on any screen."
- Why: direct contradiction with the repo design file, which wins where more specific.
- Fix: drop the line from the front. If kept, put it only on the turned detail side, and log the exception in the
  decisions table with the reason. 30+ original lines also need a copy owner and a banned-word lint.

## D-16 Card and book have no layout spec, so hierarchy is left to the builder (major)
- Problem: no sizes, positions or type tokens for the card front, the detail side, the book shelves or the grid.
  The 411 px tall frame holds tabs, back control and shelves. At 30+ creatures and 60+ cards nothing says how the
  book scrolls (per shelf sideways, or the whole page up and down).
- Why: the reviewer has nothing to check against; C15 only checks targets and overlap.
- Fix: add a wireframe per screen at 891 x 411 with sizes: card in grid (for example 88 x 117 px for 3 : 4), name
  in `TYPE.t2` caps with `trackingPx()`, nothing under 11 px; detail card height 300 px or more. One scroll axis
  for the book: vertical through shelves, each shelf one row, scrolling sideways with snap. Name the primary
  control of the book (none, BACK is secondary), and say so as a DESIGN.md exception.

## D-17 Kindled creatures shown "lit, in idle" in the book breaks the budget at scale (major)
- Problem: 7.6 shows every kindled creature lit and in idle. At 30 creatures that is 30 live rigs (up to 480 draw
  calls) on one shared WebGL layer. 7.8 already caches card renders for this reason, but the creature shelf does not.
- Why: phone budget P10 and C17.
- Fix: shelves show cached still renders, made once per creature and tint, like cards. Only the selected creature
  plays idle live. Add a check: the book draws one live rig at most (log in T-207 evidence).

## D-18 Result-screen card moment competes with REMATCH and has no timeline (major)
- Problem: DESIGN.md: Result has one main action, REMATCH, the brightest thing on screen. The doc adds a sliding,
  lighting, turning card, a "+2 MORE" link and a book entry card. It does not say where the card sits, what "a tap
  skips" covers (does a tap on REMATCH during the reveal start the rematch or only skip?), or how 1.2 s splits.
  DESIGN.md also says reveals flicker for 300 ms.
- Why: a glowing card in motion is brighter than the primary button for 1.2 s. A swallowed REMATCH tap is a dead
  button (BUG-023 family).
- Fix: give the timeline: slide in 250 ms, light up 300 ms, turn 300 ms, settle 150 ms, total 1,000 ms, ease out.
  The card's peak luminance stays below the REMATCH glow. A tap on REMATCH always starts the rematch at once; a tap
  on the card skips it. The card sits in the loser half or under the stat tiles, never over REMATCH. "+2 MORE" is a
  48 x 48 px target. With reduceFlashing: no flicker, no light-up flash, a 400 ms fade.

## D-19 Moment, daily and secret card art is undefined and costs one illustration per card (minor)
- Problem: "show the scene of the moment with the player's equipped creature". There are about 20 moment and daily
  cards and 6+ secret cards. No scene list, no template.
- Why: either every card gets custom art (scope out of Phase C) or the builder improvises (inconsistency).
- Fix: one template for non-creature cards: the equipped creature's win pose, one prop mesh from the map or moment
  (a crate, a bell, a lamp), and the card title in caps. List the prop per card in the card table of T-208.

## D-20 Flicker frequency is capped only with reduceFlashing on (major)
- Problem: Bulb's disco win, Taper's flame, Fizz's sparks and the Bulb knockout "flicker" with no rate. Only the
  reduceFlashing row has a number (0.8 Hz). On the card detail the win pose plays at large size.
- Why: a large, fast dark-to-light flicker is a photosensitivity risk for every player, not only for those who
  found the setting (WCAG 2.3.1: no more than 3 flashes per second).
- Fix: add to P11: with the setting off, any light that changes by more than 50 % of its range changes 3 times per
  second or less. Add a unit test on the motion flicker terms. Give each joke its rate (for example Bulb disco 2 Hz
  for 1.6 s).

## D-21 Vague words that no test can judge (minor)
- Problem: "slow shimmer", "soft", "short", "readable at 40 px", "comic", "at least as alive" (C16), "a thin colour
  fan", "a thin pale-gold edge", "slow pulse of 0.4 amplitude" (0.4 of what?), "one run frame" (which?).
- Why: the harness rule is that "done" means checks pass. These phrases cannot fail.
- Fix: replace each with a number or a named render. Examples: "readable at 40 px" = 4 of 5 people name the joke
  from a 40 px clip in a blind test, or the owner's yes on the 40 px render; "one run frame" = run phase 0.25 of the
  stride; "0.4 amplitude" = emissive intensity 0.6 to 1.0; C16 = owner picks the creature over Pudd or calls it even
  in 3 of 4 side-by-side pairs.

## D-22 Doc housekeeping and earn list mismatch (minor)
- Problem: section 7.7 is missing (7.6 then 7.8). Rubric items run C15, C18, C19, C16, C17. P12 lists "bot rank" and
  "daily goals" as earn ways; 7.5 and the template enum (`free | road | wins | daily | secret`) do not. DESIGN.md
  still names the hero-lab fighters and `characterDef.js` as the theme, and no WP owns updating it at cutover.
  Evidence folders are off by one (T-209 saves to `T-208/`, T-210 to `T-209/`, T-211 to `T-210/`).
- Why: small mismatches send agents to the wrong file or the wrong enum.
- Fix: renumber 7.8 to 7.7, sort the rubric, align P12 and the enum (add `rank` or remove it from P12), add
  `DESIGN.md` (Theme and Look lines) to the owns list of T-211, and fix the evidence folder names in TASKS.md.

---

## What holds up
- P2 and P3 (equal play, shared muzzle) are tied to unit tests with exact numbers. Good.
- The motion table, limits and the eight moments are concrete and testable.
- Unlit lanterns in place of black-fill quiz pictures, and no packs, draws, trades or streaks: the right calls.
- The budget rules (cached card canvases, one live pose) are the right instinct; D-17 asks to apply them to shelves.
