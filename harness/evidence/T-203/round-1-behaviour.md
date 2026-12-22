# T-203 round 1: behaviour review

Verdict: **pass**. 0 blockers, 0 majors, 2 minors (both handoffs). Behaviour score **4.8 / 5**.

`harness/research/` does not exist in this checkout, so there is no audit list to walk. I walked the match flows from `TowerScene.js` instead.

## What I ran
- `npx vitest run`: 533 of 533 pass, 23 files. `tests/towerMaps.test.js` alone: 233 pass, slowest case 965 ms.
- `vite build` into a temp folder: pass. The `?fighters=` code is not in the production bundle.
- A Node run with a stub renderer: 12000 ticks with random input, 3 maps, 3 pairs (old, taper and bonkle, lug and fizz). The knockout counts are the same for each pair of a map (8, 9, 8). No pose value is NaN or infinite. Time per tick: 21 to 41 us for lantern, 21 to 34 us for old.
- The game in headless Chrome with a scripted 60 Hz clock and `?fighters=taper,bonkle`, plus short runs with no query and with `?fighters=nobody,fizz`.

## Flows
| Flow | Result |
|---|---|
| Escape pauses in play, 60 ticks pass, Escape resumes | the fighter states and lights do not move in the pause |
| Pause during the knockout, then resume | the win goes on from where it was |
| Screen size changes in a match | rim stays 2 px for both |
| Pickup weapon held, last shot fired (BOOMER, WHISPER, FLARE) | model goes away, back to the bare hands |
| Player wins a round | winner plays win, loser plays knockout |
| Bot wins a round | same, sides changed |
| SKIP in the replay | next round: both idle, 3 hp, at the start points |
| Quit to menu from a pause | menu opens, the match world is gone |
| Enter a match again, four times, on three maps | menu programs stay at 5, no page error |
| Save fails at the match end (storage throws) | the result screen opens; only the known storage warning |
| Unknown or missing creature name | the fighter of the menu plays |
| No query (old fighters) | match starts with the menu fighters, no page error |

Match programs stay at 13 after shots with three pickup weapons, so nothing compiles in the middle of a match.

## Findings
1. **minor, HANDOFF, older than this WP.** `src/config/settings.js` (`DEFAULT_SETTINGS`, `normalizeSettings`). The settings file has no `reduceFlashing`, so `TowerScene.js:139` always passes `false`. The lantern path for it works (unit case), but no player can reach it.
   Fix: add `reduceFlashing: false` to `DEFAULT_SETTINGS`, and keep the field in `normalizeSettings` with `coerceBoolean`, like the other switches.
2. **minor, HANDOFF to the owner of `motion.js`.** `src/hero/lantern/motion.js`, `step`, the line `s.mode === "win" && s.modeT > winSeconds`. The win ends 98 ticks after the knockout, about 1.63 s. DDC 4.2 asks for 1.6 s or less. No harm in play: the loser is still down then.
   Fix: `s.modeT >= winSeconds - 1e-6`.

## Seen, no finding
- The menu keeps 8 more geometries and 1 more texture after each match. The old fighters give the same numbers, so this WP did not cause it (T-208).
- The replay shows no recoil, hit or win. T-204 adds the `ev` bits to the rows.
- `apply` runs on each tick, not on each drawn frame. T-205 changes that.
