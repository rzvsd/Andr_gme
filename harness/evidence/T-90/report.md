# T-90 report: design direction draft with mockups

## Try 1
Result: pass (draft). `harness/DESIGN-DIRECTION.md` v0.1 has the ten headings. Mockups (local, 2x PNG) at 844x390,
891x411 and 800x360: Home option 1 "Centre stage", Home option 2 "Corner PLAY" (first launch, mid progress, daily done,
all unlocked), Settings, privacy dialog, reset confirm. Source: `mockups.src.html` -> `mockups.html` via
`render-mockups.mjs` (Playwright in the scratchpad, not a repo dependency). Orchestrator looked at option 1, option 2,
Settings and reset confirm at 844x390: no clipping, one loud thing per screen.
Recommendation: option 2 (PLAY under the right thumb, fighter biggest). Owner picks (A-57).
