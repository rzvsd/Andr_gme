# T-209 round 1: behaviour

Verdict: **pass**. 0 blockers, 0 majors, 4 minors (1 of them a handoff, 1 a decision). Score **4.7 / 5**.

## How it was checked
- The diff of the four owned files, and the code they call: `progress.js`, `roster.js`, `cards.js`, `uiKit.js`, `back.js`.
- Own browser run: the real game in headless Chrome at 844x390, with a scripted clock and real pointer events.
- `npx vitest run`, full suite, once: 586 passed, 23 files. I did not run the build; the verifier did (exit 0).
- `harness/research/` does not exist in this checkout, so there is no audit list. I compared with the Locker at HEAD.

## What works

| Action or failure path | Result |
|---|---|
| Home, LOCKER, all 18 tiles, DONE as a new player | free items equip, locked items only preview, the save keeps only the free pick |
| Equip Lug, top hat and mint, then DONE | Home shows the look, the save has it, the Home dot goes away, stars and wins are kept |
| Page reload, then PLAY | the look is still on, Lug reads `ON · 2 WINS`, the match gets `lug~tophat~mint` |
| Preview, then the Android Back action (Home) | nothing is equipped; the next visit opens clean on HEROES |
| Version 1 save with old hero ids | `ninja` opens as Fizz with its cap and paint; backup written |
| Damaged save: not JSON, null, array, unknown or null ids, bad win counts, a creature with no def | 8 of 8 open on all tabs, no `undefined`, `NaN` or `?`, and equip works after it |
| Storage refuses reads or writes | no crash, the Locker stays usable, DONE works |
| Pointer cancel, drag off, a second finger on a tab | nothing is equipped |
| 30 creatures: arrows, 7 fast taps, tab change | right page each time, no pager on CAPS |
| 20 visits with a new look each time | 1 rig, the same 7 geometries, 1 texture and 5 programs |
| Page errors | none; only the storage warnings that the tests force |

## Findings

### 1. Minor: a preview stays on the stage after the page turns
- Where: `src/scenes/LockerScene.js:96` (`turnPage`).
- What: tap FAKE15 on page 2, then the right arrow. Page 3 shows, but the stage still has FAKE15 with its rule, and no
  tile on the page is marked. Nothing is equipped by mistake. Needs 13 or more creatures, so no player sees it today.
- Fix: add `this.preview = null;` in `turnPage`, as in `setTab`.

### 2. Minor: a creature can keep its NEW tag after a visit
- Where: `src/scenes/LockerScene.js:67` (`onExit`) with line 150 (`fresh`).
- What: the tile is open when the earn rule is met (`kindled`), but `onExit` marks only `p.unlocked` as seen. That list
  grows only after a match. With a version 2 save of 45 stars and 1 win and an empty `unlocked` list, Fizz and Taper read
  NEW on each of 3 visits, and Home showed no dot. A real player gets this state when a later build adds a def whose rule
  is already met (T-210, Dottle at 80 stars). It ends after the next match. The `onExit` line is older than this WP.
- Fix: import `kindled` from `roster.js` and write
  `p.seen = [...new Set([...p.unlocked, ...kindled(p).map((id) => itemKey("hero", id))])];`.

### 3. Minor, decision: NO CAP looks the same as OWN HAT
- Where: CAPS tab, `src/hero/cosmetics.js:39` (`none`); the price is in `src/config/progress.js` (ROAD, 240 stars).
- What: a lantern creature has no hat of its own. Both tiles give a rig with the cap `none`. So the last step of the Star
  Road, 240 stars, gives nothing the player can see. DDC 6.8 keeps the id, so the builder followed the doc.
- Fix: the orchestrator picks one: another reward at 240 stars, or a real cap for that id. Keep the id in old saves.

### 4. Minor, HANDOFF: a failed save is silent
- Where: `src/config/progress.js` (`saveProgress`), not owned; seen from `src/scenes/LockerScene.js:108`.
- What: when storage is full, the Locker shows Lug with ON, but Home shows Bonkle again after DONE. No message tells the
  player. The behaviour is the same at HEAD, so it is not a regression.
- Fix: `saveProgress` must report a failed write, and the Locker then shows one line, for example `NOT SAVED`. This needs
  an edit in `progress.js` by the WP that owns it.

## Acceptance check of the WP
The three handoffs are met in the running game: the locked text comes from the `earn` rule, only creatures with a def are
listed, and no code reads the removed `palette` helper field.
