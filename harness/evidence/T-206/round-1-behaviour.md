# T-206 round 1, behaviour review

Result: pass. Blockers 0, majors 0, minors 2. Behaviour score: 4.7 out of 5.
The reviewer did not build this work. There is no `harness/research/` folder, so the action list comes from the code
(match, pause, sound switch, replay, dev page controls) and from the T-206 row.

## What was run
| Check | Result |
|---|---|
| Full `npx vitest run` | 613 passed, 23 files |
| `check.mjs` | 0 failed |
| Three whole matches in headless Chrome with a real audio context and a scripted clock: Taper and Fizz, Lug and Bonkle, and the default cast (own server, own script) | All three went through play, ko, replay, intro and the game over screen. No console error. No sound call failed |
| Event payloads in those matches | Each shot, landing, hit and knockout carried the right `voice`. Each one played the preset of its creature. A hit and a knockout also played the shared blow |
| Pause | No new sound in 60 ticks of pause. The match went on after it |
| Sound off in a match | Master gain 0, and a voice call returned false. Sound on worked again |
| Fighter without a voice (unit test) | Keeps the old shot, hit and knockout. No landing sound |
| Dark and lit | The level of the own body goes to 0.30 in the dark and back to 0.50 in the light and in the replay (code read and unit test) |
| Dev page: 5 tabs, 8 moments, 7 toggles, blind glance, 4 rebuilds | No console error, no broken matrix. Geometry count 181 before and 180 after the rebuilds |
| Dev page, directions 2 to 4, against the last commit | All readout numbers are the same as before |
| Dev page, direction 1 | No red value for the four starters |

## Findings
1. minor (handoff), `src/hero/lantern/motion.js:608` to `636`, render `moments-large-*.png`, Fizz, knockout. The smoke
   ring still looks like a box with a square hole. The T-206 handoff line asked for thicker corner puffs and one fade for
   the whole ring. T-206 does not own this file, so another round cannot fix it. The builder notes say that the edit is
   "in the handoff", but the evidence folder does not hold it.
   Fix: give `motion.js` to a WP (T-210 owns it next). Proposed edit, not run by this reviewer: move
   `const fade = 1 - smooth(u, 0.8, 1);` to just after `const u = s.smoke;`. In the ring branch use
   `const r = (0.16 + 0.14 * u) * fade;` and `const thick = (0.09 + 0.05 * u) * fade;`. At the end use
   `const shrink = s.ring ? 1 : fade;` in place of `fade` in `wide` and `high`.
2. minor (handoff), `harness/DESIGN-DIRECTION-CHARACTERS.md` section 6.7, worked example. It sends the reader to the
   `bulb` def in `src/hero/options/directions.js`. T-206 removed that def. The example also has the old Bonkle body
   colour `#eef6ee`.
   Fix: point to the `bonkle` def in `src/hero/lantern/creatures.js`, and set the body to `#eff7dc`.

## Notes, not findings
- The landing of the rival now has a sound, at the same level from any distance. The same landing already showed as a
  loud ripple and on the mini map, so it gives the player no new fact.
- Nobody has listened to the sounds. Only levels and calls are checked.
