# T-363, round 4, behaviour and code review

Result: **pass** (0 blockers, 0 majors, 3 minors). Behaviour score **4.6 of 5**.

Commit b1863ca, against 6f98fb9. A narrow round: the findings of round 3, what the fixes could have broken, one short walk.

## Round 3 findings, seen in the running game
| Finding | Now |
|---|---|
| 1 (major), a refused save shown as done | **Fixed.** 844x390 and 800x360, storage refused: new toy, plus, minus, TAKE OFF, drag of a toy, colour, design, night lights (locked and open), HEARTS, POWER, SPEED, both arrows. After each step the coins, steps, hero, world and lights of the page are those of the phone; NOT SAVED ON THIS PHONE stands there (a rule that was asked for comes first); no cheer, no upgrade sound, no trim. A dragged toy follows the finger and goes back when it is let go. Escape in the middle of a drag: the hall shows the old toy. PLAY starts with what the page showed (blue ZIP, rocket, 5 hearts). When the phone saves again, the next tap counts, the words go, and the match has it (mint, 6 hearts) |
| 2, the jump covers UPGRADES | **Fixed for the jump.** All 8 heroes, first looks and three toys, 844x390, every 34 ms: never higher than y 64; the words end at 53, the accent line at 67. NOVA with all toys at the largest reaches 59. The price of it is finding 1, and the rest of the page still does it: finding 2 |
| 3, toy buttons flash up | Fixed: DOT, TOYS, locked UFO, COLOURS, film at 34 ms: no button in any frame |
| 4, the audit and unknown states | Fixed: it names the state and counts it |

## What else was checked
| Checked | Seen |
|---|---|
| Normal saving: buy, toy, plus, colour, lights, other hero and back | Page and phone the same after each step; the trim of the lights plays once |
| Four upgrades in about 0.7 s | All four count, coins and steps right, the hero shrinks and grows softly once |
| A tab tapped 0.25 s into the cheer | The hero laughs on and grows back softly while the tiles slide; no jump in size |
| Two fingers: one drags a toy, the other taps TAKE OFF, a tab, an arrow | No error, page and phone the same |
| Win pose on Home and in the Result | Unchanged: the motion of all 8 heroes, old and new, gives the same numbers for a whole jump; both seen in the game with a full squash |
| Hall: a swipe while another finger rests on a pod | The swipe moves one pod on, the resting finger taps nothing |
| Walk with keyboard and touch, 844x390 and 800x360 | Home, hall, page and back by Tab, Enter, arrows and Escape; tabs, tiles, toy buttons, arrows by touch. Right place and right hero each time |
| `audit.cjs` on the states of both pages, three sizes | 0 findings |
| `hall`, `progress`, `versusHeroLayer` tests | 294 of 294 pass. Page errors: none |

Would a kid like it? Yes. Both pages are clear, warm and quick, and they no longer say anything the phone does not keep. What costs the
rest of the score is the moment after an upgrade: it is the best moment of the page, and now it is the calmest movement on it.

Not checked: the whole test suite and the build (not in this task), the phone, sound by ear.

## Findings
1. **minor, new with these fixes. The hero hardly moves when it gets stronger: the soft landing is gone.**
   Where: `src/hero/dots/motion.js:271` and `:272` (`* motion.hop` on the squash), `src/scenes/WorkshopScene.js:46`.
   See it: hero page, DOT, buy POWER, film at 34 ms. In the landing the body goes down to 0.93 of its height; before it went to 0.64. The
   roof of DOT moves 23 px in all, but 74 px in its own little bounce at rest, and a tap on the hero also squashes it far more. Arms, laugh,
   twirl and stars are still there, so it is not dead, only stiff. The owner asks for "soft squishy movement".
   Why: only the stretch upwards reaches the bar, but the squash downwards was made small with it.
   Fix: give the squash its whole size again and limit only the stretch, as Home does (`MenuScene.hold`, `s.sqV = Math.min(s.sqV, (tall - s.sq) * LIMIT)`).
   Tried in the browser only, inside `step()`, with `tall` 1.03, together with finding 2, for DOT, NAP, RAY and NOVA: the squash is whole again
   and no pixel gets into the words (highest y 60).
2. **minor, older, rest of round 3 finding 2. DOT's own bounce and a tap on the hero still cover letters of UPGRADES.**
   Where: `src/hero/dots/motion.js:279` (`bounce`), `:360` (`poke`); the page gives them no limit.
   See it: hero page, DOT with its first look, wait 3 to 8 s: the roof covers the feet of P and G and the accent line, at its highest y 43 to 51,
   and again every 5 to 9 s. Or tap the hero: DOT y 49, NAP 47, RAY 50 (words end at 53); ZIP, NOVA and GULP cross only the line. Each time
   for about 0.1 s over the letters and 0.2 s over the line.
   In the cheer NOVA with toys touches the left end of the line for 0.1 to 0.4 s: `MOTION.cheerMs` (1300) ends while the second jump still runs (to 1500), so the
   hero grows back in the air.
   Fix: the same limit of the stretch for every act on this page, and the hop of `bounce` and `spin` lower there too (tried with
   `Math.min(1, motion.hop * 2)`: DOT's bounce stays at y 66, its tap at 67). Keep the smaller rig until the act is over (1600 ms).
3. **minor, older. Of several upgrades bought one after the other only the first gets a jump.**
   Where: `src/scenes/WorkshopScene.js:476` (`win`), `src/scenes/versus/versusHeroLayer.js:410`.
   See it: buy POWER, CHARGE, SPEED, POWER, one a second. The act of the hero: `win` for 1.6 s, then `idle` for the other upgrades; it only keeps laughing.
   Tile, stars, sound and coins answer each time.
   Why: `win` stays true from one upgrade to the next, and the layer starts the jump only when it turns true.
   Fix: give `win` the time of the upgrade (`this.cheers(now) ? this.bought.atMs : false`) and start the jump when that value is a new one
   (`entry.win && entry.win !== actor.won`; keep `entry.win` in `actor.won`). Home and the Result give `true` and stay as they are. Test: two upgrades one second apart, two jumps.

## Order of work
None of them stops the pass. Findings 1 and 2 are one change in `motion.js` and one line in `WorkshopScene`; then 3.
