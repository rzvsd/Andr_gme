# T-208 round 1, behaviour review

Verdict: pass. Score 4.6 of 5. 0 blockers, 0 majors, 2 minors (1 handoff).
Method: own headless Chrome script on the real page (844x390, scripted 60 Hz clock), plus the unit tests.
`harness/research/` does not exist in this checkout. The list of actions came from the scenes and their controls.

## Findings

### 1. minor (HANDOFF): the equipped hat and colour do not show in the match
- Where: `src/tower/fighterView.js:107` (`createLanternView`). T-208 does not own this file. T-204 owns it now, T-205 next.
- What: with BEANIE and MINT on Bonkle, Home draws cap `beanie` and paint `mint`. After PLAY, player 1 has
  `def.cosmetics = { hat: "beanie", palette: "mint" }`, but the rig has cap `none` and paint `default`.
  Before T-208 the menu gave the match an old hero def that held the hat and the colour, so the match drew them.
  Now a player earns an item, puts it on, and does not see it in the duel.
- Fix: in `createLanternView`, directly after `const rig = buildLantern(def);`, add:
  `rig.setCap(def.cosmetics?.hat);`
  `rig.setPaint(def.cosmetics?.palette);`
  I made the same two calls on the live match rig: cap `beanie` and paint `coral` were set and drawn, no errors.
  The match owner should add a case: a look def gives a match rig with its cap and paint.

### 2. minor: no committed check covers the look in the match
- Where: `harness/evidence/T-208/browser.mjs`, the check "match from the menu, lit".
- What: the match checks use Bonkle with no hat and no colour. So the checks pass with finding 1 present.
- Fix: save `{ hero: "bonkle", hat: "beanie", palette: "mint" }` before one match check and compare `rig.state.cap` and
  `rig.state.paint` with the equipped items. Do it with the fix of finding 1.

## What I ran
| Check | Result |
|---|---|
| `npm test` | 557 of 557 pass, 23 files |
| `tests/versusHeroLayer.test.js` | 61 of 61 pass |
| PLAY, three knockouts, replays, result screen | pass, the result shows the equipped look |
| Result: REMATCH, MENU. Home: fighter, Daily Duel. Locker: DONE, BACK | pass by tap; 1 actor in a menu, 0 in a match; light preset right each time |
| Locker: creature, hat and colour picks, preview of a locked hat, back to own hat | pass, the rig follows each tap |
| 55 item taps in the Locker | memory the same before and after: 7 geometries, 1 texture |
| Failed save in the Locker | no crash; the pick shows, Home goes back to the last saved look (as before) |
| Corrupt, empty, old (`vector`) and unknown saves | no crash; Bonkle, Bonkle, Taper with top hat and coral, Bonkle |
| 120, 60 and 30 frames in a second; a gap of 60 s | 60 motion steps each; the gap gives 6 steps |
| Win flag held for 12 s | the moments seen are win and idle, so the win ends |
| WebGL context lost and restored | the creature draws again |
| No WebGL for the menu canvas | all screens work without the creature |
| The layer throws while it draws | one log line, the layer goes off, all screens work, `snapshot` gives null |
| Stills of 97x131 and 1800x900 | right sizes; canvas size and light preset back as before |

## Notes, not findings
- `reduceFlashing` reaches the motion when the screen has it. `normalizeSettings` drops the key, so it is always off today.
  T-216 already has this handoff.
- The run used software WebGL. No real phone was used. I did not run the build; the verifier log shows it passes.
