# T-65 round 2 review: visual and behaviour (orchestrator, not the builder)

Judged from the re-taken renders (compare-lit-idle, dir2..dir4-lit-large-idle).

| Id | Round 1 finding | Now |
|---|---|---|
| R-01 | Five fighters read as the wrong thing | Fixed. Frog, drum, owl, match and gecko now read as their concept. Gecko is the weakest but readable. |
| R-02 | Masks covered the whole body | Fixed. The mask is the head. |
| R-03 | Crowded knockouts | Fixed, but see R-07. |
| R-04 | Baseline ignored the reveal | Fixed. |
| R-05 | Dense readout | Fixed with NUMBERS, off by default. |
| R-06 | Row background | Fixed. |

New:

| Id | Finding | Severity | Change |
|---|---|---|---|
| R-07 | The large view lost its point: the camera is pulled out and shifted, so fighters are smaller than before, sit low with empty space above, and the leftmost fighter (Gecko, Crescent, Fin) is cut by the left edge. | major | Centre the four lanes in the stage; fighters stand about 55 to 60 % of the stage height tall; no part of any fighter is cut in idle, run, knockout or win; the fall direction keeps the lying fighter inside its lane. |

Exit: 0 blockers, 1 major. Round 3 after the fix.
