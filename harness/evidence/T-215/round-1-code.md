# T-215 Lantern Book: code review, round 1

Reviewer: code reviewer (did not build it). Scope: `src/scenes/LanternBookScene.js` (new), `src/scenes/LockerScene.js`,
`src/main.js`, `tests/menuLayout.test.js`, and the evidence folder. Read: the T-215 row and handoffs in
`harness/TASKS.md`, DDC 7.10, swarm.md section 5, gates.md section 3. The repo `Kept` list is empty.

## Checks run
- `npx vitest run tests/menuLayout.test.js`: 81 passed. The 10 book and Locker book cases each run under 1 s (the
  slowest is 302 ms).
- `npx vitest run` (full suite): 23 files, 767 passed.
- Lint: the repo has no linter. Every import in the new scene is used. No dead code.
- A scratch probe (not saved in the repo) counted new stills a frame while an open card turns (see finding 3).

## WP rules
- Owned files only: yes. The diff in `LockerScene.js` is 6 lines (the book rect, control, button, `export chevron`).
  `main.js` has 2 lines (import and `registerScene("book", ...)`), as the row allows.
- Hot spots: `main.js` is the app entry, but the row names this small edit. Nothing else.
- New parameters have defaults: `buildBookLayout(counts = [], scrollY = 0, scrollX = [])`, `new LanternBookScene(roster = ROSTER)`.
- Scene contract: `onEnter`, `onExit`, `update`, `render`, `onResize` (from ScreenBase). `onExit` calls `cardStills.clear()`
  and `exitBase()` (clears the hero layer).
- Handoffs in the row: `chevron` kept in the Locker and imported; book button at x 204 to 364, y 16 to 64, clear of the
  glow-up switch and 8 px from the HEROES tab; `cardRect`, `drawCard`, `cardRig` with `live` only at turn 1;
  `px = transform.scale * game.dpr` with no press scale; at most 24 stills; `ready: false` cards left out; scene "book"
  with `{ card, back }`, BACK goes to `back.scene` with `back.payload`. All done. The Result caller in
  `GameOverScene.js:193` sends that payload shape.
- Tests added: 9 book cases and 1 Locker case, on behaviour (taps, drags, turn timing, USE, refused save, draw counts),
  not on source text.

## Findings

### 1. minor: NOT SAVED stays on for the next card
- where: `src/scenes/LanternBookScene.js:97`, `:166-178`, `:306`
- what: `notSaved` is reset only in `onEnter`. After a refused USE on creature A, close A and open lit creature B:
  B shows "NOT SAVED ON THIS PHONE" over its USE button before any tap.
- fix: set `this.notSaved = false;` in `openCard` (or `closeCard`).

### 2. minor: the off-stage rig keeps drawing while an open card rests on its front
- where: `src/scenes/LanternBookScene.js:312-313` (and the second `cardRig` call at `:282`)
- what: for an open lit creature card at `turn` 0 (opened and then turned back with a tap), the actor at x -400 is
  rendered every frame for as long as the card stays open. The rule "one live rig at most" still holds, so this is a
  cost, not a break. `cardRig` (text wrap and measure) also runs twice a frame while the card turns.
- fix: make the off-stage actor only while the card turns toward the detail side, for example
  `const live = rig ?? (o && o.to === 1 ? cardRig(ctx, o.card, p, box.detail) : null);`.

### 3. minor (handoff to T-217, `src/ui/lanternCard.js`): the book's still key is not the cache key
- where: `src/scenes/LanternBookScene.js:248` against `src/ui/lanternCard.js:402-407`
- what: the book budgets new stills with its own key (`look prop lit width*px`). The cache key also has `glowUp` and the
  still size from `box.unit`, which changes between the front and the detail side. So the book can think a still exists
  when the cache must make a new one. Probe: an unlit creature card (Taper, MID save) that turns makes one unbudgeted
  still at the front-to-detail flip (frame 8). On a page that is still filling, that frame can make 2 new stills, not 1.
  Small now (the grid fills first, and the open card gets the budget first), but the two keys can drift further.
- fix: T-217 exports one key function from `lanternCard.js`, for example `stillKey(card, state, r, { px, turn, lit })`,
  that `drawStill` uses too. Then `picture()` in the book calls it and keeps no copy of the key format.

### 4. minor (handoff, `src/platform/back.js`, not owned): Android Back in the book goes Home
- where: `src/platform/back.js:5-9`, `:18-22`
- what: `backAction("book")` returns "menu". A book opened from the Result or the Locker loses where it came from, and
  an open card is not closed first. The builder notes already list this.
- fix: in the `backButton` listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`. `goBack` already closes an open card first.

### 5. minor (evidence hygiene, verifier files): absolute checkout path and two duplicate pictures
- where: `harness/evidence/T-215/try-1-verify-fullsuite.log:2`, `try-1-verify-menuLayout.log:2`,
  `try-1-verify-book-cases.log:2`; `try-1-verify-browser-891-full.png`, `try-1-verify-browser-844-fresh.png`
- what: the vitest header line holds the absolute path of the local checkout (no user name, but a local path in a
  public repo). The two verify pictures are byte-identical to `try-1-browser-891-full.png` and
  `try-1-browser-844-fresh.png` ("no second copies").
- fix: drop line 2 of the three logs (or run vitest with a reporter that does not print the root), and delete the two
  duplicate pictures; the report can cite the builder files.

## Verdict
0 blockers, 0 majors, 5 minors. Pass. Findings 3 and 4 need edits in files this WP does not own.
