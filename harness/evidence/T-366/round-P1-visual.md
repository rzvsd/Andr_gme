# T-366, whole-menu panel, round 1: visual review

Result: **fail** (0 blockers, 5 majors, 7 minors). Rubric average **2.2** (2.3 needed), two starred rows under 3 (contrast, sizes).

Judged at commit `50a3960`. All 74 states of `dev/screens.html` at 844x390, 35 at 800x360, 12 at 891x411, five more Result
pages made with `recordMatch` (a match without a new card has no state in the list), and films of the press, travel, tab
slide, upgrade cheer and reward show, also with REDUCE FLASHING. Picture names are relative to the reviewer's folder `look/`.

## Verdict in words
Home, the level map, the hall, the hero page, STAR ROAD and TODAY look like one professional mobile game: own light per place,
one bar, one glass, one mint key, a big friendly hero. On every one of them the first thing seen is the thing to do, also at 25 %
(`m/set.jpg`, `m/set25.jpg`). The motion is soft and has no cut between menu places. Two pages do not stand at that level: the
Result page, which is seen after every match, and the book, which is the darkest page with the smallest words.

## What was checked
| What | Seen | Pictures |
|---|---|---|
| Whole set side by side and at 25 % | One family; Result and the book fall behind | `m/set.jpg`, `m/set25.jpg` |
| 800x360 and 891x411 | 891 clean; 800 has a cut title, another tab type, small card text | `m/b800a.jpg`, `m/b800b.jpg`, `m/c891a.jpg` |
| Longest numbers (9999 stars, 99999 coins, level 1000 and 10000) | All fit | `m/b800a.jpg`, `m/c891a.jpg` |
| Contrast of every word over the real pixels, 46 pages | Three places under 4.5 : 1, finding 3 | `con/` |
| Text size, read from the canvas | Under 12 real px only on the cards, finding 4 | - |
| Touch rects, 13 pages at 844x390 | None under 56, none closer than 8 | - |
| Keyboard focus, 9 pages | The ring is visible on each | `m/focus.jpg` |
| PLAY key, iris | Circle closes on the lit hero, then the fade of the match | `m/down.png`, `m/release.png` |
| Open, close, carry, tab slide | Moves from its first frame, hero lands softly, the bar stands still | `m/open.png`, `m/close.png`, `m/carry.png`, `m/slide25.png` |
| Reward show, upgrade cheer | Stars, count, ring, coins one after another; squash without a jump at 17 ms steps | `m/show.png`, `m/land.png`, `m/cheer.png` |
| REDUCE FLASHING | Cross-fade, no circle, no flight; counts true at once | `m/ropen.png`, `m/rclose.png`, `m/rshow.png` |
| `npm run lint:design` | 0 findings | - |

## Majors
1. **The Result page is still the old, plain page.** `src/scenes/GameOverScene.js:80-104` (layout), `:524-557` (`drawStars`), `:583-619` (`drawRoad`).
   After an ordinary match the STARS panel (300 x 156) holds one or two 12 px lines and is blank for the lower 70 %; the
   panel beside it says ROAD DONE and nothing else once the gifts are won (`res/win-nocard-844.png`, `res/level-nocard-844.png`,
   `m/loss.jpg`). The coins stand in the line with the word STARS, so it reads "STARS +15 coins". When a hero is won, the
   largest thing on the page is an empty black window: the hero has stepped out and the card stays dark for as long as the page
   is open (`late/result-level-844x390.png`). This is the reward page, and no other page of the set is this empty.
   Fix: (a) lines in `TYPE.t1` with a pitch of 32 and stars of r 9; coins get their own line, "COINS +15"; put the lights of the
   rounds (`roundLight`, as on TODAY) in the free part. (b) STAR ROAD panel: the picture of the next gift in its ring (r 34, as on
   the road); with the road done, the next hero and its level, as `road/doneHero` shows. (c) When the guest is out, keep its picture in
   the card at alpha 0.35 over a glow in its tint (`TINTS`), so the window is never black.

2. **The title is cut by the new card at 800x360.** `GameOverScene.js:374`, box `:85` and `:93`.
   BOT WINS is 356 design px wide there and starts at 300, so it ends at 656; the card starts at 621 and is drawn over it. The
   foot of the last letter is gone (`b800/result-loss-800x360.png`, `m/title-cut.png`; BOTS WIN the same in `res/bots-win-800.png`).
   At 844x390 it ends at 630 and only just misses the arch.
   Fix: with a card, draw the title at most 312 design px wide: size = `TYPE.d0 * min(1, 312 / measured width)`. That is 49 real px at
   800x360 and 53 at 844x390; YOU WIN (312 at 800) stays as it is.

3. **Three words are too weak over their picture** (4.5 : 1 is needed at 12 px; measured on real pixels, middle value and worst tenth).
   - TODAY, `RoadScene.js:830`, `:840`, `:849`: "VS HOOP · STALKER" 4.0 to 4.4, worst 3.0; "DAILY DUEL #24" worst 3.0 where the clock shines through (`m/today-book.png`).
   - Hall, `HallScene.js:426`: the name of every locked hero 3.8, worst 3.4. On a new save that is five names of eight (`a844/hall-start-844x390.png`).
   - Map ticket, `LevelsScene.js:473`: "BEAT LEVEL 5 FIRST" 3.5 (`a844/levels-two-844x390.png`).
   Fix: a lighter grey token for words on pictures and lit glass, for example `mutedOn: "#b4bccb"`: it gives 4.6 or more in every place
   measured. The lock and LEVEL n already say "locked", so the name does not need to be faint. Or, on TODAY only, widen the shade of
   `dailyWindow` (`roadWorld.js:507`) from 0.62 to 0.8 of the width.

4. **The words on the cards are under the text floor.** `src/ui/lanternCard.js:256-257`, `:364`, and the names of the shelves in `LanternBookScene.js`.
   The floor is 12 real px on every menu page (`lobby.md`, "What stays"; `DESIGN.md`, Type). The cards are drawn with `label()`,
   not `kitLabel()`, in 12 and 11 design px. That is 11.4 and 10.4 real px at 844x390, and **10.5 and 9.6** at 800x360: all names,
   kinds and counts of the book, and the new card on Result (`late/book-heroes-844x390.png`, `b800/result-level-800x360.png`).
   `scripts/film/audit.cjs` does not see it, because it reads the kit log only; `tests/starCard.test.js` asks for 11 design px.
   Fix: size card text with `fontPx(TYPE.t2, scale)`. To make room on a shelf: `GRID_CARD_W` 88 to 100, `PITCH_Y` 130 to 148, `SHOWN` 7 to 6
   (both shelves then end at y 369, inside 389), and leave the second line (PLANET, RING WORLD) to the open card. On the large card
   (225 wide) there is room for 12 px everywhere.

5. **On ROAD the tabs have another type than on every other page, at 800x360.** `src/ui/topBar.js:83-85`, `src/ui/frame.js:23`.
   STAR ROAD measures 116.8 and the limit is 116 (120 minus 4), so both tabs fall to 12 px Inter, while MAP and BOOK keep 16 px
   Chakra Petch. The bar looks like a different game for 0.8 px (`m/tabs.png`, `b800/road-mid-800x360.png`).
   Fix: `FRAME.tab.max` 120 to 124. Two tabs then end at 430, far before the stars at 520; three tabs are held by the stars and do not change.
   Or drop the letter spacing before the size (`fit`).

## Minors
6. **Two makes of the main key.** Home: corner 22, light from above, a deep foot, a rim (`lobbyParts.js:358-401`). All other pages: corner 12, flat
   lower half (`uiKit.js:1209-1231`). It shows most on FREE DUEL, where the key is as large as on Home (`m/keys.png`).
   Fix: let `primary()` use `keyBase` and `keyFace`; corner 22 from a height of 88, 16 under it.
7. **Up to five filled mint buttons on the hero page.** Every price that can be paid is a filled mint pill beside PLAY (`WorkshopScene.js:663`,
   `a844/workshop-upgrades-844x390.png`); the brief asks for one mint primary. Fix: `accentSoft` fill, a 2 px `accent` line, `text` for the number.
8. **NOW and BEST stand 2 px over the edge of their card** at 800x360, 4 px at 844x390 (`robotRanks.js:119`, `b800/duel-rich-800x360.png`).
   Fix: move the row of robots up by 6 design px, or the tag from `size + 33` to `size + 29`.
9. **The blaster of a new hero lies over the STARS panel,** 10 design px at 844x390 and 20 at 800x360, beside the first letter of WIN
   (`GameOverScene.js:32`, `b800/result-level-800x360.png`). Fix: `PAIR.guestX` 222 to 204, `PAIR.x` 104 to 92.
10. **A hero whose picture is not ready is a black shape,** also when the player owns it, in the hall and as the rival on TODAY
   (`lanternCard.js:164`, `m/hall.png` at 331 ms, `m/slide.png`). Black means "not yours" elsewhere. Seen 4 to 6 s after a start here; how
   long a phone shows it is not known. Fix: paint the stand-in in the tint of the hero at 0.35.
11. **With REDUCE FLASHING the lobby stands without its hero for a moment** after a match: the page is there at once, the roof is empty, then
   the hero fades in over about 200 ms (`m/rshow.png`, 100 to 232 ms). Fix: the hero at full opacity from the first frame, as the counts are.
12. **On a new save the book is nearly black:** 12 of 14 cards are dark grey on black, and the lowest 68 design px of the page are empty
   (`late/book-heroes-844x390.png`). Fix: together with 4; shapes in the tint of the hero at 0.3 instead of grey.

## Rubric
Left out: light theme, screen reader and font scale (canvas game). P1, R1, U1, K1 and H1 belong to the other parts of the panel or need a phone.
| Row | Score | Why |
|---|---|---|
| T1 ★ tokens | 3 | lint 0 |
| T2 type | 1 | findings 4, 5 |
| T3 colour | 2 | finding 7 |
| T4 layout, rhythm | 2 | findings 8, 9 |
| V1 coherence | 2 | findings 1, 5 |
| V2 one set of parts | 2 | finding 6 |
| V3 density | 1 | findings 1, 12 |
| M1 motion is there | 3 | films |
| M2 motion quality | 3 | films at 17 to 66 ms |
| M3 ★ reduced motion | 3 | no travel, no flight; finding 11 loses nothing |
| A1 ★ touch | 3 | measured |
| A2 ★ contrast | **2** | finding 3 |
| A3 ★ keyboard and focus | 3 | `m/focus.jpg` |
| A4 ★ three sizes, longest numbers | **1** | findings 2, 4, 5 |
| C1 words | 2 | "STARS +15 coins" in finding 1 |

Sum 33 of 15 rows: 2.2.

## The two weakest pages
1. **Result.** What lifts it: finding 1, then 2 and 9. It needs pictures and 16 px lines where it now has empty dark boxes.
2. **BOOK, HEROES, on a young save.** What lifts it: larger cards (100 instead of 88), 12 px words, shapes in the colours of the heroes, and the empty strip at the foot used.

## Not verified
Colours and brightness on a real screen, how long the dark stand-ins last on a phone, and smoothness: this machine has no graphics card.
`npm test` and `npm run build` were not run here; they are another reviewer's part.
