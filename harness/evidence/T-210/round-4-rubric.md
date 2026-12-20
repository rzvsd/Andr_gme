# T-210 round 4: visual rubric review

Reviewer: visual rubric (gates.md section 2). I did not build this WP. I edited no project file.

Inputs: the T-210 row in harness/TASKS.md, gates.md sections 2 and 3, round-3-rubric.md, try-4-fixer-notes.md,
the diff of the owned files (creatures.js, synthAudio.js, audioMusic.test.js, versusHeroLayer.test.js).

My own runs:
- `npx vitest run` (full suite): 23 files, 685 tests pass, exit 0.
- `node harness/evidence/T-210/check.mjs`: 0 failed (8 keys, 8 tell marks, 8 shot sounds, every preset has a sound).
- Fresh renders of try 4: a scratch copy of browser.mjs `sheets` that writes its pictures to the scratchpad,
  served by vite.mjs on 127.0.0.1:5187, server stopped by the script. Console errors: none. Sheets judged:
  40 px lit, 40 px dark reduce, large lit, all eight. No picture proves a finding, so none is saved here.
- Privacy scan of this folder for the user name, home folder paths, temp folder paths and local IPs: no hit in any
  log, script or picture name. The only text hits are review files that name the words of the scan, not a path.
  try-3-verify-build.log now shows `<scratch>/` (63 lines).

## Result

- Rubric average: 2.94 over 18 scored items. No item at 0. Every starred item that applies scores 3.
  The rubric passes its rule.
- Findings: 0 blockers, 0 majors, 3 minors (all handoffs to files or steps T-210 does not own).
- Pass: yes.

## Round 3 findings, checked again

| Round 3 | Now | Proof |
|---|---|---|
| M-1 build log with home path | Fixed. The prefix is `<scratch>/`. The folder scan has no hit. | try-3-verify-build.log |
| m-1 Tuft least vivid | Fixed. `lumpTop2` is `tint` (creatures.js:241). At 40 px all top lumps read kin green, and the cap reads as moss next to Lumbit and Poff. | scratch 40 px lit, row 1; all eight, row 5 |
| m-2 docs say Dottle and Kirby | Handoff, still open (try-4-fixer-notes.md handoff 1). | m-1 below |
| m-3 dev page readouts overlap | Handoff, still open (handoff 2). | m-2 below |
| m-4 pictures over budget | Handoff, still open: 20 PNG files now (handoff 4). | m-3 below |

New since round 3, checked: the presets `bloop`, `donk`, `wilt`, `wheeze` (synthAudio.js), Lug hit `donk`
(creatures.js:160), Lumbit ko `wilt` (creatures.js:309), Poff land `bloop` and ko `wheeze` (creatures.js:353), the
four names in `TEMPLATE.sounds` (creatures.js:435). The new cases "a landing never sounds like a shot, a hit or
another creature's landing" and "no two creatures share a knockout sound" (audioMusic.test.js) and the per-creature
`it.each` cases (versusHeroLayer.test.js) pass. Every creature now has its own shot, hit, land and ko voice across
creatures. Bonkle keeps `buzz` for both hit and ko, which is its own voice and not shared.

## Findings

### m-1 minor: docs still name Dottle, Kirby and the old sounds (handoff to the orchestrator)
- Where: DDC 6.5, 6.6, 6.7, 7.5; PRD; harness/TASKS.md T-210 title. Not owned by T-210.
- What: the code has Lumbit (id dottle), the Shroomish row for Poff, and the sounds of try 3 and try 4.
- Fix: apply try-4-fixer-notes.md handoff 1 as written.

### m-2 minor: dev page readouts overlap with eight creatures (item T4, handoff)
- Where: `src/hero/options/directions.js:505`, `src/hero/options/page.js:310, 348`. Not owned by T-210.
- Fix: try-2-fixer-notes.md item 7 (the same edits vite.mjs applies to the served copy).

### m-3 minor: evidence pictures over the budget (20 PNG files, budget about 15)
- Where: `harness/evidence/T-210/*.png`.
- Fix: before the commit, drop the six superseded pictures listed in try-4-fixer-notes.md handoff 4.

## Rubric

N/A = the item does not apply to this WP (no screen, no text, no controls). N/A items are not in the average.

| # | Item | Score | Note |
|---|---|---|---|
| T1 ★ | Token compliance | 3 | Kin tints from `KIN`; body and glow hexes only in the defs, as the template asks. No raw colour in motion.js, voices.js or buildLantern.js. |
| T2 | Typography | N/A | No text drawn. |
| T3 | Colour discipline | 3 | Only the tint is strong per new creature (fixer notes; strong-colour rule passes in the tests). |
| T4 | Layout and rhythm | 2 | Poses stay inside the hit box. Dev page overlap is a handoff (m-2). |
| V1 | Coherence with the quality bar | 3 | Same toon, rim and floating hands as the starters. Tuft now holds its own in the all-eight sheet. |
| V2 | Component reuse | 3 | All four through the template, `hands()`, shared bead shapes and the one `voice()` helper. |
| V3 | Density and restraint | 3 | One signature, face, trailing part and trait each. Face reads first in every cell. |
| M1 | Motion presence | 3 | Eight moments and a quirk per creature in the sheets. |
| M2 | Motion quality | 3 | Shared easing helpers, one reduce rule for every shake. |
| M3 ★ | Reduced motion | 3 | Dark reduce sheet: no white hit flash, small shakes, no light pulse. |
| H1 | Haptics | N/A | None in these files. |
| A1 ★ | Touch targets | N/A | No controls. |
| A2 ★ | Contrast | 3 | Face over body 2.28 to 2.71 (try 3, unchanged by try 4: only a lump colour moved). Face dots read on lit and dark sheets. |
| A3 ★ | Screen reader | N/A | No controls. |
| A4 ★ | Font scale and width | N/A | No text. |
| L1 | Light theme parity | 3 | Lit and dark sheets both read. |
| P1 | Performance | 3 | Try 4 adds no part and no per-tick work. Four presets are data in one table. |
| R1 ★ | No behaviour regressions | 3 | 685 of 685 pass; check.mjs 0 failed. |
| U1 ★ | Tests | 3 | 685 pass in my run. New cases guard land, hit and ko voices across all creatures. |
| C1 | Copy | 3 | Bios short and clean. |
| K1 | Linking | N/A | No links. |
| O1 | Originality (DDC 6.6, 6.9, owner wish) | 3 | Renders unchanged in shape since the round 2 countersign. Tuft's greener cap does not move it toward a known character. |
| S1 | Silhouettes apart (DDC 2.3) | 3 | Shapes unchanged; highest idle IoU 0.667 (Poff and Glint) from round 3 still holds. |
| L2 | Light order (DDC 2.2) | 3 | Face reads first for all four; Lumbit's tip is the only lit part behind the head. |

Average: 53 / 18 = 2.94.

## Renders I judged
Scratch only (not saved): try 4 sheets moments-40px-lit, moments-40px-dark-reduce, moments-large-lit, all-eight.
