# T-364 and the T-366 part: what changed after round 1

| Finding | Change | Test |
|---|---|---|
| behaviour 1, BACK with a card open | BACK says BOOK and closes the card. A card the book was opened with: BACK keeps the name of the caller and goes straight there | `starBook`: "opens at the card it is given", "closes to the lobby, to the hall" |
| 2, refused save | FREE DUEL and USE read the save back, show what the phone keeps and say NOT SAVED | `duel`: "keeps the map the phone has"; `starBook`: "keeps USE when the phone stored nothing" |
| 3, no soft scrolling | `src/ui/softScroll.js`, shared with STAR ROAD | `starBook`: "runs on after a flick, never back against it" |
| 4, dead arrows | a tap beside a shelf moves it by six cards, with a click | `starBook`: "moves a shelf by the arrow beside it" |
| 5, new card under the screen | the tab opens at its shelf; an arrow with a dot points to one above or below | `starBook`: "opens at the shelf of a new card" |
| 6, USE and the hall | the stored hero goes back with BACK | `starBook`: "gives the hero it stored back to the hall" |
| 7, RING WORLD | the line goes without letter spacing when it is too wide | `scripts/film/audit.cjs` |
| 8, Settings not stored | NOT SAVED ON THIS PHONE beside the title | `settings`: "says NOT SAVED ON THIS PHONE" |
| 9, START OVER | names levels, stars and coins | `settings`: the dialogs |
| 10, words over words | a dark ground under the line | |
| code 1, REPLAY TUTORIAL on FREE DUEL | VS ROOKIE, NOW at ROOKIE, "THE TUTORIAL AGAIN" | `duel`: the table, "REPLAY TUTORIAL" |
| code 2, second finger | it takes nothing from the first | `starBook`: "a second finger takes no shelf" |
| code 3, missing tests | written | `duel`: "lights the robots up to the best rank", "counts no map as seen while the page still travels"; `records`: "hands the rank now and the best one" |
| T-366 4, lost context | the first draw is given again; no draw while it is lost | `versusHeroLayer`: "gives a hero its first draw again" |
| T-366 5, behind a challenge | all heroes are made ready, the rival first | `home`: "opens a friend's challenge" |
| T-366 6, missing tests | written | `versusHeroLayer`: "shapes that never load", and the toy in "shows a hero only after its shader" |
