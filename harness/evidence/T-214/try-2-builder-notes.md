# T-214 builder notes, try 2 (fixes after review round 1)

Changed files: `src/scenes/GameOverScene.js`, `tests/menuLayout.test.js`. New evidence: `try-2-browser.mjs` (a copy of
`browser.mjs` with the checks of this try), `try-2-browser.log`, `try-2-timing.log`, `try-2-timing-frames.log`,
`try-2-timing-frames-reduce.log`, `try-2-checks.log` and 5 pictures. The project has no lint script; ESLint with
`no-unused-vars` and no config is clean on the three files.

## Checks
- `npx vitest run tests/menuLayout.test.js`: 71 passed (3 new cases).
- Full suite: 23 files, 654 tests passed (`try-2-checks.log`). The round 1 blocker came from T-210 files; it is gone now.
- `npm run build`: pass (chunk size warning only).
- Browser (`try-2-browser.mjs`, vite on 127.0.0.1:5188, scripted 60 Hz clock): screens 0 failed, timing 0 failed.

## What changed, by finding
1. A2 (major): the card is drawn at alpha 1. Only its pictures (the stills) are drawn at 0.78 (`PICTURE_ALPHA`), on
   the big card and on the small cards. Measured on the screen at 891 x 411 and 844 x 390: the family line and the
   rule line are 6.16 : 1 (was 4.32 and 4.27). The glass of the card peaks at 0.663 relative luminance over the
   moment, under the REMATCH fill (0.682). See Decision 1 for how and Decision 2 for the text.
2. Guest path (major): the guest no longer crosses the text column. Step 0 to 0.5: it stands in the card, out of its
   picture, and goes dark. Step 0.5 to 1: it stands on the stage at `guestX`, lights up and starts its win there.
   stepEnd stays 1500 and end 2000. The frame log shows no frame with the guest between x 260 and 600. Pictures:
   `try-2-browser-891-creature-1200.png` (dark at the card) and `-1300.png` (coming on at the stage).
3. `CARD_START_MS = INPUT_GUARD_SECONDS * 1000` (800). REMATCH taps at card ms 0, 250, 700, 1000, 1250, 1600 and 2100
   all go to the match.
4. Loss: the guest gets the dim (0.45) and the dim rim of the fighter, and no win.
5. The card glass stays empty while the guest is on the stage (`back` is gone from `cardMoment`).
6. The moment times come from `MOTION.revealMs`, `MOTION.fadeMs` and named constants (`SLIDE_MS`, `STEP_MS`,
   `CREATURE_MS`, `REDUCE_FADE_MS`).
7. The big card is drawn through `withPress` (press feedback on a tap that skips the moment).
8. Warm-up: before the guest shows, it is passed to `renderHeroes` out of the view (x -400, dim 0), so its rig is made
   then. With reduceFlashing the first frame of the fade now costs 4 ms (was 124 to 137 ms). Single frames of up to
   65 ms still show up at random points in software WebGL; they are not the first frame of the fade.
9. Face tap: `switchScene("book", { card, back: { scene: "game_over", payload: { ...result, seen: true } } })`. With
   `payload.seen` the screen opens at the end of the moment, with the intro done, no NEW and no input guard.
10. After a face swap the guest and PLAY IT stay with the first creature card. Only that card has an empty glass.
11. PLAY IT is disabled while the guest is not unlocked (no invisible tap target).
12. The road line leaves out an item whose road card is on the screen (DEPOT no longer shows "NEW MAP: DEPOT").
13. "+N" is a control: it opens the book; without a book scene the small cards show the next ones.
14. `equip` import removed from the test file. The local `FACE_W` is now `SMALL_CARD_W`.

## Decisions
1. How only the pictures are dimmed: `drawCard` has no option for it, and lanternCard.js is not in the owns of this
   WP. The scene wraps `ctx.drawImage` while it calls `drawCard` (`withDimPictures`); the still is the one drawImage of
   a card. A `dim` option in `drawCard` would be cleaner: see Handoff 4.
2. The text of the card is `COLORS.text` at full light, like WIN, MENU and every other text on the screen. Its peak is
   0.837, over the REMATCH fill. The DDC 7.8 rule is read as "the light of the card" (picture and glass), so the check
   measures the glass. If the owner reads it as every pixel, the text would need its own colour token.
3. Departure from DDC 7.8 ("the card sits under the stat tiles"): the big card takes the place of the Star Road panel
   at the top right. Under the stat tiles there is a strip of 41 px (y 282 to 323) above REMATCH, too small for a card
   of 225 x 300 whose detail side holds every text. The right column is free once the road becomes one line, and the
   card is never over REMATCH, which is the part of the rule that protects the primary action.
4. The guest fades by `dim`, which darkens its colours. Its emissive parts keep a little light at the darkest frame;
   in the 1200 ms picture this reads as the creature going dark in the card. It is never over text.

## Handoffs (not in the owns of T-214)
1. T-215 (Lantern Book): BACK in the book calls `switchScene(payload.back.scene, payload.back.payload)` when
   `payload.back` is set. The Result screen then opens as it ended. A book opened from "+N" has no `card`.
2. T-215 (LockerScene.js owner): the Locker shows a refused pick as ON. Fix: after `saveProgress` in the Locker pick,
   compare `loadProgress().equipped[kind]` with the pick; if they differ, show NOT SAVED ON THIS PHONE (same line and
   colour as the Result screen). Not done here because LockerScene.js is not owned by T-214.
3. T-216 or the settings owner: `normalizeSettings` drops `reduceFlashing`, so a player cannot reach the 400 ms fade.
   T-216 already has this handoff; the tests and the browser check set the flag by hand.
4. Owner of lanternCard.js (optional): add `dim` (alpha of the still) to `drawCard`, then replace `withDimPictures`
   in GameOverScene.js with `dim: PICTURE_ALPHA`.

## Deferred
- Rig height: the guest stands in the card at the stage rig height (128), about 8 % larger than the card still.
  Review said no fix now; T-216 should look at it in the phone run and ease `cardRig(...).rig` to 128 if it shows.
- After a face swap, the small card of the guest still shows its picture while the guest is on the stage. A small card
  has no detail side, so `live` cannot empty it; the swap only happens on a tap and the book replaces it in T-215.

## Readings (software WebGL, not a phone)
- Frame log: slide 250, light 550, turn 850, settle 1000, on the stage 1266.7 (first frame after 1250), step 1500;
  reduce 400.
- Real ms per frame in the moment: middle 1.3, most 23 (reduce: middle 1.7, most 65, at random frames).
- GPU memory the same after 1 and after 5 Result screens.
