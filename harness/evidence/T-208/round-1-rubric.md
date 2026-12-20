# T-208 round 1: visual rubric review

Result: **pass**. 0 blockers, 0 majors, 6 minors (3 of them are handoffs). Rubric average 2.85. No item at 0, all
starred items at 3.

What I judged
- The diff of the five owned files, the builder notes, the logs and the builder renders.
- My own renders at 891x411, 2 px per css px, from my own server (stopped after): the four starters on Home, the four
  with a top hat and coral in the Locker (`round-1-rubric-sheet.png`), a won Result, eight stills, a match with a worn
  look, and a 3 x zoom.
- `npx vitest run tests/versusHeroLayer.test.js`: 61 passed. I did not run the full suite or the build. The verifier
  did (`try-1-verify-test.log`: 557 passed; `try-1-verify-build.log`: exit 0).

## Findings

### 1. Minor, HANDOFF: the cap and the paint do not show in the match (R1, V1)
- Where: `src/tower/fighterView.js`, `createLanternView`; `round-1-rubric-match-look.png`.
- What: I equipped `bonkle~tophat~coral` and started a match. The def carries `cosmetics: { hat: "tophat", palette:
  "coral" }`, but the rig says cap `none` and paint `default`. The same look is worn on Home, Locker and Result. Before
  this WP the composed old def carried the hat and the colour into the match. The builder notes do not say this.
- Why minor: the only fix is in a file of T-204 and T-205. Players see it, so it must not wait for T-216.
- Fix, right after `const rig = buildLantern(def);`:
  ```js
  rig.setCap(def.cosmetics?.hat);
  rig.setPaint(def.cosmetics?.palette);
  ```
  Add one case: a def with a look gives `rig.state.cap` and `rig.state.paint` in the match.

### 2. Minor, HANDOFF, already logged: the reduceFlashing setting can never be on (M3)
- Where: `src/config/settings.js`, `DEFAULT_SETTINGS` and `normalizeSettings`; read at `src/ui/uiKit.js:91`.
- What: `normalizeSettings` drops every key it does not know. I saved `reduceFlashing: true`, and `loadSettings()` gave
  no such key. So `ScreenBase.reduceFlashing` is always false. `TowerScene.js:139` reads the same setting.
- The T-203 review found it first and `harness/TASKS.md:690` has the handoff. This WP only adds one more reader.
- The layer itself is right: with the flag passed in by hand, Bonkle's face in the win peaks at 1.0 and not 1.7.
- Fix: add `reduceFlashing: false` to the defaults, and
  `reduceFlashing: coerceBoolean(source.reduceFlashing, fallback.reduceFlashing ?? DEFAULT_SETTINGS.reduceFlashing)`.

### 3. Minor: the unlit still keeps dark red beads (T3)
- Where: `src/scenes/versus/versusHeroLayer.js`, `snapshot`, the `unlit` branch; `round-1-rubric-zoom.png`, middle.
- What: the material goes dark, but the beads keep their own instance colours. The P1 team band shows as dark red dots
  on Taper, Bonkle and Fizz. DDC 7.7 asks for a dark shape with the light shut and a rim in the line tone.
- Fix: in the `unlit` branch give every bead one neutral colour with `mesh.setColorAt` over `rig.chains`, and set
  `instanceColor.needsUpdate`. The rig is thrown away after the still, so nothing has to be put back.

### 4. Minor: raw light colours, one of them a copy of a token (T1)
- Where: `src/scenes/versus/versusHeroLayer.js`, `LIGHT_PRESETS` and `this.sun`.
- What: the new menu sky `#e8ecf4` is the value of `COLORS.text`, and `#ffffff` is `COLORS.impact`. `DESIGN.md` bans hex
  colours in scenes. `#dfe8ff` and `#3a3f4a` were there before.
- Fix: use `COLORS.text` and `COLORS.impact` here. Move the other two to `tokens.js` when a WP owns that file.

### 5. Minor: no test covers the reduceFlashing path of the layer (U1)
- Where: `tests/versusHeroLayer.test.js`, the hero layer cases; `mutations.mjs` has no such break.
- What: no hero layer case passes `reduceFlashing` to `render`, so the line `actor.motion.reduce = frame.reduceFlashing`
  can go and nothing fails.
- Fix: one case that draws a frame with the flag on and then off, and reads `motion.reduce` both times.

### 6. Minor, HANDOFF: rig faults that show at hero size (V1)
- Where: `src/hero/lantern/creatures.js` (T-206); `round-1-rubric-zoom.png`, left and right.
- What: Lug has loose red lines round the knob, the letter slot and the door. Bonkle has a red arc at its shine and a
  notch in the lower edge of its face ring. At match size they are small. On Home and on a card they are easy to see.
- Fix: take Lug's inner door, frame, slot and knob and Bonkle's shine out of the hull groups. This is mostly in the
  T-206 handoff already. The notch in the ring is new: move the ring a little off the glass.

## Rubric (gates.md section 2)

| Item | Score | Reason |
|---|---|---|
| T1 * Token compliance | 3 | Rim, dim and paint come from tokens and rules. Not deducted for finding 4: raw light colours were in this file before, and the count went down. There is no design lint, so this is by reading |
| T3 Colour discipline | 2 | The menu rim is now the player's red, so the accent stays on controls. Finding 3 |
| T4 Layout | 3 | All four fit the Home, Locker and Result stages. Feet are on the spot, nothing covers a name or a button |
| V1 Coherence | 2 | Findings 1 and 6 |
| V2 Reuse | 3 | One rig, one motion, one paint table. The old rig code left the layer |
| M1 Motion presence | 3 | Idle, quirk and full win run in the menu. The win is ready for the Result WP |
| M2 Motion quality | 3 | Steps stay at 60 Hz from 50 to 144 frames a second, with a catch-up limit |
| M3 * Reduced motion | 3 | Judged as DDC 4.4. The layer obeys the flag. Finding 2 is outside the owned files |
| A2 * Contrast | 3 | Builder readout in the menu: face 1.65 x the body or more. The darkest body (Lug, 0.37) is about 8 : 1 on the arena black |
| P1 Performance | 3 | My run: 5 programs, 8 calls and 4,336 triangles on Home, the same after each of 2 matches. Memory is level in the builder log |
| R1 * No regressions | 3 | For the owned files: Home, Locker, preview and Result work with 0 page or shader errors. Finding 1 is a real loss for the player, but it is a handoff |
| U1 * Tests | 3 | All pass, 17 of 17 breaks are caught. Finding 5 is one gap |
| C1 Copy | 3 | Names come from the roster |

Not applicable or not changed here: T2, V3, H1, A1, A3, A4, L1, K1.
Average: 37 / 13 = 2.85.
