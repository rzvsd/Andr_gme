# T-213 builder notes, try 1

Baseline: red (`try-0-baseline.log`). After: `try-1-checks.log` (tests and build) and `try-1-browser.log` (headless
Chrome, 891x411 and 844x390). The project has no lint script.

## How a scene uses `src/ui/lanternCard.js`
- `cardRect(x, y, width)` gives the 3 : 4 rect. Widths: `GRID_CARD_W` 88, `DETAIL_CARD_W` 264. 225 is the smallest
  opened card. Under `FACE_W` 72 the card is the picture only, because no text of 11 px fits (Result faces).
- `drawCard(ctx, card, state, rect, { px, turn, open, live, lit, nowMs, reduceFlashing })`.
  `px` is `transform.scale * game.dpr`. `turn` goes 0 to 1 over 300 ms: the front, then the detail side.
- `cardRig(ctx, card, state, rect)` gives `{ heroId, x, feetY, rig }` for `renderHeroes` when a lit creature card is
  open on its detail side, else null. Draw that card with `live: true`.
- Call `cardStills.clear()` in `onExit`.

## Decisions the direction doc leaves open
1. The front of an 88 px card has the name and the family word. An unlit one adds the count and the bar, and MET takes
   the place of the family word. The rule and the hints are on the detail side: they do not fit at 11 px in 88 px.
2. The rule is on one line with LIGHT IT UP: when it fits. A longer rule starts on the next line.
3. In the grid GOLD and GLOW look the same (DDC D-14). The detail side says GOLD or GLOW in words.
4. A glow-up card shows its own creature. Every other card without a creature shows the one the player wears.
5. A prop is built with the part format and the toon look of the creatures. It stands in the hero layer scene only
   while the still is made, so creature and prop are one picture. Its outline is grey, the red one is the player's.
6. The GLOW light goes round in 4 s. One point changes by 0.13 of alpha at most. With reduceFlashing it is at rest.

## Readings
- Opening 40 cards, both sides, at 264 px and 2 px per css px: 20 stills at most, 23.9 MB at most. 40 cards at 88 px:
  21 stills, 2.1 MB.
- A prop still leaves no object in the scene, no GPU memory and no pixel on the live layer.
- One new still costs about 0.26 s in software WebGL. This number says nothing about a phone. The Lantern Book should
  measure it on a phone and make its first stills over some frames if it is slow.

## Pictures (`try-1-browser-*`)
`grid`: creature cards in each finish, unlit and met; moment cards lit and unlit. `props`: road and secret cards.
`open-glow`, `open-reduce`: opened cards with reduceFlashing off and on. `open-unlit`: rule, bar, MET, hints.
`turn`: the turn, and the picture-only faces. T-206 was changing creature colours at the same time.
