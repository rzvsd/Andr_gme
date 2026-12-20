# T-210 round 1: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I edited no project file.

Inputs: the T-210 row in harness/TASKS.md, DDC sections 2, 4, 6.5 to 6.9 and 7.5, the diff of the owned files,
the 11 renders in this folder, measures.json and try-1-checks.log.

My own runs:
- `npx vitest run` (full suite): 23 files, 651 tests pass.
- I did not run the build again. try-1-checks.log shows it passes.

## Result

- Rubric average: 2.56 over 18 scored items. No item at 0. Every starred item that applies scores 3. The rubric
  passes on its own rule.
- Findings: 0 blockers, 2 majors, 8 minors.
- Pass: no. The two majors are about originality (DDC 6.6 and 6.9, and the owner wish). Both have a fix inside the
  owned files.

## Findings

### M-1 major: Tuft reads as a glowing mushroom on a stalk (originality, item O1)
- Where: `src/hero/lantern/creatures.js:230-244` (jar, cushion, spill strands). Renders: `all-eight.png` row 5,
  `moments-40px-lit.png` row 1, `dev-page.png` column 5, `match-dark-tuft-poff.png`.
- What: at 40 px and large, the moss is a wide dome with three white glow dots. The spill strands cover the jar rim and
  the jar shoulders. The pale jar shows only as a narrow stem under the dome, on two pad feet. The read is "a
  mushroom cap with glowing spots on a stalk". That is the Morelull archetype, the first row of Tuft's own
  originality table. The table says "moss in a glass jar, not a mushroom" and "no cap, no stalk legs". The render
  does not show this, so a critic cannot sign the row as true. DDC 6.5 keeps the Spore kin away from "a capped
  mushroom with eyes". Tuft now takes that look instead.
- Fix: make the jar the first read and break the cap shape. Shorten the spill strands so that the lid rim (`lid`
  colour) and the jar shoulders show all round. Let the moss spill on one side only, so the crown is not a
  symmetric dome. Flatten the cushion into lumps (lower `sc` y, more uneven lumps), not one smooth dome. Give the
  jar a glass cue, for example a lighter vertical highlight part. Keep the class E rule: the crown is wider than
  the base. Then render at 40 px again, run the dev page and the IoU matrix, and check the Morelull row again.

### M-2 major: the name Dottle fails the name test by its own precedent (originality, items O1 and C1)
- Where: `src/hero/lantern/creatures.js:269` (`name: "Dottle"`). Builder notes, name test table.
- What: the builder lists Dottler as a Pokemon bug, one letter from Dottle, and marks it "RISK, owner call". DDC 6.9
  rejected Glimbo for being close to Glimmet. Dottle is closer to Dottler than Glimbo is to Glimmet, and both are
  bugs. The owner asked for fully original creatures, and the owner cannot answer during this run.
- Fix: change only the display `name` in creatures.js. Keep the id `dottle`, so `progress.js:37` and the tests do
  not change. Pick a name that passes 6.9 (2 syllables or less, hints light, no known name as its main part). List
  the three closest known names in the try notes. Handoff: the DDC 6.5 and 7.5 text and the PRD name the creature,
  so the orchestrator updates those lines. If the orchestrator keeps the name, it must go to the owner as an open
  question, not pass silently.

### m-1 minor: the originality tables are not signed (check row open)
- Where: the T-210 check row, "a critic signs the four originality tables". No signed file is in this folder.
- Fix: a critic signs the four tables after M-1 and M-2 are fixed. Save the signed tables in this folder.

### m-2 minor: Dottle's tail tip outshines its face at 40 px (item V3, light order)
- Where: `src/hero/lantern/creatures.js:292` (`tip`, sphere 0.16, colour `light`, chroma 36). Render:
  `moments-40px-lit.png` row 2.
- What: the tip is the largest and brightest glow on Dottle. At 40 px it reads as a head. The two face dots are
  small and come second. DDC principle 1 wants the face light to be the first read. The dev page ratio passes,
  because it measures only face against body.
- Fix: make the tip smaller (about 0.12) or dimmer than `lightCore`, or make the face dots a little larger. Check
  the 40 px render again.

### m-3 minor: reduceFlashing calms some knockout shakes but not others (item M2)
- Where: `src/hero/lantern/motion.js:291` (mossDroop shake off) and `:330` (flatOut shake at 0.3) against `:314`
  (curlUp rock), `:344` (shardPop wobble) and `:429` (holdBreath strain at about 5 Hz), which do not change.
- What: DDC 4.4 does not ask for calm shakes, so this is not a rule break. But the four new creatures do not treat
  the setting the same way.
- Fix: scale the three shakes by `s.reduce ? 0.3 : 1`, as flatOut does. Or remove the reduce terms in mossDroop and
  flatOut. Pick one way for all.

### m-4 minor: Glint's shard passes through its block in the knockout (item M2)
- Where: `src/hero/lantern/motion.js:336-347` (shardPop). Render: `strip-ko.png`, row 4, cells "ko 12" and "ko 24".
- What: on its turn, the shard lies across the block for some frames and cuts through it.
- Fix: move the shard back in z while it flies (for example `g.position.z -= 0.25 * bump(t, 0, 0.62)`), or move it
  further back in x before it turns.

### m-5 minor: Tuft's moss looks muddy (items T3, V1)
- Where: `src/hero/lantern/creatures.js:224` (`moss #e3e8cf`, `deep #c9d0b2`, chroma 16.0). Renders:
  `moments-large-lit.png` row 1.
- What: under the toon light the moss reads grey olive, the dullest colour in the eight. `deep` is a second colour
  over chroma 15 next to the tint. The dev page rule allows one, so it does not fail. DDC 2.1 text allows only the
  tint. The starters have the same gap between text and rule.
- Fix: make `deep` lighter and lower in chroma (under 15), so the sage tint stays the only strong colour and the
  crown looks alive. Handoff for the orchestrator: make the DDC 2.1 text and the rule in `lanternOption.js:98-100`
  say the same thing.

### m-6 minor: dev page readouts overlap with 8 creatures (item T4, handoff)
- Where: `src/hero/options/page.js` (not owned by T-210). Render: `dev-page.png`.
- What: the numbers of neighbour columns overlap. A person cannot read the readout or see a red value in the
  picture. The builder read measures.json instead, which is fine for this round.
- Fix (handoff to the owner of page.js): at 8 or more creatures, use a smaller font or two lines per column, or a
  table under the stage.

### m-7 minor: Glint's knockout shape is not the DDC shape (handoff)
- Where: DDC 6.5 table, Glint row ("tips over, falls over"). Code: `shardPop`, shape "pops".
- What: the builder's reason holds. Taper (class A) has "falls over", and 4.2 forbids one shape twice in a class.
  The DDC text is now wrong.
- Fix (handoff to the orchestrator): change the DDC 6.5 Glint row to "the shard pops off and sticks in the floor
  (pops)".

### m-8 minor: the starters' landing sounds changed (handoff)
- Where: `src/hero/lantern/creatures.js:73, 160, 207` (Taper pop to tap, Lug bong to thud, Fizz tink to click).
- What: the T-210 handoff line asks for this, and the audioMusic test covers it. Doc text that names the old
  landing sounds is now out of date.
- Fix (handoff): update any DDC lines that name the old landing sounds.

## Rubric

N/A = the item does not apply to this WP (no screen, no text, no controls). N/A items are not in the average.

| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Kin tints come from `KIN` tokens. Body and glow hexes sit in the defs, as the template asks. |
| T2 | Typography | N/A | No text drawn. Bios follow the template. |
| T3 | Colour discipline | 2 | One strong colour besides the tint per creature (measures.json). Tuft `deep` is at chroma 16.0 (m-5). |
| T4 | Layout and rhythm | 2 | Fighting poses stay inside the hit box + 4 px (test). Dev page readout overlaps (m-6). |
| V1 | Coherence with the quality bar | 2 | Same toon, rim and floating hands as the starters. Tuft is dull and reads as a mushroom (M-1, m-5). |
| V2 | Component reuse | 3 | All four go through the template, `hands()`, `HANDS_GROUP`, the shared bead and a new shared `cut` bead. |
| V3 | Density and restraint | 2 | One signature, face, trailing part and trait each. Tuft's crown is busy. Dottle's tip outshines its face (m-2). |
| M1 | Motion presence | 3 | Eight moments and a quirk each, in `strip-*.png` and `moments-*.png`. |
| M2 | Motion quality | 2 | Shared easing helpers. Uneven reduce handling (m-3). Shard clips the block (m-4). |
| M3 ★ | Reduced motion | 3 | The game maps this to reduceFlashing (DDC 4.4). `moments-40px-dark-reduce.png` has no white hit frame. The wiggle dance has no light pulse with reduce. |
| H1 | Haptics | N/A | None in these files. |
| A1 ★ | Touch targets | N/A | No controls. |
| A2 ★ | Contrast | 3 | Body contrast 8.1 to 9.8 : 1, face over body 2.2 to 2.7 (measures.json). |
| A3 ★ | Screen reader | N/A | No controls. |
| A4 ★ | Font scale and width | N/A | No text. |
| L1 | Light theme parity | 3 | Lit and dark renders both read. |
| P1 | Performance | 3 | 8 to 11 draw calls, 496 to 5,632 triangles. No allocation per tick in the new jokes. Hull work is build time only. |
| R1 ★ | No behaviour regressions | 3 | Starter changes (hull normals, landing sounds) come from TASKS handoff lines. Tests pass. |
| U1 ★ | Tests | 3 | 651 of 651 pass in my run. New cases for tell mark ink, hull side growth and shot against landing sounds. |
| C1 | Copy | 2 | Bios are short and clean. No banned words in the diff. The Dottle name is a risk (M-2). |
| K1 | Linking | N/A | No links. |
| O1 | Originality (DDC 6.6, 6.9, owner wish) | 1 | Tuft (M-1), Dottle name (M-2), no signature yet (m-1). Dottle, Poff and Glint shapes look original. |
| S1 | Silhouettes apart (DDC 2.3) | 3 | Highest cross-class IoU 0.667 (Poff and Glint), with ratios 27 % apart. Uniqueness keys all differ. |
| L2 | Light order (DDC 2.2) | 3 | Face over body 2.2 or more for all four. Tell marks keep 0.89 or more ink at r 4. |

Average: 46 / 18 = 2.56.

## Renders I judged
all-eight.png, moments-large-lit.png, moments-large-dark.png, moments-40px-lit.png, moments-40px-dark-reduce.png,
strip-ko.png, strip-win.png, strip-quirk.png, dev-page.png, match-dark-tuft-poff.png, match-dark-dottle-glint.png.
