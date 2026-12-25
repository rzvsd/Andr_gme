# T-363, round 3, behaviour and code review

Result: **fail** (0 blockers, 1 major, 3 minors). Behaviour score **4.5 of 5** (enough; the major stops the pass).

Commit 6f98fb9. The major is older than this change and round 2 did not see it. It breaks a line that this change added to the brief:
"A refused save is never shown as done: the page reads the save back, shows what the phone keeps, and says NOT SAVED."

## Round 2 findings, seen in the running game
| Finding | Now |
|---|---|
| 1 (major), PLAY names a hero the match does not start with | **Fixed for the hero.** Hall open at ZIP, save refused: the first tap on PLAY stays, NOT SAVED ON THIS PHONE, PLAY AS DOT; the next one goes on with DOT. The same with UPGRADE and with the coins. Hero page: the arrows keep DOT, PLAY AS DOT. When the phone saves again, the next tap works and the words go. The rest of the page still does it: finding 1 |
| 2, dark row in a hall opened soon | Fixed. Pictures come one by one. Fresh start, HEROES about 1 s after it: the first at 2.0 s with the pause; six of seven at once at 5.1 s with the pause set to 0 in the browser. The last hero comes later than without the pause (3 pairs of runs, 0.7 to 2.8 s, on a machine without a graphics card). For T-367 to look at on the phone |
| 3, "200 MORE" | Fixed at all three sizes; it does not touch the step bars |
| 4, the rule of the night lights | Fixed. All 8 heroes at three sizes, on every tab, plus every locked item with DOT: no line comes nearer than 3 px to an arrow |
| 5, the jump covers the bar | **Partly.** Much lower, but not "under the bar": finding 2 |
| 6, TAKE OFF of another toy | Fixed for touch and keyboard. It brought finding 3 |

## The whole task again
| Checked | Seen |
|---|---|
| New, middle and rich save; 844x390, 800x360, 891x411 | All parts inside, right numbers. `audit.cjs`: 0 findings on the states of both pages at the three sizes |
| Touch: tap, second tap on the same place, swipe over four pods, tabs, arrows, BACK | Right place and right hero each time. The second tap does nothing on the new page |
| Keyboard: Tab, Enter, arrows, Escape twice | Home, hall, page and back. The hidden toy buttons are skipped |
| REDUCE FLASHING, stepped clock | Cross-fade in, out and between tabs; no circle |
| Refused save | Hero right; upgrades, colours and night lights wrong: finding 1 |
| Films of the walk there and back and of tab slides | No black. Bar, hero and PLAY stand still in the slide |
| A friend's challenge from a link (`makeReady`) | The rival's shader is built first, all 8 are ready, PLAY starts the match |
| Tests named in the task; `lint:design` on both scenes | 342 of 342 pass; 0 findings. Page errors: none |

Would a kid like it? In my view yes. The hall reads as a suit hall at once: tubes in the hero's colour, the front one opens, its power plays
behind it. The page says in one look what a tap gives and what it costs, and the hero laughs when it gets stronger. It feels like a good
mobile game in normal play. The three minors are small; the major needs a phone that refuses to save.

Not checked: the whole test suite and the build (not in this task), the phone, sound by ear.

## Findings
1. **major. With a refused save the hero page shows upgrades, colours and night lights as done, and the match has none of them.**
   Where: `src/scenes/WorkshopScene.js:240` (`buy`), `:304` (`dress`), `:333` (`pressGlow`).
   See it: middle save with 940 coins, hero page, make `localStorage.setItem` throw. Tap HEARTS, POWER and SPEED: the coins go from 940 to
   620, HEARTS says FULL, the hero jumps, the upgrade sound plays. Tap MINT: DOT is mint, the tile says ON. PLAY starts with a blue DOT and
   5 hearts (the same taps with a phone that saves: mint, 6 hearts). BACK to the hall shows 940 coins again. NIGHT LIGHTS also says ON.
   NOT SAVED ON THIS PHONE stands under the name, but everything else on the page says the opposite.
   Fix: as `nextHero` does now: after the save `this.progress = loadProgress()`, and `notSaved` when the change is not in it. Then no `bought`,
   no upgrade sound (`pod_locked` instead) and no `trimTo`. In `dress` only when `save` is true, so a dragged toy goes back when it is let go.
   Tests: coins, steps, colour, toy and switch stay as stored. The test at `tests/progress.test.js:1214` only looks for the words.
2. **minor, rest of finding 5. The jump after an upgrade still covers part of UPGRADES, the lit tab.**
   Where: `src/scenes/WorkshopScene.js:38` (`rigFor`), `:46` (`HOP`).
   See it: first looks, no extra toys, buy POWER. NAP's cap covers the U and part of the P for about 0.15 s; DOT's roof covers the left of the
   accent line and the foot of the letters for about 0.2 s; RAY's top ray crosses the line. GULP with a rocket touches the P.
   Why: DOT, ZIP, NAP and RAY are sized to fill the stage exactly up to the bar, so any jump and stretch goes over it. The test checks that a
   smaller `hop` is lower, not that the hero stays under the bar.
   Fix: a smaller rig while it cheers (`rigFor` with room for the jump and the stretch; `update` already eases the size). NAP needs the most:
   about 35 design px, RAY about 22.
3. **minor, new with these fixes. The three toy buttons flash up when a tab is tapped while a locked toy is shown.**
   Where: `src/scenes/WorkshopScene.js:740` (`drawLine`) and `:759` (`drawToyButtons`).
   See it: DOT, TOYS, tap the locked UFO (no buttons), tap COLOURS. Minus, plus and TAKE OFF appear over NIGHT LIGHTS and fade, about 0.1 s.
   Why: `setTab` has cleared `preview` before the old tab is painted for the fade.
   Fix: keep in `this.left` whether a locked toy was shown, and paint no buttons then.
4. **minor, tool. `scripts/film/audit.cjs` says "0 finding(s)" for a state that does not exist.**
   Where: `scripts/film/audit.cjs:15`. See it: `node scripts/film/audit.cjs 844x390 workshop/nonsense`.
   Why: the page is `ready` also after an error, and the script does not read `window.__screens.error`. A wrong name or a broken page passes.
   Fix: print the error and count it, as `screen.cjs` does.

## Order of work
1. Finding 1 with its tests. 2. Finding 3, one line and one test. 3. Finding 2. 4. Finding 4.
