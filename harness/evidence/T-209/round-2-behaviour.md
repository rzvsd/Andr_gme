# T-209 round 2: behaviour

Verdict: **pass**. 0 blockers, 0 majors, 0 minors. Score **4.8 / 5**.

## How it was checked
- The diff of the owned files, of `src/ui/itemNames.js` and of the comment in `src/config/progress.js`, and the code they
  call: `progress.js`, `roster.js`, `cards.js`, `uiKit.js`, `back.js`, `Game.js`.
- Own browser run, not the script of the builder or the verifier: the real game in headless Chrome at 844x390, a scripted
  clock, pointer events on the page. 18 cases, 18 pass. The script is not saved in the repo.
- `npx vitest run`, full suite, once: 589 passed, 23 files. I did not run the build; the verifier did (exit 0).
- `harness/research/` does not exist in this checkout, so there is no audit list. I used the actions of the Locker at HEAD.

## Round 1 findings

| Round 1 finding | State now |
|---|---|
| 1. A preview stays after the page turns | Fixed. A locked creature on page 2, then the arrow: no preview, no rule line, page 3 |
| 2. NEW stays after a visit | Fixed. Save with 45 stars, 1 win and an empty `unlocked` list: NEW on the first visit, gone on the second. `seen` gets no creature without a def |
| 3. NO CAP looks like the default cap | Decided, goes to T-211. Not counted |
| 4. A failed save is silent | Decided, goes to T-214. Not counted |

## What works

| Action or failure path | Result |
|---|---|
| New player taps every tile on every tab, then DONE | locked items only preview, nothing locked is saved, no `undefined`, `NaN` or `?` |
| All unlocked: tap every tile | every tile equips and is saved; Home shows the same look, the dot goes away, stars and wins stay |
| PLAY with Lug, top hat and mint | the match gets `lug~tophat~mint`; the cap and the paint show on the screen |
| Preview, then the Android Back action | Home, nothing equipped; the next visit opens clean on HEROES |
| 30 creatures: 7 fast taps on the arrow, back over the first page, tab change | right page each time, no arrows on CAPS |
| A match after NEW was cleared early | the result still lists Fizz and Taper as unlocked |
| Repeated visits | the `seen` list keeps its map keys, has no doubles and does not grow |
| Version 1 save with old hero ids | opens as Fizz with cap and paint, wins kept, backup written |
| 8 damaged saves (not JSON, null, array, number, null lists, unknown ids, text as counts, a creature with no def) | all open on all tabs, equip and DONE work |
| Storage refuses writes, or reads | no crash, the Locker stays usable, DONE goes home |
| Pointer cancel, drag off, a second finger, a finger held while the tab changes | nothing is equipped by mistake |
| 20 visits with a new look each time | 1 rig, the same 8 geometries, 1 texture and 5 programs |
| The new names on other screens | Home says `NEXT: CAP` and `BEANIE` |
| Page errors | none; only the storage warnings that the tests force |

## Findings
None.

## Limits
- The Back case calls `backAction` and the scene switch. The native plugin does not run in a browser.
- The storage cases replace the browser storage calls. No check was run on a real phone.
- The result screen was not opened. The result case calls `recordMatch` and reads its summary.
