# T-364: what changed after round 2

| Finding | Change | Test |
|---|---|---|
| 1 (major), START OVER? runs out of its panel | three lines, a panel 24 px taller | `settings`: line lengths up to 10000 levels; state `settings/reset` now holds 1234 levels, 2530 stars, 12955 coins |
| 2 (major), NOT SAVED over the title | "NOT SAVED" | `settings`: "says NOT SAVED"; state `settings/unsaved` |
| 3, two quick taps on a shelf arrow | a tap on an arrow stops nothing, it adds to the way that is left | `starBook`: "adds two quick taps on the arrow of a shelf up" |
| 4, a resting thumb | a finger that does not drag gives way to a new one: book, STAR ROAD, hall, map. When one drags, no finger that is down taps | `starBook`, `road`, `levels`: "a second finger while the first one only rests" |
| 5, arrow up to a new card | asked first; the shelf arrow it lies on is not drawn | `starBook`: "opens at the shelf of a new card" |
| 6, NOW after REPLAY TUTORIAL | NOW stands at the rank of the save, VS ROOKIE stays | `duel`: the table, "REPLAY TUTORIAL" |
| 7, double tap on a card | the guard of the travels, see T-361 finding 3 | `starBook`: "asks for the guard" |
| 8, keyboard | Tab, Enter, and the arrow keys from card to card; the shelf and the page follow | `starBook`: "answers the keyboard" |
| 9, missing tests | written | `starBook`: "stops what runs when the tab changes", "clears nothing while a finger scrolls, while a shelf runs on"; `softScroll.test.js` |
