# T-215 Lantern Book: behaviour review, round 1

Reviewer: behaviour. I did not build this. I edited no project file.
Scope: `src/scenes/LanternBookScene.js`, `src/scenes/LockerScene.js` (book button), `src/main.js` (register), `tests/menuLayout.test.js`.

Score: 4.6 / 5. Pass: yes (0 blockers, 0 majors, 3 minors).

## How I checked
- `npx vitest run`: 23 files, 767 tests pass. The 12 book and Locker-book cases in `tests/menuLayout.test.js` pass.
- My own probe in headless Chrome (scripted 60 Hz clock, my own vite server on port 5187, stopped by PID after). Scripts and log stay in the scratchpad.
- I read the scene code, the Locker diff, `src/platform/back.js` and the book calls in `GameOverScene.js`.

## Paths that work
| Path | Result |
|---|---|
| Book with no payload | opens on CREATURES; BACK goes Home |
| Payload with an unknown card id | opens with no card open, no error |
| Payload with each of the 48 ready cards | every card opens on its tab, scrolled to it, no throw |
| Payload with a moment card | opens on MOMENTS with that card open |
| `+N` from the Result (back, no card) | opens with no card |
| Corrupt save (bad JSON) and a save that is JSON null | book opens with defaults (2 / 48) |
| Failed save on USE (setItem throws) | no throw; "NOT SAVED ON THIS PHONE" shows; the saved hero is unchanged. Same rule as the Locker. |
| Tap on the open card | turns to the detail side, a second tap turns it back |
| BACK with a card open | closes the card first; a second BACK leaves |
| Tap a tab while a card is open | closes the card; the tab does not change |
| Drag on a card | opens nothing |
| Pointer cancel on a card | opens nothing |
| Two fingers | no card opens; only the last finger scrolls |
| Leave the book while the card turns | the `book-card` rig is gone on Home |
| Resize 891x411 to 844x390 with a card open | the card stays open, one rig |
| Scroll to the end of CREATURES (8 shelves) and MOMENTS (4 shelves) | the last shelf is reachable and its cards take taps |
| A long shelf scrolled to its end | the right chevron goes away; the last card takes a tap |
| Locker: LANTERN BOOK, then BACK | returns to the Locker |
| Result: small card, then BACK twice | returns to the Result with `seen: true` (verifier log) |

## Findings

### 1. minor: Android Back in the book always goes Home (handoff)
- Where: `src/platform/back.js:8` (`backAction`) and the `backButton` listener. This WP does not own the file.
- What: `backAction("book")` returns "menu". On the phone, Back with a card open goes Home, not to the closed card.
  Back from a book opened on the Result skips the Result. BACK on screen does both right.
- Fix (handoff, the builder notes have it too): in the listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`.
  `goBack` already closes an open card first, then goes to `back.scene`.

### 2. minor: a drag that starts in the top bar scrolls the shelves
- Where: `src/scenes/LanternBookScene.js:192-212` (`handlePointerDown`, `handlePointerMove`).
- What: a finger that goes down on a tab or the title (y < 76) and moves 8 px or more scrolls the shelves up and down.
  Probe: a 30 px drag that started on the MOMENTS tab set `scrollY` to 30. The tab press is cancelled, so no wrong
  action runs. But the page moves under a finger that is not on it.
- Fix: in `handlePointerDown`, when `p.y < TOP || p.y > BOTTOM`, store `outside: true` on the drag. In
  `handlePointerMove`, do not set an axis for such a drag (`if (d.outside) return true;` before the axis check).

### 3. minor: back from the book, the Locker always opens on HEROES
- Where: `src/scenes/LockerScene.js:65-70` (`onEnter` calls `setTab("hero")`) and `:91` (the book control).
- What: Locker on CAPS, open the book, BACK: the Locker shows HEROES (probe: `hat -> book -> locker:hero`). The user loses
  the tab they were on.
- Fix (both edits in files this WP owns): the book control passes `{ back: { scene: "locker", payload: { tab: this.tab } } }`;
  `onEnter(game, transition)` calls `this.setTab(transition?.payload?.tab ?? "hero")`.

## Notes, not findings
- A corrupt save logs one `[storage] Failed to load key` console error. That is the storage module, before this WP.
- The open card covers part of the title bar (card y 30 to 382). That is a layout choice of DDC 7.10; the visual
  reviewer judges it.
- `harness/research/` does not exist in this checkout. I checked the actions DDC 7.10 lists and the paths above.
- Privacy scan of `harness/evidence/T-215/`: no home folder, user name, temp path or local IP found.
