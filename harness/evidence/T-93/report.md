## Try 1
harness:verifier · 2026-12-11 22:35 · branch phase/8-1 · HEAD f8ad7bd · changed: src/ui/uiKit.js dev/screens.html scripts/ (dev/screens.html and scripts/ belong to T-94)

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-58/A-59 (part) / npm test | `npm test` | pass | try-1-npm-test.log: `Test Files 23 passed (23)`, `Tests 173 passed (173)` |
| A-58/A-59 (part) / build | `npm run build` | pass | try-1-build.log: `built in 6.18s`, exit 0 |
| DEV kit log does not ship | grep -o __kitLog dist/assets/*.js | pass | try-1-build.log: `0` occurrences |
| Locker and Result renders before and after identical | verifier copy of kit-check.mjs; "before" rendered independently from HEAD f8ad7bd uiKit.js served via Playwright route (1 route hit), compared pixel by pixel to the current tree | pass | try-1-before-head.log, try-1-kit-check.log: 24/24 `old screen identical ... 0 px differ` (Locker 4 tabs, Result win and daily loss, old Home, Settings stub, 3 sizes); try-1-cmp.log: HEAD renders byte-identical to builder before/ (24/24) |
| Section 3 parts under new names, old API frozen | kit-check API probe | pass | try-1-kit-check.log: `PASS section 3 parts exist under new names`, `PASS old API kept`, `PASS dialogLayout() exported` |
| Press hold, slide-off cancel, pending cleared on exit | kit-check press probe | pass | try-1-kit-check.log: 9 press checks PASS, `{"atUp":0,...,"late":1,"slide":0,"outside":0,...,"afterExit":0,"oldFired":1}` |
| Screen-space text at real px | kit-check fillText hook on 9 sheets | pass | try-1-kit-check.log: `text at token real px`, `no text under 12 real px`, `screen-space text at whole backing px -- []` all PASS |
| Cached glow and gradients | frame-2 shadowBlur and gradient counters | pass | try-1-kit-check.log: `{"shadow":0,"grad":0}` on all 9 sheets; `onResize clears the caches` PASS |
| DEV kit log | kit log shape and primary count | pass | try-1-kit-check.log: `kit log written with {text, realPx, kind, rect, owner}` 23/23/28 entries |
| Kit sheet at 844x390, 891x411, 800x360 | kit-check sheets (controls, home, dialog) + pressed and REDUCE FLASHING frames | pass | try-1-renders/try-1-kit-*.png (13 files); `123/123 checks pass` |
| Old-API screens work live | live-smoke.mjs, real mouse at 844x390 on port 5183 | pass | try-1-live-smoke.log: Locker, HATS, BACK, Settings BACK, PLAY -> versus, `errors: none` |


## Try 2
harness:verifier · 2026-12-12 02:28 · branch phase/8-1 · HEAD f8ad7bd · changed: harness/PROGRESS.md src/ui/uiKit.js dev/screens.html scripts/ harness/evidence/T-93/ harness/evidence/T-94/ (dev/screens.html and scripts/ belong to T-94; PROGRESS.md is the orchestrator's)

Verifier runs use copies of the builder's scripts in `try-2-verify/` (own before/after/sheet folders); builder's `try-2-*` files were left as they are.

| Check | How run | Result | Evidence |
|---|---|---|---|
| A-58/A-59 (part) / npm test | `npm test` | pass | try-2-verify-npm-test.log: `Test Files 23 passed (23)`, `Tests 173 passed (173)`, exit 0 |
| A-58/A-59 (part) / build | `npm run build -- --outDir <scratch> --emptyOutDir` (dist/ untouched) | pass | try-2-verify-build.log: `built in 2.31s`, exit 0 |
| DEV kit log does not ship | grep -o __kitLog in built assets | pass | try-2-verify-build.log: `0` occurrences |
| Locker and Result renders before and after identical | "before" rendered today from HEAD f8ad7bd uiKit.js via Playwright route (route proven: 2 hits, HEAD kit has 9 exports and no dialogLayout vs 17 in tree), then full compare against the working tree | pass | try-2-verify-before-head.log, try-2-verify-route-probe.log, try-2-verify-kit-check.log: 24/24 `old screen identical ... 0 px differ` (Locker 4 tabs, Result win and daily loss, old Home, Settings stub, 3 sizes). try-2-verify-cmp-before.log: 18/24 byte-identical to try-0 before/; the 6 others (home-old, result-daily-loss) carry date-driven daily content |
| Section 3 parts under new names, old API frozen | kit-check API probe | pass | try-2-verify-kit-check.log: `PASS section 3 parts exist under new names`, `PASS old API kept` |
| Press hold, slide-off cancel | kit-check press probe + round-1 reviewer probes re-run | pass | try-2-verify-kit-check.log press checks PASS; try-2-verify-reviewer-probes.log: quickTap/longTap fire once, slideOffBack no action, locked 1 click no action, disabled none |
| Round-1 majors M-1, M-2 fixed | round-1 reviewer probes (scratchpad t93rev) + fix-probe copy | pass | try-2-verify-reviewer-probes.log: `throwQuick runningAfter true`, `backDuringPendingReset log ["KEEP"]`, `doubleTapKeep ["KEEP"]`, `undefinedLabel 0`; try-2-verify-fix-probe.log: `19/19 checks pass` |
| reduceFlashing read at use | reviewer probe `reduce` | pass | try-2-verify-reviewer-probes.log: realPx 15 / 16 / 15 as the setting flips with the scene open |
| Screen-space text at real px | kit-check fillText hook on 9 sheets | pass | try-2-verify-kit-check.log: `text at token real px`, `no text under 12 real px`, `screen-space text at whole backing px -- []` all PASS |
| Cached glow | frame-2 shadowBlur and gradient counters | pass | try-2-verify-kit-check.log: `{"shadow":0,"grad":0}` on all sheets; `onResize clears the caches` PASS |
| DEV kit log | kit log shape | pass | try-2-verify-kit-check.log: `kit log written with {text, realPx, kind, rect, owner}` (28 entries on dialog sheets) |
| Kit sheet at 844x390, 891x411, 800x360 | kit-check sheets (controls, home, dialog) + pressed and REDUCE FLASHING frames | pass | try-2-verify-renders/try-2-verify-kit-*.png (13 files); try-2-verify-kit-check.log `123/123 checks pass` |
| Old-API screens work live | live-smoke copy, real mouse 844x390 on :5183 | pass | try-2-verify-live-smoke.log: LOCKER, HATS, BACK, Escape, Settings BACK, PLAY -> versus, `errors: none` |
| Owned files only | git status / diff --stat, hot-spot paths | pass | try-2-verify-scope.log: only tracked code change is src/ui/uiKit.js; hot-spot files touched: 0 |

## Try 3
orchestrator · 2026-12-12 · branch phase/8-1 · HEAD f8ad7bd

Swarm loop result: clean in round 2 (0 blockers, 0 majors, 11 minors; behaviour 4.6). Local user name redacted from evidence text files (0 matches after). Deferred items (cut-out inset clamp, keyboard focus moves, tile locked-flash stroke) recorded in the round-2 reviews; inset clamp goes to T-97. T-93 is done.
