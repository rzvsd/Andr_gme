# T-210 round 3: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I edited no project file.

Inputs: the T-210 row in harness/TASKS.md, gates.md sections 2 and 3, round-2-rubric.md, try-3-fixer-notes.md,
the diff of the owned files (creatures.js, synthAudio.js, audioMusic.test.js, versusHeroLayer.test.js), report.md.

My own runs:
- `npx vitest run` (full suite): 23 files, 669 tests pass, exit 0.
- Fresh renders of try 3 (a scratch copy of browser.mjs `sheets`, served by vite.mjs on 127.0.0.1:5187, server
  stopped by the script): the 40 px lit sheet, the 40 px dark reduce sheet and the all-eight sheet. Console errors: none.
  I kept the pictures in the scratchpad (picture budget). No picture proves a finding, so none is saved here.
- Privacy scan of this folder for the user name, home paths, local IPs and AppData: one hit (M-1 below).

## Result

- Rubric average: 2.89 over 18 scored items. No item at 0. Every starred item that applies scores 3. The rubric
  passes on its own rule.
- Findings: 0 blockers, 1 major (privacy in an evidence file, not a rubric item), 4 minors.
- Pass: no, only because of M-1. The fix is one text edit in this folder.

## Round 2 findings, checked again

| Round 2 | Now | Proof |
|---|---|---|
| m-1 Tuft moss olive and dull | Better. Two lumps now carry the kin tint (`lumpTop`, creatures.js:240) and `moss` moved toward green (creatures.js:224). At 40 px the cushion reads as grey green moss. It is still the least vivid of the eight (m-1 below). | scratch render, 40 px lit row 1 |
| m-2 Poff table misses Shroomish | Fixed. creatures.js:361 has the Shroomish row. | creatures.js:361 |
| m-3 Lumbit tail beads read as a third eye | Fixed. The chain is `tint`, not lit (creatures.js:301-303). Only the tip glows. The face dots read first in every cell. | scratch render, 40 px lit row 2 |
| m-4 id and name differ for Lumbit | Handoff, still open (try-3-fixer-notes.md handoff 1). | m-2 below |
| m-5 dev page readouts overlap | Handoff, still open (handoff 2). | m-3 below |

New since round 2, checked: Poff hit voice `pfft` (synthAudio.js), the case "no two creatures share a hit sound"
(audioMusic.test.js), and the faster tell-mark and pose cases (versusHeroLayer.test.js). All pass in my run.

## Findings

### M-1 major: the try 3 build log holds the Windows user name and a home folder path (privacy, public repo)
- Where: `harness/evidence/T-210/try-3-verify-build.log` lines 6 to 68 (every output line of the build).
- What: the build ran with `--outDir` in the session scratchpad, and vite printed each output file with the full
  absolute path. That path starts with the home folder and holds the Windows user name. The orchestrator rule says
  never write the Windows user name or a home folder path in any evidence file. Earlier evidence files are
  force-added to git (885 tracked files under harness/evidence), so this log would go into the public repo.
  try-1-verify-build.log and try-2-verify-build.log have no such hit.
- Fix: in this WP's folder, replace the absolute out folder in that log with `<scratch>/` (for example a sed over
  the file), or run the build again with a relative `--outDir` outside the repo and save only the summary lines
  ("built in ...", the chunk warning, exit code). Then scan the folder again for the user name and `Users/`.

### m-1 minor: Tuft is still the least vivid of the eight (items V1, T3)
- Where: `src/hero/lantern/creatures.js:224` (`moss #d8ebd5`, `deep #d0ddc5`). Render: 40 px lit, row 1 (scratch).
- What: the change helps. The two tint lumps are green and the cushion reads as moss, not khaki. Next to Lumbit
  and Poff, Tuft still looks a little flat under the toon light. It is not a rule break: the chroma rule passes.
- Fix: optional. Put `tint` on `lumpTop2` too, or keep it as is and judge it again in the phase panel.

### m-2 minor: docs still say Dottle and Kirby (handoff to the orchestrator)
- Where: DDC 6.5, 6.6, 6.7, 7.5; PRD; harness/TASKS.md T-210 title. Not owned by T-210.
- What: the code says Lumbit (id dottle), Poff's table says Shroomish, Poff's hit is `pfft`, Tuft's colours changed.
  The docs do not show this yet.
- Fix: apply try-3-fixer-notes.md handoff 1 as written.

### m-3 minor: dev page readouts overlap with eight creatures (handoff, item T4)
- Where: `src/hero/options/directions.js:505`, `src/hero/options/page.js:310, 348`. Not owned by T-210.
- Fix: try-2-fixer-notes.md item 7 (the same edits vite.mjs applies to the served copy).

### m-4 minor: evidence pictures over the budget (18 PNG files, budget about 15)
- Where: `harness/evidence/T-210/*.png`.
- What: try 1 pictures that try 2 replaced are still here (dev-page.png, moments-large-lit.png,
  try-1-verify-dev-page.png, try-1-verify-moments-large-lit.png).
- Fix: try-3-fixer-notes.md handoff 4: drop the superseded pictures before the commit.

Deferred, not a finding: knockout voices shared (Lumbit `buzz` = Bonkle, Poff `hiss` = Taper). The shared `kill`
blow plays first and the round ends, so who fell is clear. It goes into DDC 6.5 by handoff 1.

## Rubric

N/A = the item does not apply to this WP (no screen, no text, no controls). N/A items are not in the average.

| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Kin tints from `KIN`. Body and glow hexes sit in the defs, as the template asks. No raw colour in motion.js, voices.js or buildLantern.js. |
| T2 | Typography | N/A | No text drawn. |
| T3 | Colour discipline | 3 | Only the tint is over chroma 15 per new creature. New Tuft colours are C 13.3 and 13.4. |
| T4 | Layout and rhythm | 2 | Poses stay inside the hit box. Dev page overlap is a handoff (m-3). |
| V1 | Coherence with the quality bar | 2 | Same toon, rim and floating hands as the starters. Tuft still the flattest (m-1). |
| V2 | Component reuse | 3 | All four through the template, `hands()`, the shared bead shapes and voice presets. |
| V3 | Density and restraint | 3 | One signature, face, trailing part and trait each. Lumbit's tail no longer competes with the face. |
| M1 | Motion presence | 3 | Eight moments and a quirk per creature in the sheets. |
| M2 | Motion quality | 3 | Shared easing helpers, one reduce rule for every shake. |
| M3 ★ | Reduced motion | 3 | Dark reduce sheet: shakes small, no light pulse. |
| H1 | Haptics | N/A | None in these files. |
| A1 ★ | Touch targets | N/A | No controls. |
| A2 ★ | Contrast | 3 | Face over body 2.28 (Lumbit) to 2.71 (Tuft) after the colour change (try-3-fixer-notes.md). |
| A3 ★ | Screen reader | N/A | No controls. |
| A4 ★ | Font scale and width | N/A | No text. |
| L1 | Light theme parity | 3 | Lit and dark sheets both read. |
| P1 | Performance | 3 | No new draw call or per-tick allocation in try 3. The chain lost its light, not gained parts. |
| R1 ★ | No behaviour regressions | 3 | 669 of 669 pass. Each creature keeps its own hit and land voice. |
| U1 ★ | Tests | 3 | 669 pass in my run. New case: no two creatures share a hit sound. Slow cases now under 1 s each. |
| C1 | Copy | 3 | Bios short and clean. |
| K1 | Linking | N/A | No links. |
| O1 | Originality (DDC 6.6, 6.9, owner wish) | 3 | All four pass on the renders. Poff's table now names Shroomish, its closest known look. |
| S1 | Silhouettes apart (DDC 2.3) | 3 | Highest idle IoU 0.667 (Poff and Glint), unchanged by try 3. |
| L2 | Light order (DDC 2.2) | 3 | Face reads first for all four; Lumbit's tip is the only lit part behind the head. |

Average: 52 / 18 = 2.89.

## Originality, round 3

The countersign in round-2-rubric.md still holds on the try 3 renders: Tuft, Lumbit (and the name), Poff and Glint
pass. The Shroomish row I asked for in round 2 is now in the code.

## Renders I judged
Scratch only (not saved): try 3 40 px lit sheet, 40 px dark reduce sheet, all-eight sheet, and two enlarged crops of
Tuft and Lumbit. From earlier rounds: try-2-strip-ko-glint-lumbit.png, strip-win.png, strip-quirk.png.
