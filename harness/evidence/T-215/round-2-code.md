# T-215 Lantern Book: code review, round 2

Reviewer: code reviewer (did not build it, edited no project file). Scope: `src/scenes/LanternBookScene.js` (new),
the diffs in `src/scenes/LockerScene.js` and `src/main.js`, the book cases in `tests/menuLayout.test.js`, and the
evidence folder. Read: the T-215 row and handoffs in `harness/TASKS.md`, swarm.md section 5, gates.md section 3,
round 1 code and rubric reviews.

## Checks run
- `npx vitest run tests/menuLayout.test.js`: 83 passed. The slowest book case is 411 ms (under 1 s).
- `npx vitest run` (full suite, both WPs' files at that moment): 23 files, 769 passed.
- `npx vite build` into a scratch outDir (not `dist/`): built, only the usual chunk-size warning.
- Lint: the repo has no linter. Every import and every constant in the new scene is used.

## WP rules
- Owned files only: yes. `LockerScene.js`: the book rect, control, button, `export chevron`, and the `{ tab, page }`
  restore in `onEnter`. `main.js`: import and `registerScene("book", ...)`, as the row allows. No edit in T-217's files.
- Hot spots: only the small `main.js` edit the row names.
- New parameters have defaults: `buildBookLayout(counts = [], scrollY = 0, scrollX = [])`,
  `new LanternBookScene(roster = ROSTER)`, `LockerScene.onEnter(game, transition)` reads `transition?.payload ?? {}`.
- Scene contract kept. `onExit` calls `cardStills.clear()` and `exitBase()`.
- Handoffs in the row: all done (chevron imported from the Locker; book button clear of the glow-up switch; `cardRect`,
  `drawCard`, `cardRig` live only at turn 1; `px` with no press scale; 24 stills at most, 1 new a frame; no
  `ready: false` cards; scene "book" with `{ card, back }`, BACK to `back.scene` with `back.payload`). The Result caller
  (`GameOverScene.js:191-193`) sends that shape.
- Tests added: 12 book and Locker book cases, on behaviour (taps, drags, turn timing, USE, refused save, reduceFlashing,
  draw counts). None checks source text.

## Round 1 findings, now
1. NOT SAVED on the next card: fixed (`LanternBookScene.js:168`), with a test.
2. Off-stage rig drawn while the card rests on its front: fixed (`:319`, only while `to === 1`); `cardRig` now runs once
   a frame. A test checks no actor on the front.
3. Still key differs from the cache key: still open, handoff (finding 2 below).
4. Android Back goes Home: still open, handoff (finding 3 below).
5. Evidence hygiene: still open (finding 4 below).

## Correctness probes (no finding)
- Every ready creature has a kin in `KIN`, and every card kind has a MOMENTS shelf, so `showCard` always finds a shelf.
- A second finger replaces `this.drag`, so a tab tap during a shelf drag cannot leave a drag on a shelf index that no
  longer exists.
- `close` (full screen) is after `back`, `use` and `open` in `controls`, and `controlAt` takes the first match: BACK
  and USE stay tappable over the scrim. The tabs are disabled while a card is open.
- The open card always gets its picture: line 287 books it before the shelves, with an empty frame set and a fresh
  budget. So the bio rows (which need `ready`) are never lost on the detail side.
- Glow-up cards are kind `moment`, so the live rig (creature cards only) never needs `glowUp`.

## Findings

### 1. minor: the Locker does not restore page 0 from the book
- where: `src/scenes/LockerScene.js:72`
- what: `page > 0` skips page 0. `setTab` opens a tab on the page of the item in use, so a player who turned back to
  page 0 comes back from the book on the page of the item in use. Latent today: every tab has 12 items or fewer, so
  each tab has one page.
- fix: `if (Number.isInteger(page) && page >= 0 && page < this.box.pages && page !== this.page)`.

### 2. minor (handoff to T-217, `src/ui/lanternCard.js`): the book's still key is not the cache key
- where: `src/scenes/LanternBookScene.js:252` against `src/ui/lanternCard.js:399-405`
- what: the book key is `look prop lit width*px`. The cache key also has `glowUp` and the still size from `box.unit`,
  which differs between the front and the detail side. The cache can also drop a still on its 24 MB byte limit before
  the count of 24, and `this.made` does not know. In both cases a still that the book thinks exists is made again,
  outside the one-a-frame budget. Small now; the open card gets the budget first.
- fix: T-217 exports one key function from `lanternCard.js` (for example `stillKey(card, state, r, { px, turn, lit })`)
  that `drawStill` uses too, and maybe `cardStills.has(key)`. Then `picture()` calls them and keeps no copy of the format.

### 3. minor (handoff, `src/platform/back.js`, not owned): Android Back in the book goes Home
- where: `src/platform/back.js:5-9`, `:18-22`
- what: `backAction("book")` returns "menu". A book opened from the Result or the Locker loses where it came from, and
  an open card is not closed first.
- fix: in the `backButton` listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`. `goBack` already closes an open card
  first. T-216 can take it.

### 4. minor (evidence hygiene, verifier files): local checkout path, duplicates, picture count
- where: line 2 of `try-1-verify-fullsuite.log`, `try-1-verify-menuLayout.log`, `try-1-verify-book-cases.log`,
  `try-2-verify-fullsuite.log`, `try-2-verify-menuLayout.log`, `try-2-verify-book-cases.log`;
  `try-1-verify-browser-891-full.png`, `try-1-verify-browser-844-fresh.png`, `try-1-verify-browser-891-full-open-lit.png`.
- what: the vitest header prints the absolute checkout path (a drive path, no user name) into a public repo. The three
  verify pictures are byte-identical to the builder's `try-1-browser-*` files ("no second copies"). The folder holds
  16 pictures (the cap is about 15).
- fix: drop line 2 of the six logs (or strip the root before saving), and delete the three duplicate pictures.

## Verdict
0 blockers, 0 majors, 4 minors. Pass. Findings 2 and 3 need edits in files this WP does not own. Finding 4 is in
the verifier's files.
