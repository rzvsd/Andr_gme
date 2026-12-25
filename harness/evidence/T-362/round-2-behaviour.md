# T-362, round 2, behaviour review

Result: **pass** (0 blockers, 0 majors, 4 minors). Behaviour score **4.7 of 5**.

## Round 1 findings, checked again in the running game
| Round 1 | Now |
|---|---|
| Major: the headline of the Daily runs into the rival | Fixed. The twist stands on two lines. 16 pictures (4 twists x 4 rivals): no word touches a rival. The fifth, SHORT FUSE, is covered by the new test |
| PLAY ON IT starts a level when the save is refused | Fixed. With a storage that refuses, the ticket of DEPOT starts a free duel on DEPOT |
| BACK after a ticket leads to the hall | Kept as the menu tree of the brief says. From free duel the stars in the bar lead back to the road as it was left (camera 754 before and after) |
| SEE IN WORKSHOP does not show the gift | Half done, see finding 1 |
| A gift cut by the edge is dead to a tap | Fixed at both edges: the road brings it in, the next tap opens its ticket |
| LEVEL n three times | Fixed: PLAY says what a win gives when the page names the level already |

## Also checked
844x390, real touches and keys, with a new, a middle, a full and an older save:
- Every key of both tabs, tickets (toy, open map, locked map), the goal line, the stop after the road, coins and stars in the bar.
- BACK from a ticket, from the road and from the pages behind a ticket. No dead end.
- Swipes, two fingers, a cancelled touch, arrow keys, Tab and Enter, fast taps during travels, a new screen size with an open ticket.
- Refused save (road, PLAY, PLAY ON IT), unreadable save (opens as a new one), refused share, midnight on TODAY (PLAY DAILY first shows the new day).
- Strips of open, tab and PLAY. The lit road ends in a soft fade.
- `road`, `placeCache`, `nav` and `tokens` tests: 165 of 165 pass. No page error was seen.

## Findings (all minor)
1. **SEE IN WORKSHOP still does not show the gift.**
   Where: `src/scenes/RoadScene.js:95` hands over `item`; `src/scenes/WorkshopScene.js:135` reads only `tab`.
   What: the ticket of the lighthouse opens TOYS, but nothing points at the lighthouse.
   Fix: the hero page picks the tile named by `payload.item` (handoff to T-363).
2. **For an older save, Home and ROAD now name two different next gifts.**
   Where: `src/scenes/RoadScene.js:65` (`roadOf`) against `roadProgress` in `src/config/nextThing.js:82`, `src/ui/topBar.js:51`, `src/scenes/MenuScene.js:259` and `:396`, `src/scenes/GameOverScene.js:564`.
   What: with 70 stars and LAVA already owned, ROAD says rightly ROCKET, 44 STARS TO GO. The star bar on Home shows LAVA as the next gift, and `nextThing` answers "26 STARS TO LAVA". Only saves of older test builds with 65 to 95 stars can show it.
   Fix: move `roadOf` to `config/progress.js` and let Home, the bar and Result use it (handoff to the owners of those files).
3. **ROAD opened about 2.5 s after the start shows the hero as a black shape and stars in place of toys.**
   Where: `src/scenes/RoadScene.js:523` (`readyFor`: no still during a travel). Seen in my strip from 214 to 514 ms after the tap; the toys follow by about 700 ms. Known from the verifier's note 1. After a longer rest on Home it is not there.
   Fix: make the still of the hero on the road before the lobby takes taps, or show the picture Home has of it.
4. **A refused share shows nothing.**
   Where: `src/scenes/RoadScene.js:326`. The key stays SHARE and the player does not learn that nothing was copied. It was so before this change.
   Fix: let `src/platform/share.js` tell a closed share sheet from a refusal (both are "failed" today), then show a short
   word on the key for a refusal only.

## Seen, not a finding here
- Single frames of 130 to 190 ms at the opening, the tab change and one of eight swipes, in a browser without a screen on a busy computer. To be measured on the phone (T-367).
