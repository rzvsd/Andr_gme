# T-363: what changed after round 3

| Finding | Change | Test |
|---|---|---|
| 1 (major), upgrades, colours and lights shown as done after a refused save | `WorkshopScene.store`: every save of the page is read back, and only that is shown. No cheer, no upgrade sound, no trim | `progress`: "keeps coins, steps, colour, toys and lights as the phone has them"; state `workshop/unsaved` |
| 2, the jump over UPGRADES | the squash of a low jump is as small as the jump, and the hero stands 5 percent smaller while it cheers. Measured at 844x390 for DOT, NOVA, NAP, GULP, HOOP, RAY: the highest pixel is at y 68 (design px), the words end at 53 and the accent line at 67 | `progress`: "stands a little smaller while it cheers"; `versusHeroLayer`: "jumps as high after a win" |
| 3, toy buttons flash up | the fading tab keeps the toy it showed, none while a locked one stood there | `progress`: "paints no toy buttons while the tab of a locked toy fades out" |
| 4, the audit and unknown states | it prints the error of the page and counts it | `audit.cjs 844x390 workshop/nonsense`: 1 finding |
