# T-363: what changed after round 2

| Finding | Change | Test |
|---|---|---|
| 1, false hero after a refused save | hero page: the stored hero stands there and PLAY names it. Hall: the first tap on PLAY, UPGRADE or the coins only says NOT SAVED and names the stored hero, the next one goes | `progress`: "keeps the hero the phone has"; `hall`: "goes nowhere with a hero that was not stored" |
| 2, dark row in the hall | 200 ms between two first draws that stills ask for, so heroes that are ready get their pictures | `versusHeroLayer`: "a moment for the heroes that are ready" |
| 3, "200 MORE" | the pill grows with its words | states `workshop/poor` |
| 4, the rule of the night lights | two lines between the arrows, and its name fits too | state `workshop/night` |
| 5, the jump after an upgrade | a low one (`hop`, 0.16 of a whole one), so the hero stays under the bar | `versusHeroLayer`: "jumps as high after a win as the page asks" |
| 6, TAKE OFF of another toy | no buttons while a locked toy is shown | `progress`: "offers no buttons of another toy" |
| own finding | "MUSHROOM" filled its tile from edge to edge at 800x360 | `scripts/film/audit.cjs` |
