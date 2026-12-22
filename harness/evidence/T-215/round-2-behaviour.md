# T-215 Lantern Book: behaviour review, round 2

Reviewer: behaviour. I did not build this. I edited no project file.
Scope: `src/scenes/LanternBookScene.js`, `src/scenes/LockerScene.js` (book button, return to the tab), `src/main.js`
(register), `tests/menuLayout.test.js`.

Score: 4.7 / 5. Pass: yes (0 blockers, 0 majors, 2 minors).

## How I checked
- `npx vitest run tests/menuLayout.test.js`: 83 pass. `npx vitest run`: 23 files, 769 tests pass.
- My own probe in headless Chrome (scripted 60 Hz clock, my vite server on port 5187 with `--host 127.0.0.1`,
  stopped by PID after). The scripts and log stay in the scratchpad.
- I read the scene code, the Locker and main diffs, `src/platform/back.js`, and the book calls in `GameOverScene.js`.

## Round 1 findings, now
| Round 1 finding | Now |
|---|---|
| Behaviour 2: a drag from the top bar scrolls the shelves | Fixed. A drag that starts at y < 76 or y > 389 sets axis `none`: it scrolls nothing and only cancels the press. |
| Behaviour 3: BACK from the book always opens the Locker on HEROES | Fixed. The Locker passes `{ tab, page }` and `onEnter` restores the tab. |
| Code 1: NOT SAVED stays on for the next card | Fixed. `openCard` clears `notSaved`. |
| Code 2: off-stage rig draws while the card rests on its front | Fixed. The off-stage rig is made only while `to === 1`. |
| Rubric major 2: the card turns with reduceFlashing on | Fixed in the scene. `update` sets `turn = to` at once. |
| Behaviour 1: Android Back goes Home | Open. Handoff (finding 1 below). |

## Paths that work (probe)
| Path | Result |
|---|---|
| Drag from the MOMENTS tab, 30 px down and 30 px up | `scrollY` stays 0, the tab does not change |
| Drag from the title, 200 px sideways | no shelf moves, no scroll |
| Drag that starts under the last tap point (y 400) | `scrollY` stays 0 |
| A normal vertical drag on the shelves | scrolls (150) |
| A tap on a tab after those drags | the tab changes |
| Locker CAPS, LANTERN BOOK, BACK | Locker on CAPS |
| Locker COLOURS, book, open a card, BACK, BACK | first BACK closes the card, second returns to Locker on COLOURS |
| Home to Locker (no payload) | HEROES, as before |
| Locker with a junk payload `{ tab: "zzz", page: 99 }` | HEROES, page 0, no throw |
| reduceFlashing on (set on the scene): open Bonkle | turn is 1 in the first frame, one rig; tap turns to 0 at once, rig gone; tap again, 1 and rig back |
| reduceFlashing off: open Bonkle | turn 0.056 after one frame, 1 after 30 frames, one rig |
| Failed save on USE (setItem throws) on Lug | NOT SAVED shows, saved hero unchanged; close, open Bonkle: NOT SAVED is gone |
| USE on Lug with a good save, BACK, BACK | Home, saved hero is Lug |
| Empty storage, `switchScene("book", null)` | CREATURES, no card open, 8 shelves; BACK goes Home |
| Payload `back` to a scene that does not exist | BACK stays in the book, no throw (only code can send this payload) |
| Two fingers: the second drags, the first lifts without a move | nothing opens; only the drag scrolls |
| Leave the book mid-drag, then come back | `drag` is null, scroll at 0, no stale scroll from the old finger |
| Result: small face 0, then BACK twice | the book opens on MOMENTS at `moment.firstWin`; BACK twice returns to the Result with `seen: true` |
| Page errors | none (one `[storage] Failed to save key` line from the forced failed save, as expected) |

## Findings

### 1. minor (handoff, `src/platform/back.js`, not owned): Android Back in the book always goes Home
- Where: `src/platform/back.js:5-9` (`backAction`) and `:22` (the `backButton` listener).
- What: unchanged from round 1. `backAction("book")` returns `menu`. On the phone, Back with a card open goes Home, not
  to the closed card. Back from a book opened on the Result or the Locker skips them. The on-screen BACK does both right.
- Fix (handoff to T-216 or the owner of `back.js`): in the listener, before `else game.switchScene("menu")`, add
  `else if (game.currentSceneName === "book") game.currentScene.goBack(game);`.

### 2. minor: the Locker restores every page but page 0
- Where: `src/scenes/LockerScene.js:72` (`if (Number.isInteger(page) && page > 0 && page < this.box.pages)`).
- What: `setTab` puts the page on the item in use. The restore then skips page 0. A user on page 0 of a tab whose item
  in use is on page 1 comes back from the book on page 1. Today no tab has a second page (8 creatures, 7 caps, 7 colours;
  12 a page), so no user sees it now. It shows as soon as a tab gets a 13th item.
- Fix: `page >= 0` in place of `page > 0`.

## Notes, not findings
- `reduceFlashing` is not in `DEFAULT_SETTINGS` and `normalizeSettings` drops it (`src/config/settings.js:72-86`), so
  `loadSettings().reduceFlashing` is never true in this checkout. That is before this WP and outside it. I checked the
  book's reduceFlashing path by setting the flag on the scene. The rubric reviewer may want to know this.
- `harness/research/` does not exist in this checkout. I checked the actions DDC 7.10 lists and the paths above.
- No try-2 builder notes exist in the evidence folder; I judged the code as it is.
