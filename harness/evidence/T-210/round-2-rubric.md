# T-210 round 2: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I edited no project file.

Inputs: the T-210 row in harness/TASKS.md, DDC 6.5, 6.6, 6.7 and 6.9, the diff of the owned files, round-1-rubric.md,
try-2-fixer-notes.md, try-2-originality-critic.md, try-2-measures.json, try-2-checks.log and the try 2 renders.

My own runs:
- `npx vitest run` (full suite): 23 files, 654 tests pass.
- I did not run the build again. try-2-verify-build.log shows it passes.
- I enlarged parts of two renders in the scratchpad to judge them (not saved here).

## Result

- Rubric average: 2.83 over 18 scored items. No item at 0. Every starred item that applies scores 3. The rubric
  passes on its own rule.
- Findings: 0 blockers, 0 majors, 5 minors.
- Pass: yes.

## Round 1 findings, checked again

| Round 1 | Now | Proof |
|---|---|---|
| M-1 Tuft reads as a mushroom | Fixed. The jar is wide, with shoulders, a lid ring and two glass shine strips. At 40 px it reads as a glass jar with moss on top, not a cap on a stalk. | try-2-moments-40px-lit.png row 1, try-2-all-eight.png row 5 |
| M-2 name Dottle | Fixed. Display name is Lumbit, id stays `dottle` (creatures.js:283). | creatures.js:280-285 |
| m-1 tables not signed | Countersigned below. | this file |
| m-2 Lumbit tip outshines the face | Fixed. Tip 0.12, face dots 0.095. Face over body 2.28. At 40 px the two face dots read first. | try-2-moments-40px-lit.png row 2 |
| m-3 reduce shakes not even | Fixed. All five shakes scale by `s.reduce ? 0.3 : 1`. | motion.js diff: mossDroop, curlUp, flatOut, shardPop, holdBreath |
| m-4 shard through the block | Fixed. The shard moves back 0.7 in z in flight. The block hides it in "ko 12" and "ko 24". | try-2-strip-ko-glint-lumbit.png row 2 |
| m-5 Tuft moss muddy | Partly. `deep` is now chroma 13.8. Only the tint is over 15. The moss still looks olive under the toon light (m-1 below). | try-2-measures.json `tuft.strong` |
| m-6, m-7, m-8 | Handoffs, listed in try-2-fixer-notes.md items 3, 5 and 7. | |

## Findings

### m-1 minor: Tuft's moss still reads olive and dull at match size (items V1, T3)
- Where: `src/hero/lantern/creatures.js:223` (`moss #e3e8cf`, `deep #d5dcc2`). Render: try-2-moments-40px-lit.png row 1.
- What: under the toon light the cushion is khaki grey. Only the one `tint` lump (`lumpB`) looks green and alive. Of
  the eight creatures, Tuft has the least clear colour read. This is not a rule break: the chroma rule passes.
- Fix: put `tint` on one more lump (for example `lumpTop`), or move `moss` a little toward green at the same chroma
  (hue, not chroma). Check the 40 px render again.

### m-2 minor: Poff's originality table leaves out its closest known spore creature (item O1)
- Where: `src/hero/lantern/creatures.js` Poff `originality` (the Kirby row), try-2-originality-critic.md (Poff), DDC 6.6.
- What: Shroomish (Pokemon) is a round spore creature on stubby feet that puffs spores from the top of its head.
  Poff is a round spore ball on stubby feet with a puff hole on top. That is closer than Kirby. The renders do not
  look like Shroomish (no cap, no green spotted top, sacs on the back, two dots, lilac), so Poff passes. But the
  table does not show the check.
- Fix: replace the Kirby row with a Shroomish row: "no cap and no spotted top", "lilac with violet sacs on the
  back, not tan and green", "two light dots, no eyes or mouth". Handoff: DDC 6.6 Poff rows, the same change.

### m-3 minor: Lumbit's lit tail beads sit close to the head in some frames (item V3, light order)
- Where: `src/hero/lantern/creatures.js:306-307` (chain at `[-0.06, 1.45, 0]`, `light: true`). Render:
  try-2-moments-40px-lit.png row 2, cells 4 and 5.
- What: the tip and the lime beads make a small cluster of bright dots just above and behind the head. In those
  cells it can read as a third eye. The face dots still read first, so this is small.
- Fix: optional. Dim the chain (`light: false`, keep `tint`) so only the tip glows, or start the chain further back.

### m-4 minor: id and name differ for Lumbit (handoff, DX)
- Where: `src/hero/lantern/creatures.js:280-283`; harness/TASKS.md T-210 title; DDC 6.5, 6.6, 7.5; PRD.
- What: the code comment explains the id `dottle`. But the task title and the direction doc still say Dottle. A
  later agent that searches for "Lumbit" finds only creatures.js.
- Fix (handoff to the orchestrator): apply try-2-fixer-notes.md handoff 1 in the docs, and write "Lumbit (id
  dottle)" once in DDC 6.5. If the orchestrator keeps "Dottle", it goes to the owner as an open question.

### m-5 minor: dev page readouts still overlap with eight creatures (handoff, item T4)
- Where: `src/hero/options/page.js:310, 348` and `directions.js:505` (not owned by T-210). Same as round 1 m-6.
- Fix: try-2-fixer-notes.md handoff 7 gives the exact edits.

## Originality countersign (DDC 6.6 and 6.9)

I judged each row on the try 2 renders, not the text. Known names come from memory; I did no web search.

- [x] Tuft: pass. It reads as a jar of glow moss. No cap, no stalk, no eyes. Morelull, Bulbasaur and soot sprites
  are all far.
- [x] Lumbit, and the name: pass. A pale curled larva with a lit hooked tail; it is not any larva I know (Caterpie,
  Weedle, Wurmple, Grubbin, Wormmon all differ in colour, horns or eyes). "Lumbit" is not a name I know. The owner
  may still prefer another name; leave that open.
- [x] Poff: pass on the renders. Add the Shroomish row (m-2).
- [x] Glint: pass. A cut ice block with one shard on its back and a light line for a face. Not Carbink or Diancie.

## Rubric

N/A = the item does not apply to this WP (no screen, no text, no controls). N/A items are not in the average.

| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Kin tints from `KIN` tokens. Body and glow hexes sit in the defs, as the template asks. No raw colour in motion.js, voices.js or buildLantern.js. |
| T2 | Typography | N/A | No text drawn. |
| T3 | Colour discipline | 3 | Only the tint is over chroma 15 for each new creature (try-2-measures.json). |
| T4 | Layout and rhythm | 2 | Poses stay inside the hit box + 4 px. Dev page overlap is a handoff (m-5). |
| V1 | Coherence with the quality bar | 2 | Same toon, rim and floating hands as the starters. Tuft's moss is dull (m-1). |
| V2 | Component reuse | 3 | All four go through the template, `hands()`, `HANDS_GROUP` and the shared bead shapes. |
| V3 | Density and restraint | 3 | One signature, face, trailing part and trait each. Light order now holds (small note m-3). |
| M1 | Motion presence | 3 | Eight moments and a quirk per creature, in the strips and moment sheets. |
| M2 | Motion quality | 3 | Shared easing helpers. One reduce rule for every shake. The shard turns behind the block. |
| M3 ★ | Reduced motion | 3 | The game maps this to reduceFlashing (DDC 4.4). Shakes at 0.3, no light pulse in the dance. |
| H1 | Haptics | N/A | None in these files. |
| A1 ★ | Touch targets | N/A | No controls. |
| A2 ★ | Contrast | 3 | Body contrast 8.1 to 9.4 : 1, face over body 2.28 to 2.71 (try-2-measures.json). |
| A3 ★ | Screen reader | N/A | No controls. |
| A4 ★ | Font scale and width | N/A | No text. |
| L1 | Light theme parity | 3 | Lit and dark renders both read. |
| P1 | Performance | 3 | 8 to 11 draw calls, up to 5,632 triangles. No allocation per tick in the new moments. |
| R1 ★ | No behaviour regressions | 3 | Starter landing sounds and hull changes come from TASKS handoff lines. Tests pass. |
| U1 ★ | Tests | 3 | 654 of 654 pass in my run. Roster cases for 8 entries, one creature per earn rule, one land preset per creature. |
| C1 | Copy | 3 | Bios short and clean. Name now passes 6.9. |
| K1 | Linking | N/A | No links. |
| O1 | Originality (DDC 6.6, 6.9, owner wish) | 2 | All four pass on the renders. Poff's table misses Shroomish (m-2). |
| S1 | Silhouettes apart (DDC 2.3) | 3 | Highest idle IoU 0.667 (Poff and Glint, ratios apart). Eight different uniqueness keys. |
| L2 | Light order (DDC 2.2) | 3 | Face over body 2.28 or more for all four. |

Average: 51 / 18 = 2.83.

## Renders I judged
try-2-all-eight.png, try-2-moments-40px-lit.png, try-2-strip-ko-glint-lumbit.png. From round 1 (motion code for these
is unchanged apart from the fixes above): moments-40px-dark-reduce.png, strip-win.png, strip-quirk.png.
