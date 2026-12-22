# T-211 fixer notes, try 2 (after review round 1)

Checks: `try-2-test.log` (714 tests pass), `try-2-test-glowup.log` (29 glow-up cases), `try-2-build.log` (build passes,
scratch outDir). `try-2-browser-fix.log`: a scratch run of the real Locker at 844x390 (scripted clock, real pointer path).
`try-2-locker-cap-then-glow.png`: CAPS tab, a locked cap tapped, then the locked switch. One rule line, no count under the
fighter, the switch not lit.

## Fixed
| Finding | Change |
|---|---|
| Major (rubric, behaviour, code): cap or colour preview and the locked switch drew two rule lines at y 340 | `pressGlow` sets `preview = null` first. One look and one rule at a time. New cases for CAPS and COLOURS: no `UNLOCKS AT`, the glow-up rule once. |
| Major (rubric pass rule) | Follows from the fix above (A4 star). |
| Minor: second tap in the first 0.25 s of a trim | `motion.trim(on)`: before the swap the running trim only changes its target, so the light goes on and the rig never shows a look it did not show. After the swap a new trim starts at the point of the dip with the same light (inverse smoothstep), and keeps the look it shows (`s.trimFrom`). `apply` swaps from `trimFrom` to `trimTo`. New cases: a second tap at tick 5 and tick 20, reduceFlashing off and on. The look sequence is OFF only, or OFF, ON, OFF. The light moves 0.06 or less per tick. |
| Minor: a locked switch had the mint border | `ctl.highlight = on`. |
| Minor: the wins count showed twice during a peek | The count line under the fighter is gone during a peek; the switch keeps it. |
| Minor: `getActor` outside the layer's try/catch | `dressHero` catches and warns. The layer's own `safeRender` then turns the layer off if the rig cannot build. |

## Deferred
- `browser.mjs` reads `T.actor()` before the actor exists, and the 40 px background of `sheet.html` differs between the
  columns. Both are evidence files; this round must not edit evidence. Fix: step frames until `T.actor()` is defined
  (cap 100) before the first read; give both 40 px columns the same background and render the sheet again.

## Handoffs (files this WP does not own)
- Glow-up outside the Locker and the card hook: builder handoffs 1 to 3 in `try-1-builder-notes.md`, as written. Then
  `LockerScene.dressHero` can go.
- `creatures.js` glow-up data: Lug's lit frame 0.06 u thick or a lit door window; a stronger tint for Glint and Taper.
  Keep the 40 px IoU at 0.90 or more.
- Star Road step 240 (`hat:none`, NO CAP): the builder's proposed edit (Deferred section of try 1) in one WP that owns
  `cosmetics.js`, `buildLantern.js`, `cards.js` and `progress.js` ROAD.
