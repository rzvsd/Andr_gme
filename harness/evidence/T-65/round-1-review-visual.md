# T-65 round 1 review: visual and behaviour (orchestrator, not the builder)

Judged from the builder's renders in `renders/` (844x390): compare-lit-idle, compare-dark-shoot,
dir1..dir4-lit-large-idle, dir1-lit-large-run, dir1-lit-large-knockout-settled. Measured rules (draw calls,
triangles, body zone, contrast, IoU) all pass per `metrics.json`; this review is about what the numbers miss.

| Id | Finding | Severity | Render | Change |
|---|---|---|---|---|
| R-01 | Four fighters read as the wrong thing. Hop reads as a bunny (the eye bulges look like ears). Drum reads as a rabbit (the sticks look like ears; the body is an oval, not a drum). Owl reads as a cat (pointed ears). Fizz reads as a lollipop or a mushroom. Gecko reads as a spotted pillar. | major | dir3, dir4, dir1 large idle | Hop: low wide frog head with two round eye domes on the top corners, wide flat body, splayed toe pads. Drum: a short cylinder seen from the side, rim bands, zigzag lacing, sticks crossed in an X behind it, short. Owl: soft curved feather tufts angled out, a small beak, wing bumps at the sides. Fizz: thin stick with a slight bend, pale gold match head with a charred tip, spark bits. Gecko: body leans forward, splayed toe pads, the tail curls up behind. |
| R-02 | In Signal Masks the mask covers the whole body; Keyhole reads as a sign board. | major | dir2 large idle | The mask is the head only (top 40 % of the height). The body shows below it, with small floating hands. |
| R-03 | Large view is crowded: lying fighters overlap after a knockout. | major | dir1 large knockout | Widen the lanes in the large view so a lying fighter (about 2.1 u) plus a margin fits. |
| R-04 | In the compare tab with the lights off, the baseline row ignores the reveal rule and stays visible, so the compare is not fair. | major | compare-dark-shoot | The baseline row follows the same reveal rule as the new fighters. |
| R-05 | The per-fighter readout covers the top of the stage and is hard to read for the owner. | minor | all large views | A NUMBERS toggle, off by default. A rule that fails still shows a red mark on the fighter's name when NUMBERS is off. |
| R-06 | Lantern row band in the compare strip has a different background from the other rows. | minor | compare-lit-idle | Same row background for every row. |

Exit: 0 blockers, 4 majors. Not clean. Round 2 after the fixes.
