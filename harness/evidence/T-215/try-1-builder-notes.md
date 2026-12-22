# T-215 Lantern Book: builder notes, try 1

Baseline: red (`try-0-baseline.log`). The book scene, its registration, the Locker button, the layout cases and the
renders did not exist.

## What changed
- `src/scenes/LanternBookScene.js` (new). DDC 7.10.
  - Top bar: BACK (secondary) at 48, the title "LANTERN BOOK n / N" (lit cards / cards that can be drawn) in the middle,
    tabs CREATURES and MOMENTS at the right. No primary control (D-20).
  - CREATURES: one shelf per kin in the order of DDC 7.3 (kins with no creature are left out). MOMENTS: shelves
    MOMENTS, ROAD, DAILY, SECRETS. A shelf row: a 120 px label column (the shelf sign in the kin tint for a kin, the
    name, "lit / count"), then 88 x 117 cards with 12 px gaps, and a shelf edge line in the tint.
  - Shelves scroll up and down by drag. Each shelf scrolls sideways by drag and snaps to a card. A chevron at each end
    shows more cards that way. A drag of 8 px or more taps nothing.
  - A card takes a tap only on the part inside the view, and only when that part is 48 x 48 px or more.
  - A tap opens the card centred, 264 x 352. It turns to the detail side in 300 ms (MOTION.revealMs). A tap on it turns
    it back. A tap beside it, or BACK, closes it. USE (secondary, beside the card) puts a lit creature in use; it shows
    ON when the creature is in use, and "NOT SAVED ON THIS PHONE" when the save is refused.
  - One live rig at most: the open lit creature card, with `cardRig`, only when the turn is 1 (then `live: true`). The
    rig is made off the stage (x -400) while the card turns, so it does not cost a frame at the end of the turn.
  - Pictures: one quad (a still) per card that shows. At most one new still a frame, and at most 24 different stills on
    the screen at once. A card that waits for its still draws its glass empty for those frames. `cardStills.clear()`
    in `onExit`. `px = transform.scale * game.dpr`, no press scale.
  - Payload `{ card, back }`: with a card the book opens on its tab, scrolled to it, with the card open. BACK goes to
    `back.scene` with `back.payload`; with no `back` it goes to Home.
- `src/scenes/LockerScene.js`: a LANTERN BOOK button at x 204 to 364, y 16 to 64, beside the HEROES tab (clear of the
  glow-up switch at y 335 to 383). It opens the book with `{ back: { scene: "locker" } }`. `chevron` is now exported
  (kept in this file, per the handoff).
- `src/main.js`: `game.registerScene("book", new LanternBookScene())`.
- `tests/menuLayout.test.js`: 9 book cases and 1 Locker case, and the Locker layout case now also checks the book
  button and the glow-up switch.

## Measures (headless Chrome, software WebGL, scripted 60 Hz clock; `try-1-browser.log`)
- Draw readout, every save at both sizes: 2D pictures = cards that show (CREATURES 3, MOMENTS 19); WebGL calls 0 with no
  card open. Bonkle open on its detail side: 3 pictures (the grid; the open card has no still) and WebGL calls 8 = the
  draw calls of its one rig.
- One still, once its shaders exist: about 2.5 ms (grid size), 2 to 3 ms (open card size).
- The first frames of the full MOMENTS page: 6 frames of about 200 ms each (one new still each), then about 1 ms a
  frame. So a new still that needs a new prop or creature rig is slow in software WebGL. Spreading over frames was
  needed: 6 stills in one frame would be about 1.2 s here.

## Handoffs (files this WP does not own)
- `src/platform/back.js`: Android Back in the book goes to Home, not to where the book came from. Edit: in the
  `backButton` listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);` (and keep `backAction("book")` as is
  or let it return "back"). Then Back from a book opened on the Result returns to the Result.
- `src/ui/lanternCard.js` (T-217): the book draws a card that waits for its still as `{ ...card, ready: false }` with
  `lit` passed in, which draws the same card with empty glass. A `picture: false` option on `drawCard` would say this
  directly; then change the one line in `LanternBookScene.drawOne`.
- T-216 phone run: time the first frames of the MOMENTS page (one new still a frame). In software WebGL each is about
  200 ms. If one is over about 50 ms on the phone, look at what a first still builds (prop rig and shaders) in
  `lanternCard.js` / `versusHeroLayer.js`.

## Deferred
- No fling (momentum) on the vertical scroll: the drag stops where the finger stops. The DDC asks only for scrolling.
- No keyboard Escape in the book: the Locker has none either.
